-- Migration 011 (v11.7.1): service_role JWT GUC 판별을 신·구 호스팅 PostgREST 호환으로 교체
--
-- 원인: 호스팅 PostgREST / PostgreSQL 17.12는 request.jwt.claims(JSON) GUC만 채우고
--       구형 request.jwt.claim.role GUC는 비워 두기 때문에, service_role로 호출된 RPC가
--       `raise exception 'service_role required'`로 거부되어 submit-exam Edge Function이 HTTP 500을 냈다.
--       (그 결과 exam_results에 행이 저장되지 않아 교사가 학생 제출 결과를 볼 수 없었다.)
-- 대상: submit_exam_result_tx, process_billing_webhook_tx, promote_user_to_tutor, prevent_profile_role_change
--
-- Strictly additive / idempotent. 기존 사용자/학생/배정/결과 데이터(profiles, students,
-- assignments, exam_results)는 수정·삭제하지 않는다.
-- 적용: Supabase SQL 편집기에서 이 파일 전체를 실행한다. 적용 전 `pg_dump` 백업 권장.

begin;

-- =========================================================================
-- 1) submit_exam_result_tx — 시험 제출 원자 저장 + 배정 상태 전환 (submit-exam Edge Function 전용)
-- =========================================================================
create or replace function public.submit_exam_result_tx(
  p_assignment_id uuid,
  p_student_id uuid,
  p_student_auth_id uuid,
  p_student_name text,
  p_title text,
  p_total int,
  p_correct_count int,
  p_score int,
  p_passed boolean,
  p_tab_leave_count int,
  p_avg_latency_sec numeric,
  p_hesitant_word_ids jsonb,
  p_wrong_word_ids jsonb,
  p_details jsonb,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing record;
  v_inserted record;
begin
  if coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    auth.role()
  ) is distinct from 'service_role' then
    raise exception 'service_role required';
  end if;

  perform pg_advisory_xact_lock(hashtext('submit_exam:' || p_assignment_id::text || ':' || p_student_auth_id::text));

  select id, score, passed, correct_count, total into v_existing
  from public.exam_results
  where assignment_id = p_assignment_id and student_auth_id = p_student_auth_id
  limit 1;

  if v_existing.id is not null then
    return jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'result_id', v_existing.id,
      'score', v_existing.score,
      'passed', v_existing.passed
    );
  end if;

  insert into public.exam_results(
    assignment_id, student_id, student_auth_id, student_name, title,
    total, correct_count, score, passed, tab_leave_count,
    avg_latency_sec, hesitant_word_ids, wrong_word_ids, details, idempotency_key
  )
  values (
    p_assignment_id, p_student_id, p_student_auth_id, p_student_name, p_title,
    p_total, p_correct_count, p_score, p_passed, p_tab_leave_count,
    p_avg_latency_sec, p_hesitant_word_ids, p_wrong_word_ids, p_details, p_idempotency_key
  )
  returning * into v_inserted;

  update public.assignments
  set status = 'submitted', updated_at = now()
  where id = p_assignment_id;

  return jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'result_id', v_inserted.id,
    'score', v_inserted.score,
    'passed', v_inserted.passed
  );
end;
$$;

revoke all on function public.submit_exam_result_tx(uuid, uuid, uuid, text, text, int, int, int, boolean, int, numeric, jsonb, jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.submit_exam_result_tx(uuid, uuid, uuid, text, text, int, int, int, boolean, int, numeric, jsonb, jsonb, jsonb, text) to service_role;

-- =========================================================================
-- 2) process_billing_webhook_tx — 결제 웹훅 원자 처리 (billing-webhook Edge Function 전용)
-- =========================================================================
create or replace function public.process_billing_webhook_tx(
  p_event_id text,
  p_provider text,
  p_event_type text,
  p_tutor_id uuid,
  p_plan_code text,
  p_status text,
  p_student_limit int,
  p_period_end timestamptz,
  p_provider_sub_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    auth.role()
  ) is distinct from 'service_role' then
    raise exception 'Service role required';
  end if;

  if exists (select 1 from public.billing_webhook_events where event_id = p_event_id) then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;

  insert into public.billing_webhook_events(event_id, provider, event_type)
  values (p_event_id, p_provider, p_event_type);

  insert into public.subscriptions(
    tutor_id, plan_code, status, student_limit, current_period_end, provider, provider_subscription_id, updated_at
  )
  values (
    p_tutor_id, p_plan_code, p_status, p_student_limit, p_period_end, p_provider, p_provider_sub_id, now()
  )
  on conflict (tutor_id) do update set
    plan_code = excluded.plan_code,
    status = excluded.status,
    student_limit = excluded.student_limit,
    current_period_end = excluded.current_period_end,
    provider = excluded.provider,
    provider_subscription_id = excluded.provider_subscription_id,
    updated_at = now();

  return jsonb_build_object('ok', true, 'duplicate', false);
end;
$$;

revoke all on function public.process_billing_webhook_tx(text, text, text, uuid, text, text, int, timestamptz, text) from public, anon, authenticated;
grant execute on function public.process_billing_webhook_tx(text, text, text, uuid, text, text, int, timestamptz, text) to service_role;

-- =========================================================================
-- 3) promote_user_to_tutor — 운영자(service_role) 전용 교사 승격 RPC
-- =========================================================================
create or replace function public.promote_user_to_tutor(p_target_user_id uuid, p_reason text default 'admin_approved')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_role text;
begin
  if coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    auth.role()
  ) is distinct from 'service_role' then
    raise exception 'Only service_role/admin may promote users to tutor';
  end if;
  select role into v_old_role from public.profiles where id = p_target_user_id;
  update public.profiles set role = 'tutor', updated_at = now() where id = p_target_user_id;
  insert into public.role_change_audit(target_user_id, old_role, new_role, reason)
  values (p_target_user_id, v_old_role, 'tutor', coalesce(p_reason, 'admin_approved'));
end;
$$;

revoke all on function public.promote_user_to_tutor(uuid, text) from public, anon, authenticated;
grant execute on function public.promote_user_to_tutor(uuid, text) to service_role;

-- =========================================================================
-- 4) prevent_profile_role_change — profiles.role 변경 방지 트리거
--    (v11.4 become_tutor 셀프 온보딩의 app.vb_self_onboard='on' 예외와 service_role 허용을 모두 보존)
-- =========================================================================
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and coalesce(
       nullif(current_setting('request.jwt.claim.role', true), ''),
       nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
       auth.role()
     ) is distinct from 'service_role'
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

commit;
