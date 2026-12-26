-- Migration 012: 초대 코드 재발급·학생 연결 해제 함수가 gen_random_bytes 를 찾도록 search_path 에 extensions 를 더한다.
--
-- 원인: Supabase 는 pgcrypto 를 extensions 스키마에 둔다. 두 함수의 search_path 는 public 뿐이라
--       선생님이 '초대 코드 재발급'이나 '연결 해제'를 누르면 "function gen_random_bytes(integer) does not exist" 로 실패했다.
-- 운영 적용: 2026-12-26 적용 완료 (Supabase 마이그레이션 이름 fix_invite_functions_search_path). 다시 실행해도 결과는 같다.
-- 함수 본문과 학생 기록은 바꾸지 않는다.

alter function public.tutor_reissue_invite(uuid) set search_path = public, extensions;
alter function public.tutor_unlink_student(uuid) set search_path = public, extensions;
