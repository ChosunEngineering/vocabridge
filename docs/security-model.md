# VocaBridge V2 보안 및 RLS 모델 (`docs/security-model.md`)

## 1. 역할 및 소유권 구조
- `profiles.role` (`tutor` | `student`): 회원가입 트리거로 생성되며, RLS `WITH CHECK`로 클라이언트의 임의 역할 승격을 차단합니다.
- `students.tutor_id` -> 교사 소유권 / `students.auth_user_id` -> 학생 계정 연결(`link_student_by_invite_code` RPC 사용).
- `assignments.tutor_id` 및 `assignments.student_id` -> 교사별·학생별 격리.
- `exam_results.assignment_id` + `exam_results.student_auth_id` -> 본인 배정 시험에만 1회 제출 허용(`uq_exam_results_assignment_student`).

## 2. 제거된 P0 보안 취약점
- 기존 V1 `Allow anon read/insert assignments`, `Allow anon read/insert results` 4개 정책 전면 삭제.
- 프론트엔드에 `service_role` 키를 절대 포함하지 않으며, 오직 로그인된 사용자의 JWT(`Authorization: Bearer <access_token>`)만 전송합니다.

## 3. 마이그레이션 적용 및 롤백 순서
1. 기존 운영 DB 스냅샷 백업 (`pg_dump` 또는 Supabase Dashboard Backup)
2. `supabase/migrations/001_v2_auth_profiles_and_ownership.sql` 실행 (컬럼·제약·인덱스 멱등 추가 및 `pending->assigned`, `completed->submitted` 상태 보정)
3. 기존 NULL `tutor_id` 행 소유권 정리 (운영 데이터 확인 후)
4. `supabase/migrations/002_v2_strict_rls_and_rpcs.sql` 실행 (익명 정책 제거 + 엄격 RLS 적용)
5. `tests/security/rls_verification.sql` 실행으로 정책 검증

## 4. v8 변경
- **결제 웹훅 재전송 방지 강화**: 서명 대상에 `x-webhook-timestamp`를 포함(`<timestamp>.<원문 body>`). 기존에는 body만 서명해, 캡처한 요청의 시각 헤더만 바꾸면 5분 창을 통과할 수 있었습니다. 이전 방식은 `BILLING_WEBHOOK_ALLOW_LEGACY_SIG=1`일 때만 임시로 받습니다.
- **학습 리포트 정제**: 학생 기기가 보낸 `progress_report`는 클라이언트와 서버(`submit-exam`) 양쪽에서 숫자와 문법 단원 코드(`g숫자`)만 남기고 버립니다. DB 제약으로 객체 형식·16KB 이하만 저장됩니다(마이그레이션 007). 첫 제출(`duplicate === false`)일 때만 본인 결과 행(`student_auth_id = 사용자`)에 기록합니다.
- **문법 문항 검증**: `qType: 'grammar'` 문항은 키 `g단원:번호`, 단원 `g단원` 형식만 받고, 해설은 600자로 자릅니다. 채점은 기존과 같이 시험 스냅샷의 정답과 정확히 비교합니다.
