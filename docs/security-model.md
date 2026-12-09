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

## 5. v11.4 변경 (무료 서비스 · P2P 세션 보안 · 영작 엔진 · 보안 헤더)
- **무료 서비스**: 학생 수 쿼터(구독 플랜) 트리거를 마이그레이션 009에서 해제했습니다. `subscriptions`·`billing_webhook_events`는 이력 보존용이며 앱은 더 이상 조회하지 않습니다.
- **교사 셀프 온보딩**: `become_tutor()`(security definer)만 `profiles.role`을 `tutor`로 바꿀 수 있습니다. 트리거는 `app.vb_self_onboard=on`(RPC 내부에서 트랜잭션 한정으로만 설정)일 때만 통과시키고, 모든 변경은 `role_change_audit`에 남깁니다. 클라이언트가 `app.*` 설정을 직접 바꾸는 경로는 없습니다.
- **P2P 실시간 방**: 6자리 코드는 방 이름일 뿐이며, `crypto.getRandomValues`로 만든 32자 이상 세션 토큰(초대 링크 `?key=`) 또는 호스트의 화면 승인이 있어야 입장합니다. 승인되지 않은 연결의 메시지와 토큰 없는 `RESULT`는 무시하고, `RESULT`는 선생님 기기의 `examItemsSnapshot`으로 다시 채점합니다(`verifiedBy: host_recompute`). payload 상한 512KB.
- **영작 점검**: 외부 공개 문법 API 호출을 제거하고 `shared/writing-feedback.mjs`(규칙 기반 + 사전 철자)로 대체했습니다. 학생 문장이 외부로 전송되지 않습니다.
- **약관·개인정보 동의**: 로그인 전 동의(만 14세 미만 법정대리인 동의 포함)를 기기에 저장하고, 로그인 후 `record_consent` RPC로 `user_consents`에 기록합니다. 테이블은 RLS로 본인 행만 조회 가능하고 쓰기는 RPC로만 허용됩니다.
- **보안 헤더**: `vercel.json`/`netlify.toml`에 CSP(`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'self'`, 허용 호스트 목록), HSTS(2년), COOP를 적용했고, 외부 CDN 스크립트·Pretendard CSS에 SRI(`integrity=sha384-…`)를 붙였습니다. 앱이 단일 HTML 인라인 스크립트 구조라 `script-src`에 `'unsafe-inline'`은 불가피하며, `'unsafe-eval'`은 쓰지 않습니다.
