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
