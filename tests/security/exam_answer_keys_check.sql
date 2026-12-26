-- 013 적용 뒤 확인. 하나라도 어긋나면 멈춘다.
create function pg_temp.ok(p boolean, m text) returns void language plpgsql as $$
begin if p is not true then raise exception 'FAIL: %', m; end if; raise notice 'ok: %', m; end $$;
create function pg_temp.login(p_id text, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', p_role)::text, false)::text; $$;
grant execute on all functions in schema pg_temp to authenticated, service_role;
grant select on public.t_items to authenticated, service_role;

-- 이미 보낸 시험: 내지 않은 것만 가려졌다
select pg_temp.ok(exam_items_snapshot::text not like '%acceptableAnswers%', '내지 않은 시험이 가려졌다') from public.assignments where title = '보낸 시험';
select pg_temp.ok(exam_items_snapshot = (select items from public.t_items), '낸 시험은 그대로다') from public.assignments where title = '낸 시험';

-- 선생님(옛 화면과 같은 방식)이 새 시험을 보낸다
select pg_temp.login('00000000-0000-4000-8000-0000000000a1', 'authenticated');
set role authenticated;
begin;
insert into public.assignments (id, tutor_id, student_id, student_name, title, exam_items_snapshot, status, idempotency_key)
select '00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', '학생가', '새 시험', items, 'assigned', 'asg:x' from public.t_items;
commit;
select pg_temp.ok((select items from public.exam_answer_keys where assignment_id = '00000000-0000-4000-8000-0000000000d3') = (select items from public.t_items), '시험을 낸 선생님은 정답을 읽는다');

-- 다른 선생님은 못 읽는다
reset role; select pg_temp.login('00000000-0000-4000-8000-0000000000a2', 'authenticated'); set role authenticated;
select pg_temp.ok(not exists (select 1 from public.exam_answer_keys), '다른 선생님은 정답을 못 읽는다');

-- 학생: 자기 시험은 보이고 정답은 어디에도 없다
reset role; select pg_temp.login('00000000-0000-4000-8000-0000000000b1', 'authenticated'); set role authenticated;
select pg_temp.ok(count(*) = 3, '학생에게 시험 3건이 보인다') from public.assignments;
select pg_temp.ok(not exists (select 1 from public.exam_answer_keys), '학생은 정답 표를 못 읽는다');
select pg_temp.ok(bool_and(s !~ '"acceptableAnswers"|item-|"w[123]"|revenue|implement a plan|confirm that|작년에 시행되었다.*implemented last'), '정답을 알려 주는 값이 없다')
from (select exam_items_snapshot::text s from public.assignments where status = 'assigned') x;
select pg_temp.ok(e ->> 'exampleEn' = 'The policy was ____ last year.' and e ->> 'word' = '', '예문은 빈칸으로 온다')
from public.assignments a, jsonb_array_elements(a.exam_items_snapshot) e where a.title = '새 시험' and e ->> 'qType' = 'collocation';
select pg_temp.ok(e ->> 'word' = 'r______' and e ->> 'meaning' = '수익', '철자 문제는 첫 글자와 글자 수만 온다')
from public.assignments a, jsonb_array_elements(a.exam_items_snapshot) e where a.title = '새 시험' and e ->> 'qType' = 'spelling';
do $$ begin
  begin insert into public.exam_answer_keys values ('00000000-0000-4000-8000-0000000000d3', '[]'); raise exception 'FAIL: 학생이 정답 표에 썼다';
  exception when insufficient_privilege then raise notice 'ok: 학생은 정답 표에 못 쓴다'; end;
  update public.assignments set status = 'submitted'; -- RLS 로 0건
  begin perform public.vb_exam_items_have_answers('[]'); raise exception 'FAIL: 학생이 내부 함수를 불렀다';
  exception when insufficient_privilege then raise notice 'ok: 학생은 내부 함수를 못 부른다'; end;
end $$;
select pg_temp.ok(count(*) = 2, '학생은 상태를 바꿔 정답을 꺼낼 수 없다') from public.assignments where status = 'assigned';

-- 제출: 서버(service_role)가 결과를 저장하면 원래 문항이 돌아온다
reset role; select pg_temp.login(null, 'service_role'); set role service_role;
select pg_temp.ok((public.submit_exam_result_tx('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000b1',
  '학생가', '새 시험', 3, 2, 67, false, 0, 1.0, '[]', '["w3"]', '[{"itemId":"item-1-w1"}]', 'res:x') ->> 'ok')::boolean, '제출이 저장된다');
reset role; select pg_temp.login('00000000-0000-4000-8000-0000000000b1', 'authenticated'); set role authenticated;
select pg_temp.ok(exam_items_snapshot = (select items from public.t_items), '낸 뒤에는 원래 문항이 보인다') from public.assignments where title = '새 시험';
select pg_temp.ok(count(*) = 1, '학생이 자기 결과를 읽는다') from public.exam_results;

-- 선생님이 시험을 지우면 정답도 지워진다. 제출된 문항은 여전히 못 바꾼다.
reset role; select pg_temp.login('00000000-0000-4000-8000-0000000000a1', 'authenticated'); set role authenticated;
do $$ begin
  begin update public.assignments set exam_items_snapshot = '[]' where title = '새 시험'; raise exception 'FAIL: 낸 시험의 문항이 바뀌었다';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'ok: 낸 시험의 문항은 못 바꾼다'; end;
end $$;
delete from public.assignments where title = '새 시험';
reset role;
select pg_temp.ok(not exists (select 1 from public.exam_answer_keys where assignment_id = '00000000-0000-4000-8000-0000000000d3'), '시험을 지우면 정답도 지워진다');
