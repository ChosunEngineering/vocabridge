-- VocaBridge V2/V3 Gate-1 Cross-Account RLS Isolation & Permission Matrix
-- Run in staging PostgreSQL inside a transaction (automatically rolled back).

begin;

-- 1) Verify ZERO anon policies on sensitive tables
do $$
declare v_cnt int;
begin
  select count(*) into v_cnt from pg_policies
  where schemaname = 'public'
    and tablename in ('profiles', 'students', 'custom_words', 'assignments', 'exam_results', 'subscriptions', 'user_consents', 'approved_tutor_emails')
    and ('anon' = any(roles) or policyname ilike '%anon%');
  if v_cnt > 0 then raise exception 'FAIL: % anon policies still exist', v_cnt; end if;
end $$;

-- 2) Verify NO direct student INSERT policy on exam_results (P0-2)
do $$
declare v_cnt int;
begin
  select count(*) into v_cnt from pg_policies
  where schemaname = 'public' and tablename = 'exam_results' and cmd = 'INSERT';
  if v_cnt > 0 then raise exception 'FAIL: direct INSERT policy still exists on exam_results'; end if;
end $$;

-- 2-1) v11.4: 무료 서비스 — 학생 수 쿼터 트리거가 없어야 한다
do $$
begin
  if exists (select 1 from pg_trigger where tgname = 'trg_enforce_student_quota') then
    raise exception 'FAIL: student quota trigger still attached (v11.4 free service)';
  end if;
  if not exists (select 1 from pg_proc where proname = 'become_tutor') then
    raise exception 'FAIL: become_tutor() missing';
  end if;
  if not exists (select 1 from pg_proc where proname = 'record_consent') then
    raise exception 'FAIL: record_consent() missing';
  end if;
  if not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                 where n.nspname = 'public' and c.relname = 'user_consents' and c.relrowsecurity) then
    raise exception 'FAIL: user_consents RLS not enabled';
  end if;

  -- 2-2) v11.6: 선생님 이메일 화이트리스트 — RLS + 정책 없음(기본 거부) + RPC 존재
  if not exists (select 1 from pg_proc where proname = 'resolve_login_role') then
    raise exception 'FAIL: resolve_login_role() missing';
  end if;
  if not exists (select 1 from pg_proc where proname = 'is_approved_tutor_email') then
    raise exception 'FAIL: is_approved_tutor_email() missing';
  end if;
  if not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                 where n.nspname = 'public' and c.relname = 'approved_tutor_emails' and c.relrowsecurity) then
    raise exception 'FAIL: approved_tutor_emails RLS not enabled';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'approved_tutor_emails') then
    raise exception 'FAIL: approved_tutor_emails must not expose policies to anon/authenticated';
  end if;
end $$;

-- 3) Verify role helper functions exist & profiles role trigger exists (P0-3, P0-6)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'is_tutor') then
    raise exception 'FAIL: public.is_tutor() missing';
  end if;
  if not exists (select 1 from pg_proc where proname = 'is_student') then
    raise exception 'FAIL: public.is_student() missing';
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_prevent_profile_role_change') then
    raise exception 'FAIL: trg_prevent_profile_role_change missing';
  end if;
end $$;

-- 4) Full Cross-Account & Role Permission Matrix (anon, Tutor A/B, Student A/B)
do $$
declare
  v_tutor_a uuid := '11111111-1111-1111-1111-111111111111';
  v_tutor_b uuid := '22222222-2222-2222-2222-222222222222';
  v_stu_a   uuid := '33333333-3333-3333-3333-333333333333';
  v_stu_b   uuid := '44444444-4444-4444-4444-444444444444';
  v_rec_id  uuid;
  v_asg_id  uuid;
  v_cnt     int;
  v_blocked boolean;
  v_role_after text;
  v_role_json jsonb;
begin
  insert into auth.users(id, email) values
    (v_tutor_a, 'tutor_a@test.local'),
    (v_tutor_b, 'tutor_b@test.local'),
    (v_stu_a,   'stu_a@test.local'),
    (v_stu_b,   'stu_b@test.local')
  on conflict (id) do nothing;

  -- Confirm P0-4: promote only Tutor A/B via service_role
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform public.promote_user_to_tutor(v_tutor_a, 'rls_test');
  perform public.promote_user_to_tutor(v_tutor_b, 'rls_test');

  -- Seed Student A owned by Tutor A + Assignment owned by Tutor A for Student A
  insert into public.students(tutor_id, auth_user_id, name, target, target_score)
  values (v_tutor_a, v_stu_a, 'Student A', 'TOEIC 900', '900') returning id into v_rec_id;

  insert into public.assignments(tutor_id, student_id, student_name, title, mode, words_snapshot, exam_items_snapshot, status)
  values (
    v_tutor_a, v_rec_id, 'Student A', 'RLS Matrix Quiz', 'meaning',
    '[{"id":"w1","word":"implement","meaning":"시행하다"}]'::jsonb,
    '[{"itemId":"item-1-w1","wordId":"w1","qType":"meaning","acceptableAnswers":["시행하다"],"word":"implement","meaning":"시행하다"}]'::jsonb,
    'assigned'
  ) returning id into v_asg_id;

  -- [Matrix 1] anon role: must see 0 rows or fail on sensitive tables
  perform set_config('request.jwt.claim.role', 'anon', true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
  begin
    select count(*) into v_cnt from public.students where id = v_rec_id;
    if v_cnt <> 0 then raise exception 'FAIL: anon read students!'; end if;
  exception when insufficient_privilege then null;
  end;

  -- [Matrix 2] Tutor A: must read own student & assignment
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', v_tutor_a::text, true);
  execute 'set local role authenticated';
  select count(*) into v_cnt from public.students where id = v_rec_id;
  if v_cnt <> 1 then raise exception 'FAIL: Tutor A could not read own student'; end if;
  select count(*) into v_cnt from public.assignments where id = v_asg_id;
  if v_cnt <> 1 then raise exception 'FAIL: Tutor A could not read own assignment'; end if;

  -- [Matrix 3] Tutor B: must see 0 of Tutor A's students & assignments
  perform set_config('request.jwt.claim.sub', v_tutor_b::text, true);
  select count(*) into v_cnt from public.students where id = v_rec_id;
  if v_cnt <> 0 then raise exception 'FAIL: Tutor B could read Tutor A student!'; end if;
  select count(*) into v_cnt from public.assignments where id = v_asg_id;
  if v_cnt <> 0 then raise exception 'FAIL: Tutor B could read Tutor A assignment!'; end if;

  -- [Matrix 4] Student A: must read own assignment, must NOT insert into custom_words or exam_results
  perform set_config('request.jwt.claim.sub', v_stu_a::text, true);
  select count(*) into v_cnt from public.assignments where id = v_asg_id;
  if v_cnt <> 1 then raise exception 'FAIL: Student A could not read own assignment'; end if;

  v_blocked := false;
  begin
    insert into public.custom_words(tutor_id, word, meaning) values (v_tutor_a, 'hack', '해킹');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then raise exception 'FAIL: Student A inserted into custom_words!'; end if;

  v_blocked := false;
  begin
    insert into public.exam_results(assignment_id, student_id, student_auth_id, student_name, title, total, correct_count, score, passed)
    values (v_asg_id, v_rec_id, v_stu_a, 'Student A', 'Forged', 1, 1, 100, true);
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then raise exception 'FAIL: Student A directly inserted into exam_results!'; end if;

  -- [Matrix 5] Student B: must see 0 of Student A's profile & assignment
  perform set_config('request.jwt.claim.sub', v_stu_b::text, true);
  select count(*) into v_cnt from public.students where id = v_rec_id;
  if v_cnt <> 0 then raise exception 'FAIL: Student B could read Student A student row!'; end if;
  select count(*) into v_cnt from public.assignments where id = v_asg_id;
  if v_cnt <> 0 then raise exception 'FAIL: Student B could read Student A assignment!'; end if;

  -- [Matrix 6] Student B role escalation must be rejected AND profiles.role must remain 'student'
  v_blocked := false;
  begin
    update public.profiles set role = 'tutor' where id = v_stu_b;
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Student B role escalation UPDATE did not raise DB exception!';
  end if;
  select role into v_role_after from public.profiles where id = v_stu_b;
  if v_role_after is distinct from 'student' then
    raise exception 'FAIL: Student B role mutated to %!', v_role_after;
  end if;

  -- [Matrix 7a] v11.6 화이트리스트: 승인되지 않은 이메일은 become_tutor 로도 승격되지 않는다
  perform set_config('request.jwt.claim.sub', v_stu_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_stu_a::text, 'email', 'stu_a@test.local', 'role', 'authenticated')::text, true);
  perform public.become_tutor('rls_test_unapproved');
  select role into v_role_after from public.profiles where id = v_stu_a;
  if v_role_after is distinct from 'student' then
    raise exception 'FAIL: unapproved become_tutor() promoted student A (role=%)', v_role_after;
  end if;

  -- [Matrix 7b] 승인된 이메일(대소문자·공백 무시)이면 resolve_login_role 이 tutor 로 확정하고 이력을 남긴다
  reset role;
  insert into public.approved_tutor_emails(email, note) values ('  Stu_A@Test.Local ', 'rls_test');
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_stu_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_stu_a::text, 'email', 'stu_a@test.local', 'role', 'authenticated')::text, true);
  select public.resolve_login_role() into v_role_json;
  select role into v_role_after from public.profiles where id = v_stu_a;
  if v_role_after is distinct from 'tutor' then
    raise exception 'FAIL: resolve_login_role() did not promote approved email (role=%)', v_role_after;
  end if;
  select count(*) into v_cnt from public.role_change_audit
   where target_user_id = v_stu_a and new_role = 'tutor' and reason = 'login_role_resolution';
  if v_cnt < 1 then
    raise exception 'FAIL: resolve_login_role() did not write role_change_audit';
  end if;

  -- [Matrix 7c] authenticated 는 approved_tutor_emails 를 직접 읽을 수 없다
  v_blocked := false;
  begin
    select count(*) into v_cnt from public.approved_tutor_emails;
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then raise exception 'FAIL: authenticated read approved_tutor_emails!'; end if;

  -- [Matrix 7d] 화이트리스트에서 빠지면 다음 로그인에서 student 로 돌아온다
  reset role;
  delete from public.approved_tutor_emails where lower(btrim(email)) = 'stu_a@test.local';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_stu_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_stu_a::text, 'email', 'stu_a@test.local', 'role', 'authenticated')::text, true);
  select public.resolve_login_role() into v_role_json;
  select role into v_role_after from public.profiles where id = v_stu_a;
  if v_role_after is distinct from 'student' then
    raise exception 'FAIL: resolve_login_role() did not demote removed email (role=%)', v_role_after;
  end if;
end $$;

rollback;
