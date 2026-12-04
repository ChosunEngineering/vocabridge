-- Migration 005: Gate-0 Data Integrity, Invite Rate-Limit Commit Fix, Service Role Grants & Atomic Exam Submit RPC
-- Strictly additive migration. Does NOT modify 001..004.

-- 1) P0-A: Enforce tutor owns referenced student_id on assignments INSERT/UPDATE
drop policy if exists "assignments_tutor_all" on public.assignments;
create policy "assignments_tutor_all" on public.assignments
  for all to authenticated
  using (public.is_tutor() and tutor_id = auth.uid())
  with check (
    public.is_tutor()
    and tutor_id = auth.uid()
    and student_id is not null
    and exists (
      select 1 from public.students s
      where s.id = assignments.student_id
        and s.tutor_id = auth.uid()
    )
  );

-- 2) P0-B: Prevent modifying exam_items_snapshot once exam is in_progress or submitted
create or replace function public.guard_assignment_snapshot_immutability()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status in ('in_progress', 'submitted')
     and new.exam_items_snapshot is distinct from old.exam_items_snapshot then
    raise exception 'Cannot modify exam_items_snapshot after exam has started or been submitted';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_assignment_snapshot on public.assignments;
create trigger trg_guard_assignment_snapshot
  before update on public.assignments
  for each row execute procedure public.guard_assignment_snapshot_immutability();

-- 3) P0-D: Rotate all unlinked legacy short (<12 char) invite codes & expire already-claimed codes
update public.students
set invite_code = upper(encode(gen_random_bytes(6), 'hex')),
    invite_expires_at = now() + interval '7 days',
    updated_at = now()
where auth_user_id is null
  and length(coalesce(invite_code, '')) < 12;

update public.students
set invite_expires_at = least(invite_expires_at, now())
where auth_user_id is not null;

-- 4) P0-C: Non-throwing Invite Code Claim RPC (commits failed attempts so 5-try rate limit actually persists!)
drop function if exists public.link_student_by_invite_code(text);
create or replace function public.link_student_by_invite_code(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_recent_fails int;
  v_student_id uuid;
begin
  if v_uid is null or not public.is_student() then
    return jsonb_build_object('ok', false, 'error', 'auth_student_required');
  end if;

  -- Serialize per user to prevent concurrent rate-limit bypass
  perform pg_advisory_xact_lock(hashtext('invite_claim:' || v_uid::text));

  select count(*) into v_recent_fails
  from public.invite_claim_attempts
  where user_id = v_uid
    and succeeded = false
    and attempted_at > now() - interval '15 minutes';

  if v_recent_fails >= 5 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited', 'retry_after_minutes', 15);
  end if;

  update public.students
  set auth_user_id = v_uid,
      invite_claimed_at = now(),
      invite_expires_at = now(),
      updated_at = now()
  where invite_code = upper(trim(coalesce(p_invite_code, '')))
    and auth_user_id is null
    and invite_expires_at > now()
  returning id into v_student_id;

  -- Committed even on failure because we return jsonb instead of raising an exception
  insert into public.invite_claim_attempts(user_id, succeeded)
  values (v_uid, v_student_id is not null);

  if v_student_id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_or_expired', 'attempts_used', v_recent_fails + 1);
  end if;

  return jsonb_build_object('ok', true, 'student_id', v_student_id);
end;
$$;
revoke all on function public.link_student_by_invite_code(text) from public, anon;
grant execute on function public.link_student_by_invite_code(text) to authenticated;

-- 5) Gate-1 Atomic Exam Result Persistence + Assignment Status Transition RPC (called by submit-exam Edge Function)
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
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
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

-- 6) Section 4 Fix: Explicit service_role EXECUTE grants on ALL server-only RPCs
revoke all on function public.submit_exam_result_tx(uuid, uuid, uuid, text, text, int, int, int, boolean, int, numeric, jsonb, jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.submit_exam_result_tx(uuid, uuid, uuid, text, text, int, int, int, boolean, int, numeric, jsonb, jsonb, jsonb, text) to service_role;
grant execute on function public.promote_user_to_tutor(uuid, text) to service_role;
grant execute on function public.process_billing_webhook_tx(text, text, text, uuid, text, text, int, timestamptz, text) to service_role;
