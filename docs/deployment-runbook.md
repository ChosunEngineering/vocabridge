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
3. **보안 검증**: `tests/security/rls_verification.sql` 실행 (0 errors 확인).
4. **Edge Functions 배포**:
   - `supabase functions deploy submit-exam`
   - `supabase functions deploy billing-webhook` (환경변수 `BILLING_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` 설정)
   - v8: 웹훅 서명은 `HMAC-SHA256(secret, "<x-webhook-timestamp>.<원문 body>")`의 16진수입니다. 보내는 쪽이 아직 body만 서명하면 옮기는 동안만 `BILLING_WEBHOOK_ALLOW_LEGACY_SIG=1`을 두고, 옮긴 뒤 지웁니다.
5. **정적 앱 배포 (Vercel / Netlify)**:
   - `npm install && npm run build` 후 `dist/` 폴더를 배포하면 `/tutor`와 `/student`가 독립 PWA로 호스팅됩니다. (v8: 배포본은 Tailwind CSS가 HTML 안에 들어 있어 `cdn.tailwindcss.com`을 쓰지 않습니다.)
6. **자동 테스트 실행**:
   - `npm run test:unit`
   - `BASE_URL=https://your-staging-domain npm run test:e2e`
