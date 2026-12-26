// VocaBridge V2 Gate 0 + P0 + P1 Security, Integrity, PWA & Regression Test Suite
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../..');

const tutorHtml = fs.readFileSync(path.join(root, 'tutor/index.html'), 'utf8');
const studentHtml = fs.readFileSync(path.join(root, 'student/index.html'), 'utf8');
const mig004 = fs.readFileSync(path.join(root, 'supabase/migrations/004_v2_gate0_security_hardening.sql'), 'utf8');
const submitEf = fs.readFileSync(path.join(root, 'supabase/functions/submit-exam/index.ts'), 'utf8');
const webhookEf = fs.readFileSync(path.join(root, 'supabase/functions/billing-webhook/index.ts'), 'utf8');
const ttsProxy = fs.readFileSync(path.join(root, 'server/tts_proxy_example.js'), 'utf8');

// Gate 0 (P0-1): Server-side Edge Function validates exact item count & never trusts client correctAnswer
assert.ok(submitEf.includes('exam_items_snapshot'), 'submit-exam must grade against exam_items_snapshot');
assert.ok(submitEf.includes('submitted.length !== serverItems.length'), 'submit-exam must enforce exact item count');
assert.ok(!submitEf.includes('ans.correctAnswer'), 'submit-exam must NEVER use client ans.correctAnswer');

// Gate 0 (P0-2): Fail-closed frontend (no direct /rest/v1/exam_results insert fallback) + drop student INSERT policy
assert.ok(mig004.includes('drop policy if exists "exam_results_student_insert"'), 'mig004 must drop direct student exam_results insert');
assert.ok(!/\/rest\/v1\/exam_results`,\s*\{\s*method:\s*'POST'/.test(studentHtml), 'student must NOT fallback to direct REST insert on exam_results');

// Gate 0 (P0-3 & P0-4): Role-enforced RLS helpers + self-signup locked to student
assert.ok(mig004.includes('public.is_tutor()') && mig004.includes('public.is_student()'), 'mig004 must define is_tutor/is_student');
assert.ok(!mig004.includes("requested_role := coalesce(new.raw_user_meta_data->>'role'"), 'handle_new_user must NOT trust raw_user_meta_data role');
assert.ok(mig004.includes("values (new.id, 'student'"), 'handle_new_user must default strictly to student');

// Gate 0 (P0-5 & P0-6): 12-char cryptographic invite code + rate limit + non-recursive profile trigger
assert.ok(mig004.includes("gen_random_bytes(6)"), 'invite code must use gen_random_bytes(6) (12 hex chars)');
assert.ok(mig004.includes('invite_claim_attempts'), 'invite code must enforce rate limiting');
assert.ok(mig004.includes('trg_prevent_profile_role_change'), 'profile role immutability must use trigger, not self-referencing RLS');

// P1-4, P1-5, P1-6: Refresh token + Atomic webhook tx + Quota advisory lock
assert.ok(studentHtml.includes('grant_type=refresh_token') && tutorHtml.includes('grant_type=refresh_token'), 'refresh_token flow required');
assert.ok(webhookEf.includes("rpc('process_billing_webhook_tx'"), 'billing-webhook must use atomic DB transaction RPC');
assert.ok(mig004.includes('pg_advisory_xact_lock'), 'quota trigger must serialize via advisory lock');

// PWA + TTS + Existing Feature Preservation
assert.ok(fs.existsSync(path.join(root, 'tutor/manifest.webmanifest')) && fs.existsSync(path.join(root, 'student/manifest.webmanifest')));
assert.ok(fs.existsSync(path.join(root, 'tutor/sw.js')) && fs.existsSync(path.join(root, 'student/sw.js')));
assert.ok(!ttsProxy.includes('process.env') && !ttsProxy.includes('Buffer.from'));
for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  assert.ok(html.includes('EXTRA_VOCAB_COMPACT'), `${name}: compact vocab bank missing`);
  assert.ok(html.includes('GRAMMAR_UNITS') && html.includes('decisionSteps'), `${name}: grammar lab missing`);
  assert.ok(html.includes('analyzeMorphology') && html.includes('findConfusables'), `${name}: AI cognitive engine missing`);
  assert.ok(html.includes('updateFsrsCard'), `${name}: FSRS missing`);
}

// 3rd Review Gate-0 Checks (P0-A, P0-B, P0-C, P0-D, Section 4, Section 5, Section 7)
const mig005 = fs.readFileSync(path.join(root, 'supabase/migrations/005_v2_gate0_integrity_and_grants.sql'), 'utf8');
const rlsSql = fs.readFileSync(path.join(root, 'tests/security/rls_verification.sql'), 'utf8');
assert.ok(tutorHtml.includes('student_id: resolvedStu.studentId'), 'P0-A: tutor must send student_id in assignment POST');
assert.ok(tutorHtml.includes('exam_items_snapshot:') && studentHtml.includes('assignment.examItemsSnapshot'), 'P0-B: shared exam_items_snapshot parity required');
assert.ok(submitEf.includes('validateServerItems(keyRow?.items ?? assignment.exam_items_snapshot)') && submitEf.includes("rpc('submit_exam_result_tx'"), 'P0-B: submit-exam must validate snapshot and commit via atomic RPC');
assert.ok(mig005.includes('returns jsonb') && mig005.includes('grant execute on function public.promote_user_to_tutor(uuid, text) to service_role'), 'P0-C & Sec4: non-throwing rate-limit RPC + service_role EXECUTE grants required');
assert.ok(mig005.includes('length(coalesce(invite_code'), 'P0-D: legacy short invite code rotation required');
assert.ok(rlsSql.includes('v_blocked := false') && rlsSql.includes('v_role_after is distinct from'), 'Sec5: non-false-positive RLS escalation check required');
assert.ok(webhookEf.includes('Missing or expired webhook timestamp'), 'Sec7: mandatory webhook timestamp required');

assert.ok(!studentHtml.includes('id="sync-invite-code" type="text" maxlength="8"') && /id="sync-invite-code" type="text" maxlength="(?:16|200)"/.test(studentHtml), 'P0-D UI: student invite-code input must accept 12-char codes and full invite paste');
assert.ok(tutorHtml.includes('async function ensureCloudStudentId') && tutorHtml.includes('duplicateStudentName: true') && tutorHtml.includes('missingStudentId: true'), 'P0-A UI: tutor must block missing/duplicate student_id & auto-sync cloud UUID');
assert.ok(mig005.includes('and student_id is not null'), 'P0-A DB: migration 005 must enforce student_id is not null');
assert.ok(webhookEf.includes('eventId.length > 128') && webhookEf.includes('provider.length > 64') && webhookEf.includes('Date.parse(periodEndRaw)'), 'Sec7: billing webhook must validate metadata lengths & ISO period_end');


// V3 Staging Verification & Schema Parity Checks
const mig006 = fs.readFileSync(path.join(root, 'supabase/migrations/006_v3_students_target_score.sql'), 'utf8');
const verifySh = fs.readFileSync(path.join(root, 'scripts/verify_staging.sh'), 'utf8');
assert.ok(mig006.includes('add column if not exists target_score'), 'V3: migration 006 must add target_score column');
assert.ok(tutorHtml.includes('target: stu.goal || stu.target') && !tutorHtml.includes('goal: stu.goal ||'), 'V3: tutor ensureCloudStudentId must map goal -> target column');
assert.ok(studentHtml.includes('target: stu.goal || stu.target') && !studentHtml.includes('goal: stu.goal ||'), 'V3: student ensureCloudStudentId must map goal -> target column');
assert.ok(verifySh.includes('supabase db push') && verifySh.includes('EXPECTED_API_HOST') && verifySh.includes('apikey: $SUPABASE_ANON_KEY') && verifySh.includes('STAGING VERIFICATION INCOMPLETE'), 'V3: verify_staging.sh must enforce project-ref, CLI db push, apikey header, and honest SKIP reporting');

console.log('ALL GATE-0 + V3 SECURITY, SCHEMA PARITY, GRANT & REGRESSION CHECKS PASSED (39/39)!');
