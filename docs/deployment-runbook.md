# VocaBridge V2 스테이징 · 운영 배포 런북

1. **DB 백업**: Supabase Dashboard → Database → Backups 또는 `pg_dump` 스냅샷 확보.
2. **마이그레이션 순차 실행**:
   - `supabase/migrations/001_v2_auth_profiles_and_ownership.sql`
   - `supabase/migrations/002_v2_strict_rls_and_rpcs.sql`
   - `supabase/migrations/003_v2_subscriptions_and_quotas.sql`
   - `supabase/migrations/004_v2_gate0_security_hardening.sql`
   - `supabase/migrations/005_v2_gate0_integrity_and_grants.sql`
   - `supabase/migrations/006_v3_students_target_score.sql`
   - `supabase/migrations/007_v8_grammar_progress.sql` (v8: `exam_results.progress_report`)
   - `supabase/migrations/008_v11_tutor_roster.sql` (v11: 선생님 학생 관리 RPC + 연결 위조 방지 트리거)
   - `supabase/migrations/009_v114_free_service_self_onboarding_legal.sql` (v11.4: 무료 서비스 전환 — 학생 수 쿼터 트리거 해제, `become_tutor` 셀프 온보딩 RPC, `user_consents`/`record_consent`)
   - `supabase/migrations/010_v116_tutor_email_allowlist.sql` (v11.6: 통합 로그인 — `approved_tutor_emails` 화이트리스트 테이블(RLS·비공개), `resolve_login_role()` 로그인 역할 확정 RPC, `become_tutor()` 화이트리스트 잠금)
   - `supabase/migrations/011_v117_fix_service_role_guc_check.sql`
   - `supabase/migrations/012_v1185_fix_invite_functions_search_path.sql` (초대 코드 재발급·연결 해제 함수 수정)
   - `supabase/migrations/013_v1186_exam_answer_keys.sql` (시험 정답 보호. **`submit-exam` 과 앱을 먼저 배포한 뒤** 적용: `docs/exam-answer-protection.md`)
   - v11.6 선생님 승인: 운영자가 SQL 편집기에서 직접 추가합니다. 예) `insert into public.approved_tutor_emails(email, note) values ('teacher@example.com', '홍길동 선생님');` (초기 목록은 비워 둡니다.)
3. **보안 검증**: `tests/security/rls_verification.sql` 실행 (0 errors 확인).
4. **Edge Functions 배포**:
   - `supabase functions deploy submit-exam`
   - `billing-webhook` 은 v11.4부터 **무료 서비스라 배포하지 않습니다**(이미 배포돼 있으면 `supabase functions delete billing-webhook` 로 내려도 됩니다. 코드·테이블은 이력 보존용).
   - v8: 웹훅 서명은 `HMAC-SHA256(secret, "<x-webhook-timestamp>.<원문 body>")`의 16진수입니다. 보내는 쪽이 아직 body만 서명하면 옮기는 동안만 `BILLING_WEBHOOK_ALLOW_LEGACY_SIG=1`을 두고, 옮긴 뒤 지웁니다.
5. **정적 앱 배포 (Vercel / Netlify)**:
   - `npm install && npm run build` 후 `dist/` 폴더를 배포하면 `/tutor`와 `/student`가 독립 PWA로 호스팅되고, `/legal/`에 이용약관·개인정보처리방침 페이지가 생성됩니다. (v8: 배포본은 Tailwind CSS가 HTML 안에 들어 있어 `cdn.tailwindcss.com`을 쓰지 않습니다.)
   - v11.4: `vercel.json`·`netlify.toml`의 CSP·HSTS 헤더가 함께 배포됩니다. 배포 후 브라우저 개발자도구 콘솔에서 CSP 위반(`Refused to load …`)이 없는지 확인하세요. CDN 버전을 올리면 HTML의 `integrity` 해시도 같이 갱신해야 합니다.
6. **자동 테스트 실행**:
   - `npm run test:unit`
   - `BASE_URL=https://your-staging-domain npm run test:e2e`
