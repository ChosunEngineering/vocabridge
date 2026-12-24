// VocaBridge v11.8.3 — 실기능 점검에서 찾은 결함 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { vbIsSpellable } from '../../shared/vocab-forms.mjs';
import { planDayKey, vbLocalStamp } from '../../shared/study-plan.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const APPS = { student: read('student/index.html'), tutor: read('tutor/index.html') };
const slice = (src, a, b) => {
  const i = src.indexOf(a);
  assert.ok(i >= 0, `marker not found: ${a}`);
  const j = src.indexOf(b, i + a.length);
  assert.ok(j > i, `end marker not found: ${b}`);
  return src.slice(i, j);
};

test('서버 시각(UTC)은 기기 시간대로 표시한다', () => {
  const iso = '2026-12-23T16:30:00+00:00';
  const d = new Date(iso);
  const expected = `${planDayKey(d.getTime())} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  assert.equal(vbLocalStamp(iso), expected);
  assert.equal(vbLocalStamp(''), '');
  assert.equal(vbLocalStamp('2026-12-24 01:30'), '2026-12-24 01:30');
});

test('입력할 수 없는 표제어는 스펠링 문제로 내지 않는다', () => {
  for (const ok of ['employee', 'in advance', 'state-of-the-art', "one's own", 'as soon as possible']) assert.equal(vbIsSpellable(ok), true, ok);
  for (const ng of ['', '채용', 'A : B', 'remind + 사람', 'and/or', 'provide A with B', 'retain customers retain information']) assert.equal(vbIsSpellable(ng), false, ng);
});

for (const [name, html] of Object.entries(APPS)) {
  test(`${name}: D-day·기본 마감일·서버 시각에 UTC 날짜를 쓰지 않는다`, () => {
    assert.ok(!/new Date\([^)]*\)\.toISOString\(\)\.slice\(0, 10\)/.test(html));
    assert.ok(!html.includes(".slice(0, 16).replace('T', ' ')\n"));
    assert.ok(html.includes('vbLocalStamp(row.created_at)'));
  });

  test(`${name}: CSV 는 따옴표 안 쉼표·CP949 를 지킨다`, () => {
    const ctx = vm.createContext({ TextDecoder });
    vm.runInContext(slice(html, '    function vbDecodeTextFile(', '    function bindDynamicEvents()'), ctx);
    const rows = JSON.parse(vm.runInContext('JSON.stringify(vbParseCsv(\'word,meaning\\r\\nnarwhal,"일각고래, 바다 ""뿔"""\\n\\n\'))', ctx));
    assert.deepEqual(rows, [['word', 'meaning'], ['narwhal', '일각고래, 바다 "뿔"']]);
    ctx.cp949 = new Uint8Array([0xb0, 0xa1]);
    assert.equal(vm.runInContext('vbDecodeTextFile(cp949)', ctx), '가');
    ctx.utf8 = new Uint8Array([0xef, 0xbb, 0xbf, 0xea, 0xb0, 0x80]);
    assert.equal(vm.runInContext('vbDecodeTextFile(utf8)', ctx), '가');
  });

  test(`${name}: 무작위 선택은 같은 철자를 두 번 고르지 않는다`, () => {
    const words = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, word: i % 2 ? `Word${i >> 1}` : `word${i >> 1}` }));
    const ctx = vm.createContext({ state: {}, getFilteredWords: () => words, saveState() {}, render() {}, showToast() {}, count: 30 });
    const src = slice(html, '      function pickRandomWords(count) {', '        state.selectedWordIds = picked;') + 'return picked; }; pickRandomWords(30)';
    const picked = vm.runInContext(src, ctx);
    const keys = picked.map((id) => words.find((w) => w.id === id).word.toLowerCase());
    assert.equal(keys.length, 30);
    assert.equal(new Set(keys).size, 30);
  });

  test(`${name}: 전송 큐는 로그인 만료 때 남은 항목과 새 항목을 잃지 않는다`, async () => {
    let q = ['a', 'b', 'c'].map((k) => ({ kind: 'result', idempotencyKey: k, payload: { id: k } }));
    let calls = 0;
    const ctx = vm.createContext({
      retryBackoffMs: 0, state: { results: [], assignments: [], cloudSync: {} },
      isCloudAuthenticated: () => true, navigator: { onLine: true }, console,
      readSyncQueue: () => q.slice(), writeSyncQueue: (x) => { q = x; },
      postResultToCloud: async () => {
        calls += 1;
        if (calls === 1) { q = [...q, { kind: 'result', idempotencyKey: 'new', payload: { id: 'new' } }]; return { ok: true }; }
        return { ok: false, authError: true };
      },
      setSyncState() {}, showToast() {}, saveState() {}, render() {}, nowLabel: () => '2026-12-24 10:00', vbHandleAuthExpired() {}, scheduleSyncRetry() {}
    });
    const start = html.indexOf('async function flushSyncQueue');
    const src = html.slice(start, html.indexOf('\n    }\n', start) + 6);
    await vm.runInContext(`${src}; flushSyncQueue(true)`, ctx);
    assert.deepEqual(Array.from(q, (x) => x.idempotencyKey), ['b', 'c', 'new']);
  });

  test(`${name}: 제출 403 은 로그아웃시키지 않고, 로그인 만료 결과는 대기열에 보관한다`, () => {
    assert.ok(!html.includes('efRes.status === 401 || efRes.status === 403'));
    const auto = slice(html, "record.deliveryState = 'auth_error';", 'return out;');
    assert.ok(auto.includes("enqueueSyncItem({ kind: 'result'"));
  });

  test(`${name}: 로그아웃은 지워지는 내용을 알리고 확인을 받는다`, () => {
    const h = slice(html, "document.getElementById('btn-auth-logout').addEventListener('click'", "document.getElementById('btn-flush-sync-queue')");
    assert.ok(h.indexOf('openConfirmModal(') < h.indexOf('vbResetAccountScopedData()'));
    assert.ok(h.includes('되돌릴 수 없어요'));
  });

  test(`${name}: 앱을 열면 보관된 제출 결과를 바로 전송한다`, () => {
    assert.ok(slice(html, '    vbAccountGuardOnBoot();\n', '// Safe PWA Service Worker').includes('flushSyncQueue(true)'));
  });

  test(`${name}: 백업 파일에 로그인 토큰을 넣지 않는다`, () => {
    assert.ok(slice(html, 'function vbExportBackupJson', 'new Blob').includes('delete data.cloudSync'));
  });
}

test('tutor: 서버 배정 상태·이름·시험 문항 상한', () => {
  const t = APPS.tutor;
  assert.ok(t.includes("row.status === 'assigned' || row.status === 'in_progress' ? 'pending'"));
  assert.ok(t.includes('const VB_EXAM_MAX_ITEMS = 200;'));
  const ctx = vm.createContext({ state: { students: [{ cloudId: 's1', name: '새이름' }] } });
  const src = slice(t, '    function vbRowStudentName(row) {', '    // 로그인 직후');
  assert.equal(vm.runInContext(`${src}; vbRowStudentName({ student_id: 's1', student_name: '옛이름' })`, ctx), '새이름');
  assert.equal(vm.runInContext("vbRowStudentName({ student_id: 'x', student_name: '옛이름' })", ctx), '옛이름');
});

test('student: 다시 푼 시험은 처음 결과가 유지된다고 알린다', () => {
  assert.ok(APPS.student.includes('선생님께는 처음 제출한 결과가 보여요'));
});

test('v11.8.3 문서·테스트 목록이 갱신됐다', () => {
  assert.ok(JSON.parse(read('package.json')).scripts['test:unit'].includes('v1183_real_function_qa.test.mjs'));
  assert.ok(read('README.md').includes('v1183_real_function_qa.test.mjs'));
  assert.ok(read('GEMINI.md').includes('v1183_real_function_qa.test.mjs'));
});
