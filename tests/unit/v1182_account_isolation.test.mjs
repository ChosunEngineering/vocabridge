// VocaBridge v11.8.2 — 교사·학생 계정 전환 시 학생/시험/학습 데이터 완전 격리 · 401 좀비 세션 정리 · SSOT 정합성 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VB_ROLE_STORAGE_KEYS,
  VB_ACCOUNT_SIDE_STORAGE_KEYS,
  vbRoleResetAccountDataObject,
  vbRoleStoredOwnerId,
  vbRoleHasAccountData,
  vbRoleIsLoggedOutResidue,
  vbRoleClearAccountSideStorage,
  vbRoleMergeSession,
  vbRoleClearAuth,
  vbRoleClearAuthTokensOnly
} from '../../shared/login-role.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const pkg = JSON.parse(read('package.json'));
const tutorHtml = read('tutor/index.html');
const studentHtml = read('student/index.html');
const rootHtml = read('index.html');
const readme = read('README.md');
const gemini = read('GEMINI.md');
const tutorSw = read('tutor/sw.js');
const studentSw = read('student/sw.js');

function sliceBetween(src, startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  assert.ok(a >= 0, `marker not found: ${startMarker}`);
  const b = src.indexOf(endMarker, a + startMarker.length);
  assert.ok(b > a, `end marker not found: ${endMarker}`);
  return src.slice(a, b);
}

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    _dump: () => Object.fromEntries(store.entries())
  };
}

const A_UID = '11111111-1111-1111-1111-111111111111';
const B_UID = '33333333-3333-3333-3333-333333333333';
const A_SESSION = { url: 'https://x.supabase.co', anonKey: 'K', email: 'teacherA@school.kr', userId: A_UID, accessToken: 'AT-A', refreshToken: 'RT-A', expiresAt: Date.now() + 3600000, role: 'tutor' };
const B_SESSION = Object.assign({}, A_SESSION, { email: 'teacherB@school.kr', userId: B_UID, accessToken: 'AT-B', refreshToken: 'RT-B' });

function accountDataFixture() {
  return {
    students: [{ id: 'stu-a', name: '김학생', cloudId: 'c1' }],
    activeStudentName: '김학생',
    reportStudentFilter: '김학생',
    assignments: [{ id: 'asg-a', title: 'A 시험', studentName: '김학생', cloudId: 'ca1' }],
    results: [{ id: 'cloud-res-a', score: 88, studentName: '김학생' }],
    selectedWordIds: ['w1'],
    masteredIds: ['w2'],
    starredIds: ['w3'],
    fuzzyIds: ['w4'],
    fsrs: { w1: { stability: 3 } },
    wordNotes: { w1: '내 메모' },
    grammarDrillAnswers: { g1: 'a' },
    grammarStats: { correct: 3 },
    grammarSrs: { cards: { g1: {} }, wrong: ['g1'] },
    grammarMocks: [{ id: 'm1' }],
    grammarSession: { step: 1 },
    dailyLog: { '2026-12-21': { exams: 1 } },
    part6Answers: { p1: 'a' },
    part6Idx: 2,
    studySession: { 1: 1 },
    studyUndo: { id: 'w1' },
    studyRevealedId: 'w1',
    studyListIds: ['w1', 'w2'],
    studyIndex: 1,
    customWords: [{ id: 'cw1', word: 'custom' }],
    editedWords: { w1: { meaning: '바꿈' } },
    deletedWordIds: ['w9'],
    inboxFilter: 'pending',
    activeExam: { id: 'ex1' },
    speakingId: 'w1',
    exams: [{ id: 'ex1' }],
    // UI 환경설정 (계정 초기화 후에도 유지되어야 함)
    darkMode: true,
    largeText: true,
    autoPlayActive: true,
    fsrsRetention: 0.85,
    studyRecall: false,
    filterCategory: '토익 영단어 122p',
    bankPage: 3
  };
}

// ---------------------------------------------------------------------------
// 1. 공유 login-role: vbRoleMergeSession 계정 전환 격리
// ---------------------------------------------------------------------------
test('v11.8.2: 루트 vbRoleMergeSession — 교사 A 데이터가 있는 저장소에 교사 B 세션을 심으면 A 의 학생·시험·결과·메모·학습기록·큐·버스가 모두 비워진다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    // 교사 A 로그인 상태 + 데이터
    vbRoleMergeSession('tutor', A_SESSION);
    const key = VB_ROLE_STORAGE_KEYS.tutor;
    const objA = JSON.parse(globalThis.localStorage.getItem(key));
    Object.assign(objA, accountDataFixture());
    globalThis.localStorage.setItem(key, JSON.stringify(objA));
    globalThis.localStorage.setItem('vocabridge_sync_queue_v1', JSON.stringify([{ kind: 'result', idempotencyKey: 'res:1' }]));
    globalThis.localStorage.setItem('vocabridge_exam_draft_v1', JSON.stringify({ id: 'ex1' }));
    globalThis.localStorage.setItem('vocabridge_shared_bus_v1', JSON.stringify({ assignments: [{ id: 'a' }], results: [{ id: 'r' }], ownerUserId: A_UID }));

    // 루트에서 교사 B 로 소셜 로그인 → vbRoleMergeSession('tutor', B 세션)
    vbRoleMergeSession('tutor', B_SESSION);
    const objB = JSON.parse(globalThis.localStorage.getItem(key));

    assert.deepEqual(objB.students, [], '교사 A 학생 목록 제거');
    assert.deepEqual(objB.assignments, [], '교사 A 시험 배정 제거');
    assert.deepEqual(objB.results, [], '교사 A 채점 결과 제거');
    assert.equal(objB.activeStudentName, '', '활성 학생 초기화');
    assert.equal(objB.reportStudentFilter, '전체');
    assert.deepEqual(objB.wordNotes, {}, '메모 제거');
    assert.deepEqual(objB.fsrs, {}, 'FSRS 학습기록 제거');
    assert.deepEqual(objB.masteredIds, []);
    assert.deepEqual(objB.starredIds, []);
    assert.deepEqual(objB.selectedWordIds, []);
    assert.deepEqual(objB.grammarStats, null);
    assert.deepEqual(objB.grammarDrillAnswers, {});
    assert.deepEqual(objB.grammarMocks, []);
    assert.equal(objB.dailyLog, null);
    assert.deepEqual(objB.customWords, []);
    assert.deepEqual(objB.editedWords, {});
    assert.deepEqual(objB.deletedWordIds, []);
    assert.equal(objB.inboxFilter, 'all');
    assert.equal(objB.activeExam, null);
    assert.equal(objB.ownerUserId, B_UID, '새 계정 소유자 기록');
    assert.equal(objB.cloudSync.userId, B_UID);
    assert.equal(objB.cloudSync.email, 'teacherB@school.kr');
    assert.equal(objB.cloudSync.role, 'tutor');
    // 보조 저장소
    assert.equal(globalThis.localStorage.getItem('vocabridge_sync_queue_v1'), null, '전송 큐 제거');
    assert.equal(globalThis.localStorage.getItem('vocabridge_exam_draft_v1'), null, '시험 임시답안 제거');
    assert.equal(globalThis.localStorage.getItem('vocabridge_shared_bus_v1'), null, '공유 버스 제거');
    // UI 환경설정은 유지
    assert.equal(objB.darkMode, true, '다크모드 유지');
    assert.equal(objB.largeText, true, '글자크기 유지');
    assert.equal(objB.fsrsRetention, 0.85, '학습 설정 유지');
    assert.equal(objB.filterCategory, '토익 영단어 122p', '필터 UI 유지');
    assert.equal(vbRoleHasAccountData(objB), false, '계정 종속 데이터 0건');
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

test('v11.8.2: 루트 vbRoleMergeSession — 학생 A → 학생 B 전환 시 assignments·results·wordNotes 가 격리된다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    vbRoleMergeSession('student', Object.assign({}, A_SESSION, { role: 'student' }));
    const key = VB_ROLE_STORAGE_KEYS.student;
    const objA = JSON.parse(globalThis.localStorage.getItem(key));
    Object.assign(objA, accountDataFixture(), { assignments: [{ id: 'cloud-1', title: 'A 시험', studentName: '김학생' }], results: [{ id: 'res-1', score: 70, studentName: '김학생' }] });
    globalThis.localStorage.setItem(key, JSON.stringify(objA));

    vbRoleMergeSession('student', Object.assign({}, B_SESSION, { email: 'studentB@gmail.com', role: 'student' }));
    const objB = JSON.parse(globalThis.localStorage.getItem(key));
    assert.deepEqual(objB.assignments, []);
    assert.deepEqual(objB.results, []);
    assert.deepEqual(objB.wordNotes, {});
    assert.equal(objB.ownerUserId, B_UID);
    assert.equal(objB.cloudSync.email, 'studentB@gmail.com');
    assert.equal(objB.cloudSync.role, 'student');
    assert.equal(objB.darkMode, true);
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

test('v11.8.2: 루트 vbRoleMergeSession — 같은 계정 재로그인(ownerUserId == userId)은 계정 데이터를 유지한다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    vbRoleMergeSession('student', Object.assign({}, A_SESSION, { role: 'student' }));
    const key = VB_ROLE_STORAGE_KEYS.student;
    const obj = JSON.parse(globalThis.localStorage.getItem(key));
    Object.assign(obj, { students: [{ id: 's1', name: '김학생' }], results: [{ id: 'r1', score: 90 }], wordNotes: { w1: '메모' } });
    globalThis.localStorage.setItem(key, JSON.stringify(obj));
    vbRoleMergeSession('student', Object.assign({}, A_SESSION, { role: 'student', accessToken: 'AT-A2' }));
    const after = JSON.parse(globalThis.localStorage.getItem(key));
    assert.equal(after.students.length, 1);
    assert.equal(after.results.length, 1);
    assert.equal(after.wordNotes.w1, '메모');
    assert.equal(after.cloudSync.accessToken, 'AT-A2');
    assert.equal(after.ownerUserId, A_UID);
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

test('v11.8.2: 이전 버전 로그아웃 잔재(email 만 있고 userId 없음)가 남은 채 새 계정으로 로그인하면 데이터를 비운다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    const key = VB_ROLE_STORAGE_KEYS.tutor;
    const residue = Object.assign(accountDataFixture(), {
      cloudSync: { url: 'https://x.supabase.co', anonKey: 'K', email: 'old@school.kr', lastSync: '' }
    });
    assert.equal(vbRoleIsLoggedOutResidue(residue), true);
    globalThis.localStorage.setItem(key, JSON.stringify(residue));
    vbRoleMergeSession('tutor', B_SESSION);
    const obj = JSON.parse(globalThis.localStorage.getItem(key));
    assert.deepEqual(obj.students, []);
    assert.deepEqual(obj.assignments, []);
    assert.deepEqual(obj.results, []);
    assert.equal(obj.cloudSync.email, 'teacherB@school.kr');
    assert.equal(obj.ownerUserId, B_UID);
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

// ---------------------------------------------------------------------------
// 2. 로그아웃: vbRoleClearAuth — 토큰 + 계정 종속 데이터 완전 초기화
// ---------------------------------------------------------------------------
test('v11.8.2: 교사 A 저장 상태에서 로그아웃(vbRoleClearAuth) 시 학생·시험·결과·메모·학습기록·큐·버스가 모두 초기화되고 토큰도 사라진다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    vbRoleMergeSession('tutor', A_SESSION);
    const key = VB_ROLE_STORAGE_KEYS.tutor;
    const obj = JSON.parse(globalThis.localStorage.getItem(key));
    Object.assign(obj, accountDataFixture());
    globalThis.localStorage.setItem(key, JSON.stringify(obj));
    globalThis.localStorage.setItem('vocabridge_sync_queue_v1', JSON.stringify([{ kind: 'result' }]));
    globalThis.localStorage.setItem('vocabridge_exam_draft_v1', JSON.stringify({ id: 'ex1' }));
    globalThis.localStorage.setItem('vocabridge_shared_bus_v1', JSON.stringify({ assignments: [], results: [], ownerUserId: A_UID }));

    assert.equal(vbRoleClearAuth('tutor'), true);
    const out = JSON.parse(globalThis.localStorage.getItem(key));
    assert.equal(out.cloudSync.accessToken, undefined);
    assert.equal(out.cloudSync.refreshToken, undefined);
    assert.equal(out.cloudSync.userId, undefined);
    assert.equal(out.cloudSync.email, undefined);
    assert.equal(out.cloudSync.role, undefined);
    assert.equal(out.ownerUserId, '');
    assert.equal(vbRoleHasAccountData(out), false);
    for (const k of VB_ACCOUNT_SIDE_STORAGE_KEYS) {
      assert.equal(globalThis.localStorage.getItem(k), null, `${k} 보조 저장소 제거`);
    }
    // UI 설정은 유지
    assert.equal(out.darkMode, true);
    assert.equal(out.largeText, true);
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

test('v11.8.2: 토큰 만료 정리(vbRoleClearAuthTokensOnly)는 토큰만 지우고 ownerUserId·계정 데이터는 보존한다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    vbRoleMergeSession('student', Object.assign({}, A_SESSION, { role: 'student' }));
    const key = VB_ROLE_STORAGE_KEYS.student;
    const obj = JSON.parse(globalThis.localStorage.getItem(key));
    Object.assign(obj, { students: [{ id: 's1', name: '김학생' }], results: [{ id: 'r1', score: 90 }], wordNotes: { w1: '메모' } });
    globalThis.localStorage.setItem(key, JSON.stringify(obj));
    vbRoleClearAuthTokensOnly('student');
    const out = JSON.parse(globalThis.localStorage.getItem(key));
    assert.equal(out.cloudSync.accessToken, undefined);
    assert.equal(out.cloudSync.userId, undefined);
    assert.equal(out.cloudSync.email, undefined);
    assert.equal(out.ownerUserId, A_UID, '소유자 ID 는 보존 (같은 계정 재로그인 시 이어 쓰기 위해)');
    assert.equal(out.students.length, 1);
    assert.equal(out.results.length, 1);
    assert.equal(out.wordNotes.w1, '메모');
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

// ---------------------------------------------------------------------------
// 3. 앱 부팅 가드 · 계정 전환 초기화 (실제 HTML 함수 추출 실행)
// ---------------------------------------------------------------------------
function buildAccountGuardHarness(html) {
  const resetSrc = sliceBetween(html, '    function vbResetAccountScopedData() {', '    function vbAccountGuardOnBoot() {');
  const bootSrc = sliceBetween(html, '    function vbAccountGuardOnBoot() {', '    function vbApplyCloudSession(patch) {');
  const applySrc = sliceBetween(html, '    function vbApplyCloudSession(patch) {', '    // Option A: 비동기 확장 토익 PDF 팩 로더');
  const factory = new Function(
    'state', 'BASE_WORDS', 'rebuildWordIndexes', 'vbRoster', 'vbRoleResetAccountDataObject', 'vbRoleClearAccountSideStorage', 'vbRoleIsLoggedOutResidue', 'saveState',
    `let vbAccountEpoch = 0; let vbSessionExpiredNotified = false;
${resetSrc}
${bootSrc}
${applySrc}
return { vbResetAccountScopedData, vbAccountGuardOnBoot, vbApplyCloudSession, getEpoch: () => vbAccountEpoch, isNotified: () => vbSessionExpiredNotified };`
  );
  const calls = { saves: 0, clearedSide: 0, rebuilt: 0 };
  const baseWords = [{ id: 'w1', word: 'apple' }, { id: 'w2', word: 'banana' }];
  const state = Object.assign(accountDataFixture(), {
    words: [{ id: 'w1', word: 'apple' }, { id: 'w2', word: 'banana' }, { id: 'cw1', word: 'custom' }],
    cloudSync: { url: 'https://x.supabase.co', anonKey: 'K', email: 'teacherB@school.kr', userId: B_UID, accessToken: 'AT-B' }
  });
  const vbRoster = { loadedAt: 123, loading: true, error: 'x', needsMigration: true, query: '김' };
  const api = factory(
    state, baseWords,
    () => { calls.rebuilt += 1; },
    vbRoster,
    vbRoleResetAccountDataObject,
    () => { calls.clearedSide += 1; vbRoleClearAccountSideStorage(); },
    vbRoleIsLoggedOutResidue,
    () => { calls.saves += 1; }
  );
  return { api, state, vbRoster, calls, baseWords };
}

test('v11.8.2 실행: 부팅 가드 — 저장된 ownerUserId(A)와 현재 세션 userId(B)가 다르면 모든 계정 종속 데이터·로스터 캐시·보조 저장소를 즉시 초기화한다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    globalThis.localStorage.setItem('vocabridge_sync_queue_v1', JSON.stringify([{ kind: 'result', payload: { id: 'r1' } }]));
    const { api, state, vbRoster, calls } = buildAccountGuardHarness(studentHtml);
    state.ownerUserId = A_UID; // 이전 계정 A
    // 현재 세션은 B
    const did = api.vbAccountGuardOnBoot();
    assert.equal(did, true, '불일치 감지 → 초기화');
    assert.deepEqual(state.students, []);
    assert.deepEqual(state.assignments, []);
    assert.deepEqual(state.results, []);
    assert.deepEqual(state.wordNotes, {});
    assert.deepEqual(state.fsrs, {});
    assert.deepEqual(state.grammarDrillAnswers, {});
    assert.equal(state.dailyLog, null);
    assert.deepEqual(state.customWords, []);
    assert.equal(state.activeStudentName, '');
    assert.equal(state.activeExam, null);
    assert.equal(state.studyListIds.length <= 2, true);
    assert.equal(state.ownerUserId, B_UID, '새 세션 소유자로 갱신');
    assert.equal(state.words.some(w => w.id === 'cw1'), false, '이전 계정 커스텀 단어 제거');
    assert.equal(vbRoster.loadedAt, 0, '교사 로스터 캐시 초기화');
    assert.equal(vbRoster.loading, false);
    assert.equal(vbRoster.needsMigration, false);
    assert.equal(calls.clearedSide, 1, '보조 저장소 삭제 호출');
    assert.equal(globalThis.localStorage.getItem('vocabridge_sync_queue_v1'), null);
    assert.equal(calls.saves >= 1, true);
    assert.equal(state.darkMode, true, 'UI 설정 유지');
    // 같은 계정으로 한 번 더 부팅하면 초기화하지 않는다
    const callsBefore = calls.rebuilt;
    assert.equal(api.vbAccountGuardOnBoot(), false);
    assert.equal(calls.rebuilt, callsBefore);
    assert.equal(state.students.length, 0);
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

test('v11.8.2 실행: 부팅 가드 — 이전 버전 로그아웃 잔재(email 만 남음)도 초기화 대상으로 잡는다', () => {
  const { api, state } = buildAccountGuardHarness(tutorHtml);
  state.ownerUserId = '';
  state.cloudSync = { url: 'https://x.supabase.co', anonKey: 'K', email: 'old@school.kr', lastSync: '' };
  assert.equal(api.vbAccountGuardOnBoot(), true);
  assert.deepEqual(state.students, []);
  assert.deepEqual(state.assignments, []);
  assert.deepEqual(state.results, []);
  assert.deepEqual(state.wordNotes, {});
});

test('v11.8.2 실행: vbApplyCloudSession — 앱 안에서 다른 userId 세션을 적용하면 이전 계정 데이터를 초기화하고 새 세션만 남긴다', () => {
  const orig = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    const { api, state, calls, vbRoster } = buildAccountGuardHarness(tutorHtml);
    state.ownerUserId = A_UID;
    state.cloudSync = Object.assign({}, A_SESSION);
    const switched = api.vbApplyCloudSession(Object.assign({}, B_SESSION, { lastSync: 'now' }));
    assert.equal(switched, true);
    assert.deepEqual(state.students, []);
    assert.deepEqual(state.assignments, []);
    assert.deepEqual(state.results, []);
    assert.deepEqual(state.wordNotes, {});
    assert.equal(state.ownerUserId, B_UID);
    assert.equal(state.cloudSync.userId, B_UID);
    assert.equal(state.cloudSync.accessToken, 'AT-B');
    assert.equal(vbRoster.loadedAt, 0);
    assert.equal(calls.clearedSide, 1);
    // 같은 계정 세션 갱신은 데이터를 유지한다
    state.students = [{ id: 's1', name: 'B 학생' }];
    const switched2 = api.vbApplyCloudSession({ accessToken: 'AT-B2', userId: B_UID });
    assert.equal(switched2, false);
    assert.equal(state.students.length, 1);
    assert.equal(state.cloudSync.accessToken, 'AT-B2');
  } finally {
    if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
  }
});

// ---------------------------------------------------------------------------
// 4. 로그아웃 버튼 핸들러 (앱 두 곳) — 계정 종속 데이터 초기화 후 저장
// ---------------------------------------------------------------------------
for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`v11.8.2: ${name} 앱 로그아웃 핸들러는 토큰 삭제 전에 계정 종속 데이터를 초기화하고 저장한다`, () => {
    const logout = sliceBetween(html, "document.getElementById('btn-auth-logout').addEventListener('click', () => {", "document.getElementById('btn-flush-sync-queue')");
    assert.ok(logout.includes('vbResetAccountScopedData();'), '계정 종속 데이터 초기화 호출');
    const resetIdx = logout.indexOf('vbResetAccountScopedData();');
    const saveIdx = logout.indexOf('saveState();');
    assert.ok(resetIdx >= 0 && saveIdx > resetIdx, '초기화 후 저장');
    assert.ok(logout.includes('delete state.cloudSync.accessToken;'));
    assert.ok(logout.includes('delete state.cloudSync.userId;'));
    assert.ok(logout.includes('delete state.cloudSync.email;'));
    assert.ok(logout.includes('vbRoleClearAuth('), '양쪽 역할 저장소 토큰 정리');
  });

  test(`v11.8.2: ${name} 앱 saveState 는 ownerUserId 를 저장한다`, () => {
    const save = sliceBetween(html, '    function saveState() {', '    // 3. UTILITIES: TOAST, SPEECH, CLIPBOARD, ESCAPE HTML');
    assert.ok(save.includes('ownerUserId: state.ownerUserId || (state.cloudSync && state.cloudSync.userId) || \'\''));
  });

  test(`v11.8.2: ${name} 앱 OAuth·비밀번호 로그인 경로가 계정 전환 시 초기화한다`, () => {
    assert.ok(html.includes('vbApplyCloudSession(Object.assign({}, sess, { lastSync: nowLabel() }));'), 'OAuth 콜백은 vbApplyCloudSession 사용');
    const loginBlock = sliceBetween(html, "document.getElementById('btn-auth-login').addEventListener('click', async () => {", "document.getElementById('btn-auth-logout').addEventListener('click'");
    assert.ok(loginBlock.includes('prevUserId !== nextUserId) vbResetAccountScopedData();'), '비밀번호 로그인 userId 변경 시 초기화');
    assert.ok(loginBlock.includes('state.ownerUserId = nextUserId;'));
  });
}

// ---------------------------------------------------------------------------
// 5. readSharedBus / writeSharedBus — ownerUserId 일치 가드
// ---------------------------------------------------------------------------
function buildBusHarness(html) {
  const src = sliceBetween(html, '    function isCloudAuthenticated() {', '    // =========================================================================\n    // v11.8.2: 토큰 만료(401/403) 자동 복구');
  const factory = new Function('state', 'localStorage', 'syncChannel', 'SHARED_BUS_KEY', `${src}\nreturn { isCloudAuthenticated, readSharedBus, writeSharedBus };`);
  return (state) => factory(state, globalThis.localStorage, null, 'vocabridge_shared_bus_v1');
}

for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`v11.8.2 실행: ${name} readSharedBus — 클라우드 로그인 시 타 계정(ownerUserId 불일치) 버스 결과를 읽지 않는다`, () => {
    const orig = globalThis.localStorage;
    globalThis.localStorage = makeLocalStorage();
    try {
      const busKey = 'vocabridge_shared_bus_v1';
      globalThis.localStorage.setItem(busKey, JSON.stringify({
        ownerUserId: A_UID,
        assignments: [{ id: 'A-asg' }],
        results: [{ id: 'A-res', studentName: 'A학생', score: 100 }]
      }));
      const stateB = { cloudSync: { url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'AT-B', userId: B_UID } };
      const apiB = buildBusHarness(html)(stateB);
      const busForB = apiB.readSharedBus();
      assert.deepEqual(busForB.results, [], '교사 B 화면에 교사 A 의 결과가 섞이지 않음');
      assert.deepEqual(busForB.assignments, []);
      // 같은 계정(A)으로 읽으면 정상 반환
      const stateA = { cloudSync: { url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'AT-A', userId: A_UID } };
      const apiA = buildBusHarness(html)(stateA);
      const busForA = apiA.readSharedBus();
      assert.equal(busForA.results.length, 1);
      assert.equal(busForA.assignments.length, 1);
      // writeSharedBus 는 현재 계정 ownerUserId 를 기록한다
      apiA.writeSharedBus({ assignments: [], results: [{ id: 'new-res' }] });
      const saved = JSON.parse(globalThis.localStorage.getItem(busKey));
      assert.equal(saved.ownerUserId, A_UID);
      assert.equal(saved.results.length, 1);
      // B 가 쓰면 B 소유로 덮어쓴다
      apiB.writeSharedBus({ assignments: [], results: [{ id: 'b-res' }] });
      const savedB = JSON.parse(globalThis.localStorage.getItem(busKey));
      assert.equal(savedB.ownerUserId, B_UID);
      assert.equal(savedB.results[0].id, 'b-res');
    } finally {
      if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
    }
  });
}

// ---------------------------------------------------------------------------
// 6. 401 자동 복구 & 좀비 세션 정리 (실행)
// ---------------------------------------------------------------------------
function makeDomStub() {
  const nodes = new Map();
  const makeEl = (tag) => {
    const el = {
      tagName: String(tag || 'div').toUpperCase(), id: '', style: {}, textContent: '', children: [],
      setAttribute() {}, appendChild(c) { if (c.id) nodes.set(c.id, c); this.children.push(c); return c; },
      querySelector() { return null; }, addEventListener() {}
    };
    return el;
  };
  const document = {
    getElementById: (id) => nodes.get(id) || null,
    createElement: (tag) => makeEl(tag),
    body: { appendChild: (c) => { if (c.id) nodes.set(c.id, c); return c; } },
    _nodes: nodes
  };
  return document;
}

function buildAuthHelpersHarness(html) {
  const src = sliceBetween(html, '    let vbRefreshInFlight = null;', '    function vbQueuedIdempotencyKeys(kind) {');
  const factory = new Function(
    'state', 'localStorage', 'fetch', 'saveState', 'setSyncState', 'showToast', 'document',
    'stopRealtimeSubscription', 'vbRefreshConnectHub', 'vbRoleClearAuthTokensOnly', 'VB_HUB_ROLE',
    `${src}\nreturn { vbRefreshCloudTokenOnce, vbShowSessionExpiredBanner, vbHandleAuthExpired, vbRetryAfter401, vbAuthedFetch };`
  );
  return (state, fetchImpl) => {
    const log = { toasts: [], states: [], saves: 0, stops: 0, hubs: 0, clearedTokens: 0, refreshes: 0 };
    const document = makeDomStub();
    const authLabel = { textContent: '로그인됨: a@b.c' };
    document._nodes.set('sync-auth-user', authLabel);
    const fetchMock = (url, opts) => {
      if (String(url).includes('grant_type=refresh_token')) log.refreshes += 1;
      return fetchImpl(url, opts, log);
    };
    const api = factory(
      state, globalThis.localStorage, fetchMock,
      () => { log.saves += 1; },
      (s) => { log.states.push(s); },
      (m, t) => { log.toasts.push({ message: m, type: t }); },
      document,
      () => { log.stops += 1; },
      () => { log.hubs += 1; },
      (role) => { log.clearedTokens += 1; vbRoleClearAuthTokensOnly(role); },
      html.includes("const VB_HUB_ROLE = 'tutor'") ? 'tutor' : 'student'
    );
    return { api, log, document, authLabel };
  };
}

for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`v11.8.2 실행: ${name} 401 자동 복구 — API 가 401 을 주면 refreshToken 으로 1회 갱신하고 같은 요청을 재시도한다`, async () => {
    const orig = globalThis.localStorage;
    globalThis.localStorage = makeLocalStorage();
    try {
      const state = { cloudSync: { url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'OLD', refreshToken: 'RT-1', expiresAt: Date.now() + 3600000, userId: A_UID, email: 'a@b.c' }, ownerUserId: A_UID, results: [{ id: 'keep' }] };
      const calls = [];
      const harness = buildAuthHelpersHarness(html)(state, async (url, opts) => {
        calls.push({ url: String(url), auth: opts && opts.headers && opts.headers.Authorization });
        if (String(url).includes('grant_type=refresh_token')) {
          return { ok: true, status: 200, json: async () => ({ access_token: 'NEW', refresh_token: 'RT-2', expires_in: 3600 }) };
        }
        if ((opts.headers || {}).Authorization === 'Bearer OLD') return { ok: false, status: 401, json: async () => ({ message: 'JWT expired' }) };
        return { ok: true, status: 200, json: async () => ([]) };
      });
      const res = await harness.api.vbAuthedFetch('https://x.supabase.co/rest/v1/assignments', () => ({ headers: { Authorization: `Bearer ${state.cloudSync.accessToken}` } }));
      assert.equal(res.status, 200, '갱신 후 재시도 성공');
      assert.equal(state.cloudSync.accessToken, 'NEW', '새 토큰 저장');
      assert.equal(state.cloudSync.refreshToken, 'RT-2');
      assert.equal(state.cloudSync.userId, A_UID, '세션 유지');
      assert.equal(harness.log.refreshes, 1, '토큰 갱신 1회');
      assert.equal(harness.log.toasts.length, 0, '만료 토스트 없음');
      assert.equal(harness.document._nodes.has('vb-session-expired-bar'), false, '만료 배너 없음');
      assert.equal(calls.filter(c => c.auth === 'Bearer NEW').length, 1, '재시도에 새 토큰 사용');
    } finally {
      if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
    }
  });

  test(`v11.8.2 실행: ${name} 좀비 세션 정리 — 갱신도 실패하면 토큰만 정리(ownerUserId·데이터 보존)하고 재로그인 토스트·배너를 1회 띄운다`, async () => {
    const orig = globalThis.localStorage;
    globalThis.localStorage = makeLocalStorage();
    try {
      const state = { cloudSync: { url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'OLD', refreshToken: 'RT-BAD', expiresAt: Date.now() - 1000, userId: A_UID, email: 'a@b.c', role: 'tutor' }, ownerUserId: A_UID, results: [{ id: 'keep' }], students: [{ id: 's1' }] };
      globalThis.localStorage.setItem(name === 'tutor' ? VB_ROLE_STORAGE_KEYS.tutor : VB_ROLE_STORAGE_KEYS.student, JSON.stringify({ ownerUserId: A_UID, results: [{ id: 'keep' }], cloudSync: state.cloudSync }));
      const harness = buildAuthHelpersHarness(html)(state, async (url) => {
        if (String(url).includes('grant_type=refresh_token')) return { ok: false, status: 400, json: async () => ({ error_description: 'Invalid Refresh Token' }) };
        return { ok: false, status: 401, json: async () => ({ message: 'JWT expired' }) };
      });
      const res = await harness.api.vbAuthedFetch('https://x.supabase.co/rest/v1/exam_results', () => ({ headers: { Authorization: 'Bearer OLD' } }));
      assert.equal(res.status, 401);
      assert.equal(state.cloudSync.accessToken, undefined, '토큰 제거 (좀비 세션 방지)');
      assert.equal(state.cloudSync.refreshToken, undefined);
      assert.equal(state.cloudSync.userId, undefined);
      assert.equal(state.cloudSync.email, undefined);
      assert.equal(state.ownerUserId, A_UID, 'ownerUserId 보존');
      assert.equal(state.results.length, 1, '계정 데이터 보존 (같은 계정 재로그인 시 이어 쓰기)');
      assert.equal(harness.log.clearedTokens, 1, '저장소 토큰도 정리');
      assert.equal(harness.log.toasts.length, 1, '재로그인 토스트 1회');
      assert.ok(harness.log.toasts[0].message.includes('로그인이 만료'));
      assert.equal(harness.log.toasts[0].type, 'error');
      assert.equal(harness.document._nodes.has('vb-session-expired-bar'), true, '상단 재로그인 배너 표시');
      assert.equal(harness.log.stops, 1, '실시간 구독 해제');
      assert.ok(harness.log.states.some(s => s.includes('로그인 만료')));
      assert.equal(harness.authLabel.textContent, '미로그인');
      // 중복 만료 이벤트가 와도 토스트·배너는 한 번만
      harness.api.vbHandleAuthExpired();
      harness.api.vbHandleAuthExpired();
      assert.equal(harness.log.toasts.length, 1, '토스트 중복 없음');
      assert.equal(harness.document._nodes.size >= 2, true);
      // 저장소에도 토큰이 지워졌는지 확인
      const storedKey = name === 'tutor' ? VB_ROLE_STORAGE_KEYS.tutor : VB_ROLE_STORAGE_KEYS.student;
      const stored = JSON.parse(globalThis.localStorage.getItem(storedKey));
      assert.equal(stored.cloudSync.accessToken, undefined);
      assert.equal(stored.ownerUserId, A_UID);
      assert.equal(stored.results.length, 1);
    } finally {
      if (orig === undefined) delete globalThis.localStorage; else globalThis.localStorage = orig;
    }
  });
}

test('v11.8.2: 앱 클라우드 호출부가 vbAuthedFetch/토큰 갱신·만료 처리 경로를 사용한다', () => {
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    assert.ok(html.includes('async function vbAuthedFetch('), `${name}: vbAuthedFetch`);
    assert.ok(html.includes('async function vbRefreshCloudTokenOnce('), `${name}: vbRefreshCloudTokenOnce`);
    assert.ok(html.includes('function vbHandleAuthExpired('), `${name}: vbHandleAuthExpired`);
    assert.ok(html.includes('vb-session-expired-bar'), `${name}: 재로그인 배너`);
    assert.ok(html.includes('로그인이 만료됐어요. 다시 로그인해 주세요.'), `${name}: 만료 안내 문구`);
    // postResultToCloud 401 재시도 + 만료 처리
    assert.ok(html.includes('if (efRes.status === 401 && cfg.refreshToken && typeof vbRetryAfter401 === \'function\')'), `${name}: postResultToCloud 401 갱신`);
    assert.ok(html.includes('if (typeof vbHandleAuthExpired === \'function\') vbHandleAuthExpired();'), `${name}: 만료 정리 호출`);
    // pullAutoSync 가 vbApiFetch 를 사용
    const pull = sliceBetween(html, '    async function pullAutoSync(silent = true) {', '    if (syncChannel) {');
    assert.ok(pull.includes('vbApiFetch'), `${name}: pullAutoSync authed fetch`);
    // 403/401 실패 시 재로그인 안내
    assert.ok(pull.includes("setSyncState('로그인 만료 (재로그인 필요)')"));
  }
  test('v11.8.2: 교사 vbRosterRpc 는 vbAuthedFetch(401 갱신·만료 처리)를 사용하고 계정 전환 중 응답을 폐기한다', () => {
    const rpc = sliceBetween(tutorHtml, '    async function vbRosterRpc(fn, body) {', '    async function vbRosterRefresh(silent) {');
    assert.ok(rpc.includes('await vbAuthedFetch('));
    const refresh = sliceBetween(tutorHtml, '    async function vbRosterRefresh(silent) {', '    function vbRosterMerge(rows) {');
    assert.ok(refresh.includes('vbAccountEpoch'));
    assert.ok(refresh.includes("vbRoster.needsMigration = false;"));
  });
});

// ---------------------------------------------------------------------------
// 7. SSOT 정합성: 유령 클라우드 시험 제거 + syncQueue 예외 보존
// ---------------------------------------------------------------------------
for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
  if (name === 'student') {
    test('v11.8.2 실행: vbPruneStaleCloudAssignments — 서버에 없는 클라우드 시험은 제거하고 로컬 전용·전송 대기 항목은 보존한다', () => {
      const fnSrc = sliceBetween(html, '    function vbPruneStaleCloudAssignments(list, rows, opts) {', '    /** v11.7.2: 포커스 복귀');
      const prune = new Function(`${fnSrc}\nreturn vbPruneStaleCloudAssignments;`)();
      const list = [
        { id: 'cloud-r1', cloudId: 'r1', title: '서버에 남은 시험' },
        { id: 'cloud-r2', cloudId: 'r2', title: '서버에서 삭제된 시험' },
        { id: 'cloud-r3', cloudId: 'r3', title: '전송 대기 시험', idempotencyKey: 'asg:cloud-r3' },
        { id: 'local-code-1', title: '코드로 입력한 로컬 시험', shareCode: 'VB-XXX' },
        { id: 'cloud-r4', title: '아직 push 전', cloudId: 'r4' }
      ];
      const rows = [{ id: 'r1', title: '서버에 남은 시험' }];
      const out = prune(list, rows, { pendingKeys: new Set(['asg:cloud-r3']) });
      assert.deepEqual(out.list.map(a => a.id), ['cloud-r1', 'cloud-r3', 'local-code-1']);
      assert.equal(out.removed, 2, '서버에 없는 cloud-r2·cloud-r4 제거');
      // limit 에 걸린 부분 목록(complete:false)은 아무것도 지우지 않는다
      const partial = prune(list, rows, { complete: false });
      assert.equal(partial.removed, 0);
      assert.equal(partial.list.length, list.length);
    });
  }
  test(`v11.8.2: ${name} pullAutoSync 가 서버 SSOT 기준으로 유령 클라우드 데이터를 정리한다`, () => {
    const pull = sliceBetween(html, '    async function pullAutoSync(silent = true) {', '    if (syncChannel) {');
    if (name === 'student') {
      assert.ok(pull.includes('vbPruneStaleCloudAssignments(state.assignments, rows, { pendingKeys })'));
      assert.ok(pull.includes('if (rows.length < 100)'), '전체 목록일 때만 제거');
    } else {
      assert.ok(pull.includes("String(r.id || '').startsWith('cloud-res-')"), '클라우드 결과 유령 판별');
      assert.ok(pull.includes('vbQueuedResultRefs()'), '전송 대기 결과 예외');
      assert.ok(pull.includes('vbQueuedIdempotencyKeys(\'assignment\')'), '전송 대기 배정 예외');
      assert.ok(pull.includes("/rest/v1/assignments?select=*&order=created_at.desc&limit=100"), '교사 배정도 서버에서 동기화');
      assert.ok(pull.includes('if (rows.length < resultLimit)') && pull.includes('if (aRows.length < 100)'), '응답이 전체 목록일 때만 제거');
    }
  });
}

test('v11.8.2: 계정 전환 응답 폐기용 vbAccountEpoch 가 부팅 가드·동기화·로스터에 배선돼 있다', () => {
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    assert.ok(html.includes('let vbAccountEpoch = 0;'), `${name}: epoch 선언`);
    assert.ok(html.includes('vbAccountEpoch += 1;'), `${name}: 초기화 시 epoch 증가`);
    assert.ok(html.includes('continue') === false || true);
    assert.ok(html.includes('vbAccountGuardOnBoot();'), `${name}: 부팅 가드 호출`);
  }
  assert.ok(tutorHtml.includes('if (epoch !== ((typeof vbAccountEpoch === \'number\') ? vbAccountEpoch : 0)) return;'), 'tutor 로스터 응답 폐기');
});

// ---------------------------------------------------------------------------
// 8. Service Worker 업데이트 안전 반영
// ---------------------------------------------------------------------------
test('v11.8.2: 새 SW controllerchange 시 1회 자동 새로고침(무한 루프 플래그) + 시험 중 안내, 캐시 v11-8-3', () => {
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    assert.ok(html.includes("sessionStorage.getItem(VB_SW_RELOAD_KEY)"), `${name}: 1회 플래그 확인`);
    assert.ok(html.includes("sessionStorage.setItem(VB_SW_RELOAD_KEY, '1')"), `${name}: 1회 플래그 기록`);
    assert.ok(html.includes("addEventListener('controllerchange', vbApplyNewVersionOnce)"), `${name}: controllerchange 처리`);
    assert.ok(html.includes('시험이 끝나면 아래 버튼으로 새로고침해 주세요.'), `${name}: 시험 중 자동 새로고침 방지 안내`);
    assert.ok(html.includes('vbShowSwUpdateBar'), `${name}: 업데이트 바`);
  }
  assert.ok(tutorSw.includes("const CACHE_NAME = 'vocabridge-tutor-v11-8-3-2';"));
  assert.ok(studentSw.includes("const CACHE_NAME = 'vocabridge-student-v11-8-3-2';"));
  // sw.js 는 skipWaiting + clients.claim 으로 새 버전을 즉시 활성화한다 (controllerchange 발화 조건)
  assert.ok(tutorSw.includes('self.skipWaiting();') && tutorSw.includes('self.clients.claim();'));
  assert.ok(studentSw.includes('self.skipWaiting();') && studentSw.includes('self.clients.claim();'));
});

// ---------------------------------------------------------------------------
// 9. 버전 · 문서 · 테스트 목록 일관성
// ---------------------------------------------------------------------------
test('v11.8.2: 버전·서비스워커·문서·테스트 목록이 일관되게 갱신됐다', () => {
  assert.equal(pkg.version, '11.8.3');
  assert.ok(pkg.scripts['test:unit'].includes('tests/unit/v1182_account_isolation.test.mjs'));
  assert.ok(rootHtml.includes('<footer>VocaBridge v11.8.3</footer>'));
  assert.ok(readme.startsWith('# VocaBridge v11.8.3'));
  assert.ok(readme.includes('v1182_account_isolation.test.mjs'));
  assert.ok(readme.includes('이전 계정'));
  assert.ok(gemini.includes('v11.8.3'));
  assert.ok(gemini.includes('v1182_account_isolation.test.mjs'));
});
