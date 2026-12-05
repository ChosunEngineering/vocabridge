-- Migration 008 (v11): 선생님 학생 관리 — 목록·연결 해제·초대코드 재발급 + 연결 위조 방지
-- Strictly additive migration. Does NOT modify 001..007.
--  - 선생님은 자기 학생(students.tutor_id = auth.uid())만 보고 바꾼다.
--  - 학생 '삭제'는 선생님의 학생 카드(students 행)만 지운다. 학생의 Google 계정(auth.users)·프로필은 그대로다.
--    보낸 시험(assignments)·결과(exam_results)는 student_id만 비워지고(on delete set null) 선생님 기록에 남는다.
--  - '연결 해제'는 학생 계정과의 연결만 끊고 새 12자리 초대코드를 발급한다.

-- 1) 연결 위조 방지: auth_user_id 는 학생 본인(초대코드 RPC)만 채울 수 있다.
--    선생님은 비우기(연결 해제)만 가능. 초대코드는 12자리 이상 무작위 값만 허용.
create or replace function public.guard_student_link_fields()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  -- service_role / SQL 편집기(auth.uid() 없음)는 통과
  if v_uid is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.auth_user_id is not null and new.auth_user_id <> v_uid then
      raise exception 'auth_user_id can only be set by the student via invite code';
    end if;
    return new;
  end if;

  if new.auth_user_id is distinct from old.auth_user_id
     and new.auth_user_id is not null
     and new.auth_user_id <> v_uid then
    raise exception 'auth_user_id can only be set by the student via invite code';
  end if;

  if new.invite_code is distinct from old.invite_code
     and length(coalesce(new.invite_code, '')) < 12 then
    raise exception 'invite_code must be a 12+ char random code';
  end if;

  if new.tutor_id is distinct from old.tutor_id then
    raise exception 'tutor_id cannot be changed';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_student_link_fields on public.students;
create trigger trg_guard_student_link_fields
  before insert or update on public.students
  for each row execute procedure public.guard_student_link_fields();

-- 2) 선생님용 학생 목록 (연결된 계정 이름·이메일, 시험 현황 포함)
--    profiles/auth.users 는 RLS 로 선생님이 직접 못 읽으므로 security definer 로 자기 학생 것만 돌려준다.
drop function if exists public.tutor_list_students();
create or replace function public.tutor_list_students()
returns table (
  id uuid,
  name text,
  target text,
  memo text,
  target_score text,
  invite_code text,
  invite_expires_at timestamptz,
  linked boolean,
  linked_name text,
  linked_email text,
  linked_at timestamptz,
  created_at timestamptz,
  assignment_count int,
  submitted_count int,
  avg_score int,
  last_submitted_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.name,
    coalesce(s.target, ''),
    coalesce(s.memo, ''),
    coalesce(s.target_score, ''),
    case when s.auth_user_id is null then s.invite_code else null end,
    case when s.auth_user_id is null then s.invite_expires_at else null end,
    s.auth_user_id is not null,
    nullif(p.display_name, ''),
    u.email::text,
    s.invite_claimed_at,
    s.created_at,
    (select count(*)::int from public.assignments a where a.student_id = s.id and a.tutor_id = s.tutor_id),
    (select count(*)::int from public.exam_results r join public.assignments a on a.id = r.assignment_id
      where r.student_id = s.id and a.tutor_id = s.tutor_id),
    (select round(avg(r.score))::int from public.exam_results r join public.assignments a on a.id = r.assignment_id
      where r.student_id = s.id and a.tutor_id = s.tutor_id),
    (select max(r.submitted_at) from public.exam_results r join public.assignments a on a.id = r.assignment_id
      where r.student_id = s.id and a.tutor_id = s.tutor_id)
  from public.students s
  left join public.profiles p on p.id = s.auth_user_id
  left join auth.users u on u.id = s.auth_user_id
  where public.is_tutor() and s.tutor_id = auth.uid()
  order by s.created_at;
$$;
revoke all on function public.tutor_list_students() from public, anon;
grant execute on function public.tutor_list_students() to authenticated;

-- 3) 초대코드 재발급 (연결 안 된 학생만, 7일 유효)
create or replace function public.tutor_reissue_invite(p_student_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_exp timestamptz;
begin
  if auth.uid() is null or not public.is_tutor() then
    return jsonb_build_object('ok', false, 'error', 'auth_tutor_required');
  end if;
  update public.students
  set invite_code = upper(encode(gen_random_bytes(6), 'hex')),
      invite_expires_at = now() + interval '7 days',
      invite_claimed_at = null
  where id = p_student_id
    and tutor_id = auth.uid()
    and auth_user_id is null
  returning invite_code, invite_expires_at into v_code, v_exp;
  if v_code is null then
    return jsonb_build_object('ok', false, 'error', 'not_found_or_linked');
  end if;
  return jsonb_build_object('ok', true, 'invite_code', v_code, 'invite_expires_at', v_exp);
end;
$$;
revoke all on function public.tutor_reissue_invite(uuid) from public, anon;
grant execute on function public.tutor_reissue_invite(uuid) to authenticated;

-- 4) 학생 계정 연결 해제 (계정은 유지, 새 초대코드 발급)
create or replace function public.tutor_unlink_student(p_student_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_exp timestamptz;
begin
  if auth.uid() is null or not public.is_tutor() then
    return jsonb_build_object('ok', false, 'error', 'auth_tutor_required');
  end if;
  update public.students
  set auth_user_id = null,
      invite_claimed_at = null,
      invite_code = upper(encode(gen_random_bytes(6), 'hex')),
      invite_expires_at = now() + interval '7 days'
  where id = p_student_id
    and tutor_id = auth.uid()
  returning invite_code, invite_expires_at into v_code, v_exp;
  if v_code is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'invite_code', v_code, 'invite_expires_at', v_exp);
end;
$$;
revoke all on function public.tutor_unlink_student(uuid) from public, anon;
grant execute on function public.tutor_unlink_student(uuid) to authenticated;
