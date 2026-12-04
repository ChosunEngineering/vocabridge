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
