-- VocaBridge V2/V3 Production Schema (Zero Anon Policies — Strict Auth + RLS)
-- Consolidated from migrations 001..013. For existing databases, run supabase/migrations/001..013 in order via `supabase db push`.

-- >>> BEGIN 001_v2_auth_profiles_and_ownership.sql >>>
-- Migration 001: V2 Auth Profiles, Student Ownership, State Machine & Idempotency Constraints
-- Idempotent: safe to run on both fresh and existing V1 Supabase projects.

create extension if not exists "pgcrypto";

-- 1) Protected User Profiles (Role cannot be escalated by client)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('tutor', 'student')),
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trigger to auto-create profile on signup (defaults safely to 'student' unless explicitly set at signup metadata within allowed roles)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if requested_role not in ('tutor', 'student') then
    requested_role := 'student';
  end if;
  insert into public.profiles (id, role, display_name)
  values (new.id, requested_role, coalesce(new.raw_user_meta_data->>'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2) Students table upgrades (link student auth account)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references auth.users(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete set null,
  name text not null,
  target text default '',
  memo text default '',
  invite_code text unique not null default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.students add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
alter table public.students add column if not exists updated_at timestamptz not null default now();
create index if not exists idx_students_tutor_id on public.students(tutor_id);
create index if not exists idx_students_auth_user_id on public.students(auth_user_id);

-- 3) Custom Words table
create table if not exists public.custom_words (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references auth.users(id) on delete cascade,
  word text not null,
  ipa text default '',
  syllables jsonb default '[]'::jsonb,
  stress_idx int default 0,
  accent_tip text default '',
  pos text not null,
  category text not null,
  difficulty text default '빈출',
  meaning text not null,
  prepositions jsonb default '[]'::jsonb,
  grammar text default '',
  example_en text default '',
  example_ko text default '',
  synonyms jsonb default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_custom_words_tutor_id on public.custom_words(tutor_id);

-- 4) Assignments table upgrades (State Machine + Idempotency + Due Date)
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  title text not null,
  mode text not null default 'mixed',
  time_limit_min int not null default 10,
  pass_score int not null default 80,
  note text default '',
  due_date date,
  words_snapshot jsonb not null default '[]'::jsonb,
  status text not null default 'assigned',
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.assignments add column if not exists due_date date;
alter table public.assignments add column if not exists idempotency_key text;
alter table public.assignments add column if not exists updated_at timestamptz not null default now();

-- Migrate legacy V1 statuses ('pending' -> 'assigned', 'completed' -> 'submitted') safely
update public.assignments set status = 'assigned' where status = 'pending';
update public.assignments set status = 'submitted' where status = 'completed';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'assignments_status_check'
  ) then
    alter table public.assignments
      add constraint assignments_status_check
      check (status in ('draft', 'assigned', 'in_progress', 'submitted', 'expired', 'cancelled'));
  end if;
end $$;

create unique index if not exists uq_assignments_tutor_idempotency
  on public.assignments(tutor_id, idempotency_key)
  where idempotency_key is not null;
create index if not exists idx_assignments_student_id on public.assignments(student_id);
create index if not exists idx_assignments_tutor_id on public.assignments(tutor_id);

-- 5) Exam Results table upgrades (Foreign Key assignment_id + Student ID + Anti-Duplicate)
create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid references public.assignments(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  student_auth_id uuid references auth.users(id) on delete set null,
  student_name text not null,
  title text not null,
  total int not null check (total > 0),
  correct_count int not null check (correct_count >= 0),
  score int not null check (score >= 0 and score <= 100),
  passed boolean not null default false,
  tab_leave_count int not null default 0,
  avg_latency_sec numeric(6,2),
  hesitant_word_ids jsonb default '[]'::jsonb,
  wrong_word_ids jsonb default '[]'::jsonb,
  details jsonb default '[]'::jsonb,
  idempotency_key text,
  submitted_at timestamptz not null default now()
);

alter table public.exam_results add column if not exists student_id uuid references public.students(id) on delete set null;
alter table public.exam_results add column if not exists student_auth_id uuid references auth.users(id) on delete set null;
alter table public.exam_results add column if not exists avg_latency_sec numeric(6,2);
alter table public.exam_results add column if not exists hesitant_word_ids jsonb default '[]'::jsonb;
alter table public.exam_results add column if not exists idempotency_key text;

create unique index if not exists uq_exam_results_assignment_student
  on public.exam_results(assignment_id, student_auth_id)
  where assignment_id is not null and student_auth_id is not null;
create unique index if not exists uq_exam_results_idempotency
  on public.exam_results(idempotency_key)
  where idempotency_key is not null;
create index if not exists idx_exam_results_assignment_id on public.exam_results(assignment_id);
-- <<< END 001_v2_auth_profiles_and_ownership.sql <<<

-- >>> BEGIN 002_v2_strict_rls_and_rpcs.sql >>>
-- Migration 002: Remove Insecure Anon Policies & Enforce Strict Owner-Scoped RLS + Verified RPCs

-- 1) Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.custom_words enable row level security;
alter table public.assignments enable row level security;
alter table public.exam_results enable row level security;

-- 2) Drop ALL legacy insecure V1 anon policies
drop policy if exists "Allow anon read assignments" on public.assignments;
drop policy if exists "Allow anon insert assignments" on public.assignments;
drop policy if exists "Allow anon read results" on public.exam_results;
drop policy if exists "Allow anon insert results" on public.exam_results;

-- 3) Profiles RLS (Users can read own profile; role cannot be changed by client)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_display_name" on public.profiles;
create policy "profiles_update_display_name" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- 4) Students RLS (Tutor owns CRUD; linked Student can read own profile only)
drop policy if exists "students_tutor_all" on public.students;
create policy "students_tutor_all" on public.students
  for all to authenticated
  using (tutor_id = auth.uid())
  with check (tutor_id = auth.uid());

drop policy if exists "students_self_select" on public.students;
create policy "students_self_select" on public.students
  for select to authenticated
  using (auth_user_id = auth.uid());

-- 5) Custom Words RLS (Tutor owns CRUD)
drop policy if exists "custom_words_tutor_all" on public.custom_words;
create policy "custom_words_tutor_all" on public.custom_words
  for all to authenticated
  using (tutor_id = auth.uid())
  with check (tutor_id = auth.uid());

-- 6) Assignments RLS (Tutor owns CRUD; linked Student reads only assigned to them)
drop policy if exists "assignments_tutor_all" on public.assignments;
create policy "assignments_tutor_all" on public.assignments
  for all to authenticated
  using (tutor_id = auth.uid())
  with check (tutor_id = auth.uid());

drop policy if exists "assignments_student_select" on public.assignments;
create policy "assignments_student_select" on public.assignments
  for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = assignments.student_id
        and s.auth_user_id = auth.uid()
    )
  );

-- 7) Exam Results RLS (Tutor reads results for own assignments; Student reads/inserts own linked results only)
drop policy if exists "exam_results_tutor_select" on public.exam_results;
create policy "exam_results_tutor_select" on public.exam_results
  for select to authenticated
  using (
    exists (
      select 1 from public.assignments a
      where a.id = exam_results.assignment_id
        and a.tutor_id = auth.uid()
    )
  );

drop policy if exists "exam_results_student_select" on public.exam_results;
create policy "exam_results_student_select" on public.exam_results
  for select to authenticated
  using (student_auth_id = auth.uid());

drop policy if exists "exam_results_student_insert" on public.exam_results;
create policy "exam_results_student_insert" on public.exam_results
  for insert to authenticated
  with check (
    student_auth_id = auth.uid()
    and assignment_id is not null
    and exists (
      select 1 from public.assignments a
      join public.students s on s.id = a.student_id
      where a.id = exam_results.assignment_id
        and s.auth_user_id = auth.uid()
        and a.status in ('assigned', 'in_progress')
    )
  );

-- 8) Server-verified Invite Code Linking RPC (prevents anon/broad student table reads)
create or replace function public.link_student_by_invite_code(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  update public.students
  set auth_user_id = auth.uid(), updated_at = now()
  where invite_code = upper(trim(p_invite_code))
    and (auth_user_id is null or auth_user_id = auth.uid())
  returning id into v_student_id;

  if v_student_id is null then
    raise exception 'Invalid or already claimed invite code';
  end if;
  return v_student_id;
end;
$$;

grant execute on function public.link_student_by_invite_code(text) to authenticated;

-- 9) Realtime Publication (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'assignments'
  ) then
    alter publication supabase_realtime add table public.assignments;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'exam_results'
  ) then
    alter publication supabase_realtime add table public.exam_results;
  end if;
end $$;
-- <<< END 002_v2_strict_rls_and_rpcs.sql <<<

-- >>> BEGIN 003_v2_subscriptions_and_quotas.sql >>>
-- Migration 003: Subscriptions, Plan Quotas & Idempotent Billing Webhook Events (Phase 5)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid unique not null references auth.users(id) on delete cascade,
  plan_code text not null default 'free' check (plan_code in ('free', 'tutor_basic', 'tutor_pro', 'academy')),
  status text not null default 'active' check (status in ('active', 'past_due', 'cancelled', 'expired')),
  student_limit int not null default 3,
  current_period_end timestamptz,
  provider text default '',
  provider_subscription_id text unique,
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_webhook_events (
  event_id text primary key,
  provider text not null,
  event_type text not null,
  processed_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
alter table public.billing_webhook_events enable row level security;

-- Tutors can ONLY read their own subscription; updates occur strictly via server-verified webhook (service role)
drop policy if exists "subscriptions_tutor_select_own" on public.subscriptions;
create policy "subscriptions_tutor_select_own" on public.subscriptions
  for select to authenticated
  using (tutor_id = auth.uid());

-- Enforce student limit quota at DB level on student insert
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

drop trigger if exists trg_enforce_student_quota on public.students;
create trigger trg_enforce_student_quota
  before insert on public.students
  for each row execute procedure public.enforce_tutor_student_quota();
-- <<< END 003_v2_subscriptions_and_quotas.sql <<<

-- >>> BEGIN 004_v2_gate0_security_hardening.sql >>>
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
-- <<< END 004_v2_gate0_security_hardening.sql <<<

-- >>> BEGIN 005_v2_gate0_integrity_and_grants.sql >>>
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
-- <<< END 005_v2_gate0_integrity_and_grants.sql <<<

-- >>> BEGIN 006_v3_students_target_score.sql >>>
-- Migration 006: Align public.students schema with V2/V3 tutor cloud auto-sync payload
-- Strictly additive migration. Does NOT modify 001..005.

alter table public.students
  add column if not exists target_score text not null default '';
-- <<< END 006_v3_students_target_score.sql <<<

-- >>> BEGIN 007_v8_grammar_progress.sql >>>
-- Migration 007 (v8): 학습 리포트 저장 칸 + 토익 Part 5 문법 문항 지원
-- Strictly additive migration. Does NOT modify 001..006.
--  - exam_results.progress_report: 학생 기기가 보낸 학습 리포트(어휘 복습 현황 · 문법 단원별 정답률).
--    submit-exam Edge Function이 숫자·단원 코드만 남겨(sanitize) service_role로 기록한다.
--  - 문법 문항(qType 'grammar')은 Edge Function 채점 목록(ALLOWED_QTYPES)에서 허용한다. DB 변경 없음.

alter table public.exam_results
  add column if not exists progress_report jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'exam_results_progress_report_shape'
      and conrelid = 'public.exam_results'::regclass
  ) then
    alter table public.exam_results
      add constraint exam_results_progress_report_shape
      check (
        progress_report is null
        or (jsonb_typeof(progress_report) = 'object' and pg_column_size(progress_report) <= 16384)
      );
  end if;
end;
$$;

comment on column public.exam_results.progress_report is
  'v8 learning report: {v, at, vocab{studied,due,solid,leeches}, grammar{units[{u,n,c,m,s,t}],wrong,due,at}, today{newWords,reviews,grammar}} — written only by submit-exam (service_role)';
-- <<< END 007_v8_grammar_progress.sql <<<

-- >>> BEGIN 008_v11_tutor_roster.sql >>>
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
-- <<< END 008_v11_tutor_roster.sql <<<

-- >>> BEGIN 009_v114_free_service_self_onboarding_legal.sql >>>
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
-- <<< END 009_v114_free_service_self_onboarding_legal.sql <<<

-- >>> BEGIN 010_v116_tutor_email_allowlist.sql >>>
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
-- <<< END 010_v116_tutor_email_allowlist.sql >>>

-- >>> BEGIN 011_v117_fix_service_role_guc_check.sql >>>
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
-- <<< END 011_v117_fix_service_role_guc_check.sql <<<

-- >>> BEGIN 012_v1185_fix_invite_functions_search_path.sql >>>
-- Migration 012: 초대 코드 재발급·학생 연결 해제 함수가 gen_random_bytes 를 찾도록 search_path 에 extensions 를 더한다.
--
-- 원인: Supabase 는 pgcrypto 를 extensions 스키마에 둔다. 두 함수의 search_path 는 public 뿐이라
--       선생님이 '초대 코드 재발급'이나 '연결 해제'를 누르면 "function gen_random_bytes(integer) does not exist" 로 실패했다.
-- 운영 적용: 2026-12-26 적용 완료 (Supabase 마이그레이션 이름 fix_invite_functions_search_path). 다시 실행해도 결과는 같다.
-- 함수 본문과 학생 기록은 바꾸지 않는다.

alter function public.tutor_reissue_invite(uuid) set search_path = public, extensions;
alter function public.tutor_unlink_student(uuid) set search_path = public, extensions;
-- <<< END 012_v1185_fix_invite_functions_search_path.sql <<<

-- >>> BEGIN 013_v1186_exam_answer_keys.sql >>>
-- Migration 013: 시험을 내기 전에는 정답이 학생 기기로 가지 않게 한다.
--
-- 원인: 학생은 자기 assignments 행을 통째로 읽는다(실시간 알림에도 같은 내용이 실린다).
--       exam_items_snapshot 에 acceptableAnswers(정답)와 정답을 알려 주는 뜻·단어·예문·해설이 함께 있어,
--       화면에는 안 보여도 브라우저 개발자 도구로 제출 전에 꺼내 볼 수 있었다.
--
-- 바꾸는 것
--  1) exam_answer_keys: 정답이 든 원래 문항을 따로 둔다. 시험을 낸 선생님과 서버만 읽는다.
--  2) assignments.exam_items_snapshot: 제출 전에는 문제를 푸는 데 필요한 값만 남긴다.
--     선생님 앱은 지금처럼 원래 문항을 보내면 되고, 저장하는 순간 DB가 나눠 담는다(옛 화면도 그대로 된다).
--  3) 제출되면(status = 'submitted') 원래 문항을 되돌려, 학생이 결과·오답을 보고 다시 풀 수 있게 한다.
--  4) 이미 보낸 시험 중 아직 내지 않은 것도 같은 방식으로 나눠 담는다. 낸 시험은 그대로 둔다.
--
-- 적용 순서: submit-exam Edge Function → 앱 → 이 파일. (docs/exam-answer-protection.md)
--            submit-exam 을 먼저 바꾸지 않으면 제출이 422 로 실패한다.
-- 되돌리기: supabase/rollback/013_v1186_exam_answer_keys_down.sql
-- 가리는 규칙은 shared/exam-mask.mjs 와 같아야 한다. 확인: tests/security/exam_answer_keys.sh

begin;

-- =========================================================================
-- 1) 정답 보관 표
-- =========================================================================
create table if not exists public.exam_answer_keys (
  -- 새 시험은 assignments 행보다 먼저 담기므로 참조 검사를 커밋 때로 미룬다.
  assignment_id uuid primary key references public.assignments(id) on delete cascade deferrable initially deferred,
  items jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.exam_answer_keys enable row level security;
revoke all on table public.exam_answer_keys from public, anon, authenticated;
grant select on table public.exam_answer_keys to authenticated;
grant all on table public.exam_answer_keys to service_role;

drop policy if exists exam_answer_keys_tutor_select on public.exam_answer_keys;
create policy exam_answer_keys_tutor_select on public.exam_answer_keys
  for select to authenticated
  using (
    public.is_tutor()
    and exists (
      select 1 from public.assignments a
      where a.id = exam_answer_keys.assignment_id and a.tutor_id = auth.uid()
    )
  );

-- =========================================================================
-- 2) 문항 가리기 (shared/exam-mask.mjs 와 같은 규칙)
-- =========================================================================

-- 녹음 파일 이름: 소문자로 바꾸고 끝 문장부호를 뗀 글의 FNV-1a 32비트 (shared/voice-files.mjs vbVoiceName)
create or replace function public.vb_voice_name(p_text text)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  b bytea := convert_to(lower(regexp_replace(coalesce(p_text, ''), '[.!?,;:[:space:]]+$', '')), 'UTF8');
  h bigint := 2166136261;
begin
  for i in 0 .. length(b) - 1 loop
    h := ((h # get_byte(b, i)) * 16777619) & 4294967295;
  end loop;
  return lpad(to_hex(h), 8, '0');
end;
$$;

create or replace function public.vb_mask_exam_items(p_items jsonb)
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'masked', true,
      'itemId', 'q' || n,
      'wordId', 'q' || n,
      'qType', q,
      'options', case when jsonb_typeof(it -> 'options') = 'array' then it -> 'options' else '[]'::jsonb end,
      'word', case q
        when 'collocation' then ''
        when 'spelling' then left(ans, 1) || repeat('_', greatest(char_length(ans) - 1, 0))
        else coalesce(it ->> 'word', '') end,
      'meaning', case when q = 'spelling' then coalesce(it ->> 'meaning', '') else '' end,
      'ipa', case when q = 'meaning' then coalesce(it ->> 'ipa', '') else '' end,
      'pos', case when q = 'collocation' then '' else coalesce(it ->> 'pos', '') end,
      'exampleEn', case when q = 'collocation' and blanked is distinct from it ->> 'exampleEn' then coalesce(blanked, '') else '' end,
      'exampleKo', case when q = 'collocation' then coalesce(it ->> 'exampleKo', '') else '' end,
      'grammar', ''
    )
    || case when q = 'spelling' then jsonb_build_object('voice', public.vb_voice_name(ans)) else '{}'::jsonb end
    || case when q = 'grammar' and n = 1 then jsonb_build_object('unitId', coalesce(it ->> 'unitId', '')) else '{}'::jsonb end
    order by n), '[]'::jsonb)
  from (
    select
      e.n,
      e.it,
      coalesce(e.it ->> 'qType', '') as q,
      a.ans,
      case when a.ans <> '' then regexp_replace(
        e.it ->> 'exampleEn',
        '(?<![A-Za-z''’-])(?:'
          || regexp_replace(regexp_replace(a.ans, '([.*+?^${}()|\[\]\\])', '\\\1', 'g'), '\s+', '\\s+', 'g')
          || case when btrim(e.it ->> 'word') ~ '^[A-Za-z]{3,}$'
               then '|' || regexp_replace(btrim(e.it ->> 'word'), '[ey]$', '', 'i') || '(?:s|es|ed|ing|e|y|ies|ied)?' else '' end
          || ')(?![A-Za-z-])',
        '____', 'gi') end as blanked
    from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end)
      with ordinality as e(it, n)
    cross join lateral (
      select btrim(coalesce(case when jsonb_typeof(e.it -> 'acceptableAnswers') = 'array'
        then e.it -> 'acceptableAnswers' ->> 0 end, '')) as ans
    ) a
  ) s;
$$;

-- 정답이 하나라도 든 문항 목록인지
create or replace function public.vb_exam_items_have_answers(p_items jsonb)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $$
  select jsonb_typeof(p_items) = 'array'
    and jsonb_path_exists(p_items, '$[*].acceptableAnswers[*]');
$$;

revoke all on function public.vb_voice_name(text) from public, anon, authenticated;
revoke all on function public.vb_mask_exam_items(jsonb) from public, anon, authenticated;
revoke all on function public.vb_exam_items_have_answers(jsonb) from public, anon, authenticated;

-- =========================================================================
-- 3) 이미 보낸 시험: 내지 않은 것만 나눠 담는다
-- =========================================================================
drop trigger if exists trg_guard_assignment_snapshot on public.assignments;

insert into public.exam_answer_keys (assignment_id, items)
select id, exam_items_snapshot
from public.assignments
where status <> 'submitted' and public.vb_exam_items_have_answers(exam_items_snapshot)
on conflict (assignment_id) do update set items = excluded.items;

update public.assignments
set exam_items_snapshot = public.vb_mask_exam_items(exam_items_snapshot)
where status <> 'submitted' and public.vb_exam_items_have_answers(exam_items_snapshot);

-- =========================================================================
-- 4) 앞으로 저장되는 시험
-- =========================================================================
create or replace function public.guard_assignment_snapshot_immutability()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full jsonb;
begin
  if tg_op = 'UPDATE' then
    if old.status in ('in_progress', 'submitted')
       and new.exam_items_snapshot is distinct from old.exam_items_snapshot then
      raise exception 'Cannot modify exam_items_snapshot after exam has started or been submitted';
    end if;
    new.updated_at := now();
  end if;

  if new.status = 'submitted' then
    -- 제출됨: 원래 문항을 되돌린다. 보관한 것이 없으면(013 이전에 낸 시험) 그대로 둔다.
    if tg_op = 'UPDATE' and old.status is distinct from 'submitted' then
      select k.items into v_full from public.exam_answer_keys k where k.assignment_id = new.id;
      if v_full is not null then
        new.exam_items_snapshot := v_full;
      end if;
    end if;
  elsif public.vb_exam_items_have_answers(new.exam_items_snapshot) then
    -- 제출 전: 정답이 든 원래 문항은 따로 담고, 학생이 읽는 행에는 가린 문항만 남긴다.
    insert into public.exam_answer_keys (assignment_id, items)
    values (new.id, new.exam_items_snapshot)
    on conflict (assignment_id) do update set items = excluded.items;
    new.exam_items_snapshot := public.vb_mask_exam_items(new.exam_items_snapshot);
  end if;
  return new;
end;
$$;

create trigger trg_guard_assignment_snapshot
  before insert or update on public.assignments
  for each row execute procedure public.guard_assignment_snapshot_immutability();

commit;

-- PostgREST 스키마 캐시 갱신(새 표가 바로 보이게)
notify pgrst, 'reload schema';
-- <<< END 013_v1186_exam_answer_keys.sql <<<
