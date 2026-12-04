-- Migration 004: Gate 0 Security Hardening (P0-1..P0-6) + Webhook Tx (P1-5) + Quota Lock (P1-6)
-- Strictly additive migration preserving 001, 002, 003 history.

create extension if not exists "pgcrypto";

-- =========================================================================
-- P0-4: Block self-assigned 'tutor' role on signup + Role Change Audit
-- =========================================================================
create table if not exists public.role_change_audit (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references auth.users(id) on delete cascade,
  old_role text,
  new_role text not null,
  changed_by uuid references auth.users(id) on delete set null,
  reason text not null default '',
  changed_at timestamptz not null default now()
);
alter table public.role_change_audit enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- P0-4: NEVER trust raw_user_meta_data->>'role'. All self-signups start strictly as 'student'.
  insert into public.profiles (id, role, display_name)
  values (new.id, 'student', coalesce(new.raw_user_meta_data->>'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Admin/service-role only tutor promotion RPC with audit trail
create or replace function public.promote_user_to_tutor(p_target_user_id uuid, p_reason text default 'admin_approved')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_role text;
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    raise exception 'Only service_role/admin may promote users to tutor';
  end if;
  select role into v_old_role from public.profiles where id = p_target_user_id;
  update public.profiles set role = 'tutor', updated_at = now() where id = p_target_user_id;
  insert into public.role_change_audit(target_user_id, old_role, new_role, reason)
  values (p_target_user_id, v_old_role, 'tutor', coalesce(p_reason, 'admin_approved'));
end;
$$;
revoke all on function public.promote_user_to_tutor(uuid, text) from public, anon, authenticated;

-- =========================================================================
-- P0-6: Eliminate self-referencing RLS on public.profiles -> Trigger immutability
-- =========================================================================
drop policy if exists "profiles_update_display_name" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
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

-- =========================================================================
-- P0-3: Role-Enforced SECURITY DEFINER Helpers (is_tutor / is_student)
-- =========================================================================
create or replace function public.is_tutor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'tutor'
  );
$$;

create or replace function public.is_student()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student'
  );
$$;

revoke all on function public.is_tutor() from public, anon;
revoke all on function public.is_student() from public, anon;
grant execute on function public.is_tutor() to authenticated;
grant execute on function public.is_student() to authenticated;

-- Re-bind ALL core policies with explicit role checks
drop policy if exists "students_tutor_all" on public.students;
create policy "students_tutor_all" on public.students
  for all to authenticated
  using (public.is_tutor() and tutor_id = auth.uid())
  with check (public.is_tutor() and tutor_id = auth.uid());

drop policy if exists "students_self_select" on public.students;
create policy "students_self_select" on public.students
  for select to authenticated
  using (public.is_student() and auth_user_id = auth.uid());

drop policy if exists "custom_words_tutor_all" on public.custom_words;
create policy "custom_words_tutor_all" on public.custom_words
  for all to authenticated
  using (public.is_tutor() and tutor_id = auth.uid())
  with check (public.is_tutor() and tutor_id = auth.uid());

drop policy if exists "assignments_tutor_all" on public.assignments;
create policy "assignments_tutor_all" on public.assignments
  for all to authenticated
  using (public.is_tutor() and tutor_id = auth.uid())
  with check (public.is_tutor() and tutor_id = auth.uid());

drop policy if exists "assignments_student_select" on public.assignments;
create policy "assignments_student_select" on public.assignments
  for select to authenticated
  using (
    public.is_student()
    and exists (
      select 1 from public.students s
      where s.id = assignments.student_id
        and s.auth_user_id = auth.uid()
    )
  );

drop policy if exists "exam_results_tutor_select" on public.exam_results;
create policy "exam_results_tutor_select" on public.exam_results
  for select to authenticated
  using (
    public.is_tutor()
    and exists (
      select 1 from public.assignments a
      where a.id = exam_results.assignment_id
        and a.tutor_id = auth.uid()
    )
  );

drop policy if exists "exam_results_student_select" on public.exam_results;
create policy "exam_results_student_select" on public.exam_results
  for select to authenticated
  using (public.is_student() and student_auth_id = auth.uid());

-- =========================================================================
-- P0-2: REMOVE direct student INSERT on exam_results (Server-Verified Edge Function ONLY)
-- =========================================================================
drop policy if exists "exam_results_student_insert" on public.exam_results;

-- =========================================================================
-- P0-1: Server-authoritative exam_items_snapshot column on assignments
-- =========================================================================
alter table public.assignments
  add column if not exists exam_items_snapshot jsonb not null default '[]'::jsonb;

-- =========================================================================
-- P0-5: High-entropy 12-char cryptographic invite code + Expiry + Rate Limit
-- =========================================================================
alter table public.students
  alter column invite_code set default upper(encode(gen_random_bytes(6), 'hex'));
alter table public.students
  add column if not exists invite_expires_at timestamptz not null default (now() + interval '7 days');
alter table public.students
  add column if not exists invite_claimed_at timestamptz;

create table if not exists public.invite_claim_attempts (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  succeeded boolean not null default false
);
alter table public.invite_claim_attempts enable row level security;
create index if not exists idx_invite_attempts_user_time
  on public.invite_claim_attempts(user_id, attempted_at desc);

create or replace function public.link_student_by_invite_code(p_invite_code text)
returns uuid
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
    raise exception 'Authenticated student account required';
  end if;

  -- Rate limit: max 5 failed attempts per 15 minutes
  select count(*) into v_recent_fails
  from public.invite_claim_attempts
  where user_id = v_uid
    and succeeded = false
    and attempted_at > now() - interval '15 minutes';
  if v_recent_fails >= 5 then
    raise exception 'Too many failed invite attempts. Try again in 15 minutes.';
  end if;

  update public.students
  set auth_user_id = v_uid,
      invite_claimed_at = now(),
      updated_at = now()
  where invite_code = upper(trim(coalesce(p_invite_code, '')))
    and auth_user_id is null
    and invite_expires_at > now()
  returning id into v_student_id;

  insert into public.invite_claim_attempts(user_id, succeeded)
  values (v_uid, v_student_id is not null);

  if v_student_id is null then
    raise exception 'Invalid, expired, or already claimed invite code';
  end if;
  return v_student_id;
end;
$$;
revoke all on function public.link_student_by_invite_code(text) from public, anon;
grant execute on function public.link_student_by_invite_code(text) to authenticated;

-- =========================================================================
-- P1-5: Atomic Billing Webhook Transaction RPC (Dedup + Upsert in 1 Transaction)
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
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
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

-- =========================================================================
-- P1-6: Concurrency-Safe Student Quota Trigger (Advisory Xact Lock per Tutor)
-- =========================================================================
create or replace function public.enforce_tutor_student_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit int;
  v_current int;
begin
  perform pg_advisory_xact_lock(hashtext(new.tutor_id::text));

  select coalesce(s.student_limit, 3) into v_limit
  from public.subscriptions s
  where s.tutor_id = new.tutor_id and s.status = 'active';
  if v_limit is null then v_limit := 3; end if;

  select count(*) into v_current from public.students where tutor_id = new.tutor_id;
  if v_current >= v_limit then
    raise exception 'Student quota exceeded for current plan (limit: %)', v_limit;
  end if;
  return new;
end;
$$;
