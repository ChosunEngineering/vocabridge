-- 013 적용 전 상태: 선생님 둘, 학생 둘, 내지 않은 시험 1, 낸 시험 1
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000a1', 'tutor-a@example.com', '{"role":"tutor"}'),
  ('00000000-0000-4000-8000-0000000000a2', 'tutor-b@example.com', '{"role":"tutor"}'),
  ('00000000-0000-4000-8000-0000000000b1', 'student-a@example.com', '{"role":"student"}'),
  ('00000000-0000-4000-8000-0000000000b2', 'student-b@example.com', '{"role":"student"}');
set session_replication_role = replica; -- 역할 변경 방지 트리거를 잠깐 끈다(준비 자료)
update public.profiles set role = 'tutor' where id in ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2');
insert into public.students (id, tutor_id, auth_user_id, name) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', '학생가'),
  ('00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000b2', '학생나');
set session_replication_role = origin;
create table public.t_items (items jsonb);
insert into public.t_items values ('[
  {"itemId":"item-1-w1","wordId":"w1","qType":"meaning","options":["확인하다","수익","적자","준수하다"],"acceptableAnswers":["확인하다"],"word":"confirm","meaning":"확인하다","ipa":"/k/","pos":"v.","exampleEn":"Please confirm it.","exampleKo":"확인해 주세요.","grammar":"confirm that"},
  {"itemId":"item-2-w2","wordId":"w2","qType":"collocation","options":["implemented","allocated","verified","postponed"],"acceptableAnswers":["implemented"],"word":"implement","meaning":"시행하다","ipa":"/i/","pos":"v.","exampleEn":"The policy was implemented last year.","exampleKo":"그 정책은 작년에 시행되었다.","grammar":"implement a plan"},
  {"itemId":"item-3-w3","wordId":"w3","qType":"spelling","options":[],"acceptableAnswers":["revenue"],"word":"revenue","meaning":"수익","ipa":"/r/","pos":"n.","exampleEn":"Annual revenue grew.","exampleKo":"연 수익이 늘었다.","grammar":"annual revenue"}
]');
insert into public.assignments (id, tutor_id, student_id, student_name, title, exam_items_snapshot, status)
select v.id::uuid, '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', '학생가', v.title, t.items, v.status
from public.t_items t, (values
  ('00000000-0000-4000-8000-0000000000d1', '보낸 시험', 'assigned'),
  ('00000000-0000-4000-8000-0000000000d2', '낸 시험', 'submitted')) v(id, title, status);
