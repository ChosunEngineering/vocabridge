-- Migration 009 (v11.4): 무료 서비스 전환 · 교사 셀프 온보딩 · 약관 동의 기록
-- Strictly additive / idempotent. 001~008 이력은 건드리지 않는다.
--
-- 1) 요금제·유료 한도 제거: 구독 쿼터 트리거(003/004)를 끈다.
--    subscriptions / billing_webhook_events 테이블과 과거 마이그레이션은 이력 보존을 위해 그대로 둔다.
-- 2) 교사 셀프 온보딩: 운영자 SQL(promote_user_to_tutor) 없이 로그인한 이용자가 직접 교사 역할을 개설한다.
-- 3) 법적 최소셋: 이용약관·개인정보처리방침 동의(만 14세 미만 법정대리인 동의 포함)를 서버에 기록한다.
--
-- 적용: Supabase SQL 편집기에서 이 파일 전체를 실행한다. 적용 전 `pg_dump` 백업 권장.

begin;

-- =========================================================================
-- 1) 무료 서비스: 학생 수 쿼터(구독 플랜) 트리거 해제
--    - 학생 수 제한은 "무료 요금제 3명" 안내와 함께 유료 전환을 유도하던 장치였다.
--    - 이제 누구나 제한 없이 쓸 수 있으므로 INSERT 트리거만 제거한다.
--      (함수 정의는 과거 이력/롤백을 위해 남겨 둔다.)
-- =========================================================================
drop trigger if exists trg_enforce_student_quota on public.students;

comment on function public.enforce_tutor_student_quota() is
  'v11.4부터 트리거에서 분리됨(무료 서비스). 과거 마이그레이션 이력 보존용으로만 남긴다.';

-- =========================================================================
-- 2) 교사 셀프 온보딩
--    - 004의 역할 변경 방지 트리거는 그대로 두되, security definer RPC 안에서만
--      이 트랜잭션에 한해(app.vb_self_onboard=on) 역할 변경을 허용한다.
--    - 클라이언트는 app.* 설정을 직접 바꿀 수 없으므로(PostgREST 는 임의 set_config 노출 없음),
--      역할 승격 경로는 이 RPC 하나로 제한된다.
-- =========================================================================
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and current_setting('request.jwt.claim.role', true) is distinct from 'service_role'
     and coalesce(current_setting('app.vb_self_onboard', true), '') <> 'on' then
    raise exception 'Role modification is prohibited for authenticated clients';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_change on public.profiles;
create trigger trg_prevent_profile_role_change
  before update on public.profiles
  for each row execute procedure public.prevent_profile_role_change();

drop function if exists public.become_tutor(text);
create or replace function public.become_tutor(p_reason text default 'self_onboarding')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := coalesce(auth.jwt() ->> 'email', '');
  v_old_role text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select role into v_old_role from public.profiles where id = v_uid;
  if v_old_role = 'tutor' then
    return jsonb_build_object('ok', true, 'role', 'tutor', 'already', true);
  end if;

  -- 이 트랜잭션에서만 역할 변경 트리거를 통과시킨다.
  perform set_config('app.vb_self_onboard', 'on', true);

  insert into public.profiles (id, role, display_name)
  values (v_uid, 'tutor', v_email)
  on conflict (id) do update
    set role = 'tutor',
        updated_at = now();

  insert into public.role_change_audit(target_user_id, old_role, new_role, changed_by, reason)
  values (v_uid, coalesce(v_old_role, 'student'), 'tutor', v_uid,
          coalesce(nullif(btrim(coalesce(p_reason, '')), ''), 'self_onboarding'));

  return jsonb_build_object('ok', true, 'role', 'tutor', 'already', false);
end;
$$;

revoke all on function public.become_tutor(text) from public, anon;
grant execute on function public.become_tutor(text) to authenticated;

-- =========================================================================
-- 3) 약관·개인정보 동의 기록 (만 14세 미만 법정대리인 동의 포함)
--    - 앱은 로그인 전 기기에 동의를 남기고, 로그인 후 이 RPC 로 서버에 기록한다.
--    - 본인 것만 조회할 수 있고, 쓰기는 이 RPC 로만 한다(RLS + 권한 회수).
-- =========================================================================
create table if not exists public.user_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  age_over_14 boolean not null default false,
  guardian_consent boolean not null default false,
  guardian_name text,
  agreed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_consents enable row level security;

drop policy if exists "user_consents_self_select" on public.user_consents;
create policy "user_consents_self_select" on public.user_consents
  for select to authenticated
  using (user_id = auth.uid());

revoke all on public.user_consents from public, anon, authenticated;
grant select on public.user_consents to authenticated;

create or replace function public.record_consent(
  p_terms_version text,
  p_privacy_version text,
  p_age_over_14 boolean,
  p_guardian_consent boolean,
  p_guardian_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := now();
  v_terms text := btrim(coalesce(p_terms_version, ''));
  v_privacy text := btrim(coalesce(p_privacy_version, ''));
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if v_terms = '' or v_privacy = '' then
    raise exception 'Document version required';
  end if;
  if p_age_over_14 is not true and p_guardian_consent is not true then
    raise exception 'Guardian consent required for users under 14';
  end if;

  insert into public.user_consents(
    user_id, terms_version, privacy_version, age_over_14, guardian_consent, guardian_name, agreed_at, updated_at
  )
  values (
    v_uid, v_terms, v_privacy, coalesce(p_age_over_14, false), coalesce(p_guardian_consent, false),
    nullif(btrim(coalesce(p_guardian_name, '')), ''), v_now, v_now
  )
  on conflict (user_id) do update
    set terms_version = excluded.terms_version,
        privacy_version = excluded.privacy_version,
        age_over_14 = excluded.age_over_14,
        guardian_consent = excluded.guardian_consent,
        guardian_name = excluded.guardian_name,
        agreed_at = excluded.agreed_at,
        updated_at = excluded.updated_at;

  return jsonb_build_object(
    'ok', true,
    'terms_version', v_terms,
    'privacy_version', v_privacy,
    'guardian_consent', coalesce(p_guardian_consent, false),
    'recorded_at', v_now
  );
end;
$$;

revoke all on function public.record_consent(text, text, boolean, boolean, text) from public, anon;
grant execute on function public.record_consent(text, text, boolean, boolean, text) to authenticated;

commit;

-- PostgREST 스키마 캐시 갱신(새 테이블·함수가 바로 보이게)
notify pgrst, 'reload schema';
