// VocaBridge v11.7.1 — 시험 제출 DB RPC service_role GUC 수정 · 클라이언트 서버 오류 처리 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const pkg = JSON.parse(read('package.json'));
const tutorHtml = read('tutor/index.html');
const studentHtml = read('student/index.html');
const mig011 = read('supabase/migrations/011_v117_fix_service_role_guc_check.sql');
const rootHtml = read('index.html');
const readme = read('README.md');
const gemini = read('GEMINI.md');

function sliceBetween(src, startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  assert.ok(a >= 0, `marker not found: ${startMarker}`);
  const b = src.indexOf(endMarker, a + startMarker.length);
  assert.ok(b > a, `end marker not found: ${endMarker}`);
  return src.slice(a, b);
}

const GUARD = "coalesce(\n    nullif(current_setting('request.jwt.claim.role', true), ''),\n    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',\n    auth.role()\n  ) is distinct from 'service_role'";
const TRIGGER_GUARD = "coalesce(\n       nullif(current_setting('request.jwt.claim.role', true), ''),\n       nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',\n       auth.role()\n     ) is distinct from 'service_role'";

test('v11.7.1: 마이그레이션 011이 4개 함수의 service_role GUC 가드를 신·구 호환으로 교체한다', () => {
  assert.ok(fs.existsSync(path.join(root, 'supabase/migrations/011_v117_fix_service_role_guc_check.sql')));
  assert.ok(mig011.includes('begin;') && mig011.includes('commit;'), '트랜잭션으로 감싼 멱등 마이그레이션');
  for (const fn of ['submit_exam_result_tx', 'process_billing_webhook_tx', 'promote_user_to_tutor', 'prevent_profile_role_change']) {
    assert.ok(mig011.includes(`create or replace function public.${fn}(`), `${fn} 재정의`);
  }
  assert.ok(mig011.includes("nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'"), 'request.jwt.claims JSON 판별');
  assert.ok(mig011.includes('auth.role()'), 'auth.role() 폴백');
  assert.ok(mig011.includes(GUARD), 'RPC 3종의 이중 호환 가드');
  assert.ok(mig011.includes(TRIGGER_GUARD), '트리거의 이중 호환 가드');
  // 구형 GUC 단독 가드가 남아 있으면 안 된다
  assert.ok(!mig011.includes("if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then"), '구형 단독 가드 제거');
  assert.ok(!mig011.includes("and current_setting('request.jwt.claim.role', true) is distinct from 'service_role'"), '트리거 구형 단독 가드 제거');
  // 트리거 예외 조건 보존
  assert.ok(mig011.includes("coalesce(current_setting('app.vb_self_onboard', true), '') <> 'on'"), 'app.vb_self_onboard 예외 보존');
  // service_role 전용 EXECUTE 권한
  for (const sig of [
    'submit_exam_result_tx(uuid, uuid, uuid, text, text, int, int, int, boolean, int, numeric, jsonb, jsonb, jsonb, text)',
    'process_billing_webhook_tx(text, text, text, uuid, text, text, int, timestamptz, text)',
    'promote_user_to_tutor(uuid, text)'
  ]) {
    assert.ok(mig011.includes(`revoke all on function public.${sig} from public, anon, authenticated;`));
    assert.ok(mig011.includes(`grant execute on function public.${sig} to service_role;`));
  }
  // 트리거 재생성
  assert.ok(mig011.includes('drop trigger if exists trg_prevent_profile_role_change on public.profiles;'));
  assert.ok(mig011.includes('create trigger trg_prevent_profile_role_change'));
});

for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
  const postSrc = sliceBetween(html, '    const RESULT_SERVER_RETRY_LIMIT = 2;', '    async function autoPushAssignment(assignObj) {');
  const autoSrc = sliceBetween(html, '    async function autoPushResult(record) {', '    async function flushSyncQueue(silent = false) {');
  const flushSrc = sliceBetween(html, '    async function flushSyncQueue(silent = false) {', '    async function pullAutoSync(silent = true) {');

  test(`v11.7.1: ${name} postResultToCloud가 HTTP 오류를 serverError/status로 구분한다`, () => {
    assert.ok(postSrc.includes('serverError: true, status: efRes.status'), 'serverError 구조 반환');
    assert.ok(postSrc.includes('efRes.status === 409'), '409 중복 제출 처리');
    assert.ok(postSrc.includes('duplicate: true, alreadySubmitted: true'), '409 중복 성공 반환');
    assert.ok(postSrc.includes("errBody && errBody.error"), '서버 응답 error 읽기');
    assert.ok(!postSrc.includes('SUBMIT_EDGE_HTTP_'), 'SUBMIT_EDGE_HTTP_* 예외로 뭉개지 않음');
  });

  test(`v11.7.1: ${name} autoPushResult가 5xx만 제한 재시도하고 서버 오류를 정확히 안내한다`, () => {
    assert.ok(autoSrc.includes('const transient = out.status >= 500 && out.status < 600;'));
    assert.ok(autoSrc.includes('attempt < RESULT_SERVER_RETRY_LIMIT'));
    assert.ok(autoSrc.includes('서버 오류(HTTP ${out.status})로 결과를 서버에 저장하지 못했습니다.'));
    // serverError에서는 대기열(enqueueSyncItem)로 보내지 않는다: catch 블록에만 존재해야 한다
    const catchPart = autoSrc.slice(autoSrc.indexOf('} catch (err) {'));
    const authAt = autoSrc.indexOf("record.deliveryState = 'auth_error';");
    const afterAuth = autoSrc.slice(autoSrc.indexOf('return out;', authAt), autoSrc.indexOf('} catch (err) {'));
    // v11.8.3: 로그인 만료(auth_error)는 재로그인 후 자동 전송하도록 대기열에 넣는다.
    assert.ok(autoSrc.slice(authAt, autoSrc.indexOf('return out;', authAt)).includes('enqueueSyncItem'), '로그인 만료 결과는 대기열 보관');
    assert.ok(afterAuth.includes("enqueueSyncItem") === false, 'serverError 경로에서 대기열 등록 없음');
    assert.ok(catchPart.includes("enqueueSyncItem({ kind: 'result'"), '네트워크 오류(catch)만 대기열 등록');
    assert.ok(autoSrc.includes("record.deliveryState = out.duplicate ? 'duplicate' : 'synced';"));
  });

  test(`v11.7.1: ${name} flushSyncQueue가 서버 오류를 무한 재시도하지 않는다`, () => {
    assert.ok(flushSrc.includes('if (!out.ok && out.serverError) {'));
    assert.ok(flushSrc.includes('const transient = out.status >= 500 && out.status < 600;'));
    assert.ok(flushSrc.includes('item.attempts < 3'));
    assert.ok(flushSrc.includes('서버 오류(HTTP ${out.status})로 대기 중이던 항목을 저장하지 못했습니다.'));
  });
}

test('v11.7.1: student submitExam은 전송 전 "보냈어요"라고 단정하지 않는다', () => {
  const submitSrc = sliceBetween(studentHtml, '    function submitExam() {', '    // =========================================================================\n    // 5. RENDER HEADER & SUB-NAV');
  assert.ok(submitSrc.includes('채점 완료 (${score}점)! 서버로 결과를 전송합니다.'), '전송 중 안내');
  assert.ok(!submitSrc.includes('if (!ex.isSelfPractice) autoPushResult(record);'), '전송 결과를 기다리지 않는 기존 호출 제거');
  assert.ok(submitSrc.includes('autoPushResult(record).then(() => {'), '전송 결과 후 화면 갱신');
  assert.ok(submitSrc.includes("record.deliveryState = 'sending';"));
  assert.ok(submitSrc.includes("record.deliveryState = 'server_error';") === false);
});

test('v11.7.1: student 결과 화면이 실제 서버 저장 상태를 안내한다', () => {
  assert.ok(studentHtml.includes("deliveryState === 'server_error'"));
  assert.ok(studentHtml.includes("서버 오류(HTTP ${(r.deliveryError && r.deliveryError.status) || '?'})로 결과가 서버에 저장되지 않았어요."));
  assert.ok(studentHtml.includes('결과가 선생님께 전송됐어요.'));
  assert.ok(studentHtml.includes('결과를 선생님께 전송하고 있어요...'));
});

test('v11.7.1: 버전·서비스워커·문서가 일관되게 갱신됐다', () => {
  assert.equal(pkg.version, '11.8.3');
  assert.ok(pkg.scripts['test:unit'].includes('tests/unit/v1171_submit_error_handling.test.mjs'));
  assert.ok(read('tutor/sw.js').includes("const CACHE_NAME = 'vocabridge-tutor-v11-8-3-2';"));
  assert.ok(read('student/sw.js').includes("const CACHE_NAME = 'vocabridge-student-v11-8-3-2';"));
  assert.ok(rootHtml.includes('<footer>VocaBridge v11.8.3</footer>'));
  assert.ok(readme.startsWith('# VocaBridge v11.8.3'));
  assert.ok(readme.includes('011_v117_fix_service_role_guc_check.sql'));
  assert.ok(readme.includes('v1182_account_isolation.test.mjs'));
  assert.ok(gemini.includes('v11.8.3'));
  assert.ok(gemini.includes('011_v117_fix_service_role_guc_check.sql'));
});

// ---------------------------------------------------------------------------
// 실행 동작 테스트: HTML에서 실제 함수 소스를 추출해 fetch 응답별 반환값을 검증한다.
// ---------------------------------------------------------------------------
function loadResultHandlers(html) {
  const postSrc = sliceBetween(html, '    const RESULT_SERVER_RETRY_LIMIT = 2;', '    async function autoPushAssignment(assignObj) {');
  const autoSrc = sliceBetween(html, '    async function autoPushResult(record) {', '    async function flushSyncQueue(silent = false) {');
  return new Function(
    'ensureValidSession', 'state', 'getAuthHeaders', 'setSyncState', 'showToast', 'fetch',
    'readSharedBus', 'writeSharedBus', 'isCloudAuthenticated', 'enqueueSyncItem', 'nowLabel',
    'retryBackoffMs', 'setTimeout',
    `${postSrc}\n${autoSrc}\nreturn { postResultToCloud, autoPushResult };`
  );
}

function makeHarness(responses) {
  const calls = { fetch: 0, toasts: [], states: [], enqueued: [] };
  const queue = responses.slice();
  const state = { cloudSync: { url: 'https://example.supabase.co', anonKey: 'anon', accessToken: 'tok', userId: 'uid' }, assignments: [{ id: 'a1', cloudId: 'cid1' }], results: [] };
  const fetchStub = async () => {
    calls.fetch += 1;
    const r = queue.length > 1 ? queue.shift() : queue[0];
    return {
      status: r.status,
      ok: r.status < 400,
      json: async () => {
        if (r.jsonError) throw new Error('invalid json');
        return r.body;
      }
    };
  };
  const { postResultToCloud, autoPushResult } = loadResultHandlers(studentHtml)(
    async () => true,
    state,
    () => ({ Authorization: 'Bearer tok' }),
    (s) => calls.states.push(s),
    (m, t) => calls.toasts.push({ message: m, type: t }),
    fetchStub,
    () => ({ results: [], assignments: [] }),
    () => {},
    () => true,
    (item) => calls.enqueued.push(item),
    () => '2026-12-21 16:00:00',
    3000,
    (fn) => { fn(); return 0; }
  );
  return { calls, state, postResultToCloud, autoPushResult };
}

const record = (id = 'res-1') => ({ id, assignmentId: 'a1', cloudAssignmentId: 'cid1', studentName: '홍길동', details: [{ itemId: 'i1', wordId: 'w1', userAns: 'a', latencySec: 1 }], report: null });

test('v11.7.1 실행: postResultToCloud — 409는 중복 성공, 422/500은 serverError로 반환한다', async () => {
  {
    const h = makeHarness([{ status: 409, body: { error: 'Assignment is no longer open for submission' } }]);
    const out = await h.postResultToCloud(record());
    assert.deepEqual(out, { ok: true, duplicate: true, alreadySubmitted: true, status: 409 });
  }
  {
    const h = makeHarness([{ status: 422, body: { error: 'Assignment snapshot is missing or invalid' } }]);
    const out = await h.postResultToCloud(record());
    assert.deepEqual(out, { ok: false, serverError: true, status: 422, message: 'Assignment snapshot is missing or invalid' });
  }
  {
    const h = makeHarness([{ status: 500, body: { error: 'Unable to record exam submission' } }]);
    const out = await h.postResultToCloud(record());
    assert.deepEqual(out, { ok: false, serverError: true, status: 500, message: 'Unable to record exam submission' });
  }
  {
    const h = makeHarness([{ status: 502, jsonError: true }]);
    const out = await h.postResultToCloud(record());
    assert.deepEqual(out, { ok: false, serverError: true, status: 502, message: '' });
  }
  {
    const h = makeHarness([{ status: 401, body: { error: 'Invalid or expired session' } }]);
    const out = await h.postResultToCloud(record());
    assert.equal(out.ok, false);
    assert.equal(out.authError, true);
    assert.equal(out.status, 401);
  }
  {
    const h = makeHarness([{ status: 200, body: { ok: true, duplicate: false } }]);
    const out = await h.postResultToCloud(record());
    assert.deepEqual(out, { ok: true, serverVerified: true, duplicate: false });
  }
});

test('v11.7.1 실행: autoPushResult — 500은 1+2회만 시도하고 대기열에 넣지 않는다', async () => {
  const h = makeHarness([{ status: 500, body: { error: 'Unable to record exam submission' } }]);
  const rec = record('res-500');
  const out = await h.autoPushResult(rec);
  assert.equal(h.calls.fetch, 3, '초기 1회 + 제한 재시도 2회');
  assert.equal(out.ok, false);
  assert.equal(out.serverError, true);
  assert.equal(out.status, 500);
  assert.equal(rec.deliveryState, 'server_error');
  assert.equal(rec.deliveryError.status, 500);
  assert.equal(h.calls.enqueued.length, 0, '서버 오류를 무한 네트워크 대기열로 보내지 않음');
  assert.ok(h.calls.toasts.some(t => t.message.includes('서버 오류(HTTP 500)') && t.type === 'error'));
  assert.ok(h.calls.states.some(s => s.includes('재시도 1/2')));
  assert.ok(h.calls.states.some(s => s.includes('서버 저장 실패 (HTTP 500)')));
});

test('v11.7.1 실행: autoPushResult — 422는 재시도 없이 즉시 서버 오류로 안내한다', async () => {
  const h = makeHarness([{ status: 422, body: { error: 'Assignment snapshot is missing or invalid' } }]);
  const rec = record('res-422');
  const out = await h.autoPushResult(rec);
  assert.equal(h.calls.fetch, 1, '4xx는 재시도하지 않음');
  assert.equal(out.serverError, true);
  assert.equal(out.status, 422);
  assert.equal(h.calls.enqueued.length, 0);
  assert.equal(rec.deliveryState, 'server_error');
  assert.ok(h.calls.toasts.some(t => t.message.includes('서버 오류(HTTP 422)') && t.message.includes('Assignment snapshot is missing or invalid')));
});

test('v11.7.1 실행: autoPushResult — 409는 중복 성공으로 동기화 완료 처리한다', async () => {
  const h = makeHarness([{ status: 409, body: { error: 'Assignment is no longer open for submission' } }]);
  const rec = record('res-409');
  const out = await h.autoPushResult(rec);
  assert.equal(h.calls.fetch, 1);
  assert.equal(out.ok, true);
  assert.equal(out.duplicate, true);
  assert.equal(rec.deliveryState, 'duplicate');
  assert.ok(h.calls.toasts.some(t => t.message.includes('이미 서버에 제출된 시험 결과예요') && t.type === 'success'));
  assert.equal(h.calls.enqueued.length, 0);
});

test('v11.7.1 실행: autoPushResult — 네트워크 예외만 대기열에 넣는다', async () => {
  const calls = { enqueued: [], toasts: [], states: [] };
  const state = { cloudSync: { url: 'https://example.supabase.co', anonKey: 'anon', accessToken: 'tok', userId: 'uid' }, assignments: [{ id: 'a1', cloudId: 'cid1' }], results: [] };
  const { autoPushResult } = loadResultHandlers(studentHtml)(
    async () => true,
    state,
    () => ({ Authorization: 'Bearer tok' }),
    (s) => calls.states.push(s),
    (m, t) => calls.toasts.push({ message: m, type: t }),
    async () => { throw new TypeError('Failed to fetch'); },
    () => ({ results: [], assignments: [] }),
    () => {},
    () => true,
    (item) => calls.enqueued.push(item),
    () => '2026-12-21 16:00:00',
    3000,
    (fn) => { fn(); return 0; }
  );
  const rec = record('res-net');
  const out = await autoPushResult(rec);
  assert.equal(out.networkError, true);
  assert.equal(calls.enqueued.length, 1);
  assert.equal(calls.enqueued[0].kind, 'result');
  assert.equal(rec.deliveryState, 'queued');
  assert.ok(calls.toasts.some(t => t.message.includes('네트워크 오류로 결과 제출이 보류되었습니다')));
});
