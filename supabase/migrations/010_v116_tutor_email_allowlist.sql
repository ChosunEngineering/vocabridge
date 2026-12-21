-- Migration 010 (v11.6): 통합 로그인 · 선생님 이메일 화이트리스트
-- Strictly additive / idempotent. 001~009 이력은 건드리지 않는다.
--
-- 1) approved_tutor_emails: 선생님 권한을 허용할 이메일 목록.
--    - 앱에는 신청 UI가 없다. 운영자가 Supabase SQL 편집기에서 직접 추가·삭제한다.
--      예) insert into public.approved_tutor_emails(email, note) values ('teacher@example.com', '김선생님');
--          delete from public.approved_tutor_emails where lower(email) = 'teacher@example.com';
--    - anon / authenticated 는 RLS(정책 없음) + 권한 회수로 직접 열람·쓰기가 막힌다.
--    - 초기 데이터는 비워 둔다(임의 이메일 삽입 금지).
-- 2) become_tutor(): 임의 셀프 승격을 막는다. 화이트리스트 이메일(lower(trim))일 때만 tutor 로 승격하고,
--    아니면 승격하지 않고 학생으로 고정한다.
-- 3) resolve_login_role(): 로그인 직후 호출. auth.jwt() ->> 'email' 이 화이트리스트면 tutor,
--    아니면 student 로 profiles.role 을 확정하고 결과를 돌려준다.
--
-- 적용: Supabase SQL 편집기에서 이 파일 전체를 실행한다. 적용 전 `pg_dump` 백업 권장.

begin;

-- =========================================================================
-- 1) 선생님 이메일 화이트리스트 테이블
-- =========================================================================
create table if not exists public.approved_tutor_emails (
  email text primary key,
  note text,
  created_at timestamptz not null default now()
);

alter table public.approved_tutor_emails enable row level security;

-- 정책을 만들지 않는다(기본 거부). 일반 사용자 권한도 회수해 직접 접근 경로를 없앤다.
revoke all on table public.approved_tutor_emails from public, anon, authenticated;

comment on table public.approved_tutor_emails is
  'v11.6 선생님 이메일 화이트리스트. 운영자가 SQL 편집기에서 직접 등록·삭제한다. anon/authenticated 접근 불가.';

-- 이메일 비교는 항상 lower(btrim(...)) 로 대소문자·앞뒤 공백을 무시한다.
create or replace function public.is_approved_tutor_email(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select btrim(coalesce(p_email, '')) <> ''
     and exists (
       select 1
       from public.approved_tutor_emails a
       where lower(btrim(a.email)) = lower(btrim(p_email))
     );
$$;

-- 임의 이메일로 화이트리스트 포함 여부를 탐색할 수 없도록 외부 실행 권한은 주지 않는다.
-- (resolve_login_role / become_tutor 같은 security definer 함수 내부에서만 쓰인다.)
revoke all on function public.is_approved_tutor_email(text) from public, anon, authenticated;

-- =========================================================================
-- 2) become_tutor(): 화이트리스트 이메일만 승격 (셀프 승격 잠금)
--    v11.4(009)의 셀프 온보딩을 대체한다. 역할 변경 트리거는 RPC 내부의
--    트랜잭션 한정 set_config('app.vb_self_onboard','on') 로만 통과한다.
-- =========================================================================
drop function if exists public.become_tutor(text);
create or replace function public.become_tutor(p_reason text default 'approved_tutor_email')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  v_old_role text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select role into v_old_role from public.profiles where id = v_uid;

  -- 화이트리스트에 없는 이메일은 절대 교사로 올리지 않는다. 혹시 예전에 교사였더라도 학생으로 되돌린다.
  if not public.is_approved_tutor_email(v_email) then
    if v_old_role = 'tutor' then
      perform set_config('app.vb_self_onboard', 'on', true);
      update public.profiles
         set role = 'student', updated_at = now()
       where id = v_uid;
      insert into public.role_change_audit(target_user_id, old_role, new_role, changed_by, reason)
      values (v_uid, 'tutor', 'student', v_uid, 'become_tutor_email_not_approved');
    end if;
    return jsonb_build_object('ok', false, 'role', 'student', 'error', 'tutor_email_not_approved');
  end if;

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
          coalesce(nullif(btrim(coalesce(p_reason, '')), ''), 'approved_tutor_email'));

  return jsonb_build_object('ok', true, 'role', 'tutor', 'already', false);
end;
$$;

revoke all on function public.become_tutor(text) from public, anon;
grant execute on function public.become_tutor(text) to authenticated;

-- =========================================================================
-- 3) resolve_login_role(): 로그인 직후 서버 측 역할 확정
--    - auth.jwt() ->> 'email' 이 approved_tutor_emails 에 있으면 'tutor', 아니면 'student'.
--    - profiles.role 을 확정값으로 갱신하고, 바뀐 경우 role_change_audit 에 남긴다.
-- =========================================================================
drop function if exists public.resolve_login_role();
create or replace function public.resolve_login_role()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  v_old_role text;
  v_new_role text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_new_role := case when public.is_approved_tutor_email(v_email) then 'tutor' else 'student' end;

  select role into v_old_role from public.profiles where id = v_uid;

  if v_old_role is null then
    perform set_config('app.vb_self_onboard', 'on', true);
    insert into public.profiles (id, role, display_name)
    values (v_uid, v_new_role, v_email)
    on conflict (id) do update
      set role = excluded.role,
          updated_at = now();
    insert into public.role_change_audit(target_user_id, old_role, new_role, changed_by, reason)
    values (v_uid, null, v_new_role, v_uid, 'login_role_resolution');
  elsif v_old_role is distinct from v_new_role then
    perform set_config('app.vb_self_onboard', 'on', true);
    update public.profiles
       set role = v_new_role,
           updated_at = now()
     where id = v_uid;
    insert into public.role_change_audit(target_user_id, old_role, new_role, changed_by, reason)
    values (v_uid, v_old_role, v_new_role, v_uid, 'login_role_resolution');
  end if;

  return jsonb_build_object('ok', true, 'role', v_new_role, 'email', v_email);
end;
$$;

revoke all on function public.resolve_login_role() from public, anon;
grant execute on function public.resolve_login_role() to authenticated;

commit;

-- PostgREST 스키마 캐시 갱신(새 테이블·함수가 바로 보이게)
notify pgrst, 'reload schema';
