// VocaBridge v11.7.2 — 학생 받은 시험 UX·즉시 동기화·최신순/서버 상태 동기화 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vbLocalStamp } from '../../shared/study-plan.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const pkg = JSON.parse(read('package.json'));
const studentHtml = read('student/index.html');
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

const inboxSrc = sliceBetween(
  studentHtml,
  '    function renderStudentInbox() {',
  '    // =========================================================================\n    // 10. VIEW: STUDENT EXAM RUNNER & GRADING RESULT'
);
const badgeSrc = sliceBetween(
  studentHtml,
  '    function vbStudentInboxSyncBadge() {',
  '    function renderStudentInbox() {'
);
const syncSrc = sliceBetween(
  studentHtml,
  '    // v11.7.2: 받은 시험 정렬·서버 상태 동기화 헬퍼',
  '    if (syncChannel) {'
);

// ---------------------------------------------------------------------------
// 1. 화면 배치 우선순위 · 헤더 UI · 상태 필터
// ---------------------------------------------------------------------------
test('v11.7.2: 받은 시험이 임시 저장 배너 바로 아래 최상단, 오늘의 학습은 아래, 이름/방 코드는 맨 아래에 배치된다', () => {
  const posDraft = inboxSrc.indexOf('중단된 시험 임시 저장됨:');
  const posInboxTitle = inboxSrc.indexOf('id="student-inbox-title"');
  const posInboxLabel = inboxSrc.indexOf('>받은 시험</h2>');
  const posConnectBar = inboxSrc.indexOf('id="student-name-input"');
  const posToday = inboxSrc.indexOf('${renderTodayPlan()}');
  const posWeak = inboxSrc.indexOf('${vbRenderStudentWeaknessCard()}');
  const posSelfQuiz = inboxSrc.indexOf('${vbRenderStudentSelfQuizCard()}');
  for (const [name, pos] of [['draft', posDraft], ['inbox title', posInboxTitle], ['inbox label', posInboxLabel], ['connect bar', posConnectBar], ['today plan', posToday], ['weakness card', posWeak], ['self quiz', posSelfQuiz]]) {
    assert.ok(pos >= 0, `${name} marker missing`);
  }
  assert.ok(posDraft < posInboxTitle, '임시 저장 배너가 받은 시험보다 위');
  assert.ok(posInboxLabel < posConnectBar, '내 이름/방 코드 바가 받은 시험 아래');
  assert.ok(posSelfQuiz < posConnectBar, '가끔 쓰는 이름·코드 입력은 맨 아래');
  assert.ok(posToday < posWeak && posWeak < posSelfQuiz, '오늘의 학습 → 약점 → 자율 퀴즈 순서');
  // 받은 시험 앞에는 다른 학습 카드 호출이 끼어들지 않는다
  assert.equal(inboxSrc.slice(0, posInboxTitle).includes('${renderTodayPlan()}'), false);
  assert.equal(inboxSrc.slice(0, posInboxTitle).includes('${vbRenderStudentWeaknessCard()}'), false);
  assert.equal(inboxSrc.slice(0, posInboxTitle).includes('${vbRenderStudentSelfQuizCard()}'), false);
});

test('v11.7.2: 기존 필수 DOM ID·데이터 속성을 모두 유지하고 중복 ID가 없다', () => {
  for (const id of ['student-name-input', 'btn-save-student-name', 'student-room-code-input', 'btn-join-peer-room', 'student-code-input', 'btn-import-test-code', 'btn-manual-refresh-sync']) {
    const count = inboxSrc.split(`id="${id}"`).length - 1;
    assert.equal(count, 1, `${id} 가 renderStudentInbox 안에 정확히 한 번 있어야 함`);
  }
  assert.ok(inboxSrc.includes('data-start-exam="${a.id}"'));
  assert.ok(inboxSrc.includes('data-study-assignment="${a.id}"'));
  assert.ok(inboxSrc.includes('data-jump-grammar="${esc(assignmentFirstUnit(a))}"'));
  assert.deepEqual([...studentHtml.matchAll(/id="btn-manual-refresh-sync"/g)].length, 1, '새로고침 버튼 ID는 전체 문서에서 하나');
});

test('v11.7.2: 받은 시험 헤더에 동기화 상태 뱃지·새로고침 버튼·상태 칩 필터(전체/미응시/완료)가 있다', () => {
  assert.ok(inboxSrc.includes('id="student-inbox-sync-badge"'));
  assert.ok(inboxSrc.includes('data-inbox-filter="all"'));
  assert.ok(inboxSrc.includes('data-inbox-filter="pending"'));
  assert.ok(inboxSrc.includes('data-inbox-filter="completed"'));
  assert.ok(inboxSrc.includes('전체 <b>${totalCount}</b>'));
  assert.ok(inboxSrc.includes('미응시 <b>${pendingCount}</b>'));
  assert.ok(inboxSrc.includes('완료 <b>${completedCount}</b>'));
  assert.ok(inboxSrc.includes('<span>새로고침</span>'));
  assert.ok(inboxSrc.includes('data-inbox-group="pending"'));
  assert.ok(inboxSrc.includes('data-inbox-group="completed"'));
  assert.ok(inboxSrc.includes('선생님이 보낸 시험을 불러오는 중...'));
  assert.ok(inboxSrc.includes('도착한 시험 요청이 없습니다.'));
  assert.ok(inboxSrc.includes('isLoadingFirst'));
  assert.ok(inboxSrc.includes('typeof syncLoading !== \'undefined\' && !!syncLoading'));
});

// ---------------------------------------------------------------------------
// 2. 실행 테스트: 정렬 · 서버 병합 · pullAutoSync · 즉시 동기화
// ---------------------------------------------------------------------------
function makePullHarness({ state, fetch, isCloudAuthenticated = () => true, navigator = { onLine: true }, bus = { assignments: [], results: [] }, timers = [] } = {}) {
  const calls = { fetches: [], renders: 0, saves: 0, states: [], toasts: [] };
  const wrappedFetch = (url, opts) => {
    calls.fetches.push({ url, opts });
    return fetch(url, opts);
  };
  const factory = new Function(
    'state', 'readSharedBus', 'decodeTestCode', 'isCloudAuthenticated', 'navigator', 'getAuthHeaders', 'fetch',
    'setSyncState', 'nowLabel', 'showToast', 'saveState', 'render', 'sanitizeLearningReport',
    'setTimeout', 'clearTimeout', 'vbLocalStamp',
    `let syncLoading = false;
     let lastImmediateSyncAt = 0;
     let immediateSyncTimer = null;
     const VB_IMMEDIATE_SYNC_COOLDOWN_MS = 1500;
     ${syncSrc}
     return {
       vbAssignmentStatusKey, vbSortAssignments, vbCloudRowToAssignment, vbUpdateCloudAssignment,
       vbApplyCloudAssignments, vbRequestImmediateSync, pullAutoSync,
       getSyncLoading: () => syncLoading,
       getLastImmediateSyncAt: () => lastImmediateSyncAt
     };`
  );
  const api = factory(
    state,
    () => bus,
    () => null,
    isCloudAuthenticated,
    navigator,
    () => ({ Authorization: 'Bearer tok' }),
    wrappedFetch,
    (label) => { calls.states.push(label); },
    () => '2026-12-21 16:00:00',
    (message, type) => { calls.toasts.push({ message, type }); },
    () => { calls.saves += 1; },
    () => { calls.renders += 1; },
    (r) => r,
    (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    () => {},
    vbLocalStamp
  );
  return { api, calls };
}

test('v11.7.2 실행: vbSortAssignments — 미응시 먼저, 같은 상태 안에서는 최신순(createdAt desc)', () => {
  const { api } = makePullHarness({ state: { role: 'student' } });
  const sorted = api.vbSortAssignments([
    { id: 'p-old', status: 'pending', createdAt: '2026-12-20 09:00' },
    { id: 'c-new', status: 'completed', createdAt: '2026-12-21 12:00' },
    { id: 'p-new', status: 'pending', createdAt: '2026-12-21 10:00' },
    { id: 'p-mid', status: 'submitted', createdAt: '2026-12-21 08:00' },
    { id: 'c-old', status: 'completed', createdAt: '2026-12-19 09:00' }
  ]);
  assert.deepEqual(sorted.map(a => a.id), ['p-new', 'p-old', 'c-new', 'p-mid', 'c-old']);
});

test('v11.7.2 실행: vbApplyCloudAssignments — created_at.desc 서버 배열을 unshift로 뒤집지 않고 최신순을 유지한다', () => {
  const { api } = makePullHarness({ state: { role: 'student' } });
  const rows = [
    { id: 'r3', title: '최신 시험', created_at: '2026-12-21T07:10:00+00:00', status: 'assigned', words_snapshot: [{ id: 'w1', word: 'apple' }] },
    { id: 'r2', title: '중간 시험', created_at: '2026-12-21T07:05:00+00:00', status: 'submitted', words_snapshot: [{ id: 'w1', word: 'apple' }] },
    { id: 'r1', title: '오래된 시험', created_at: '2026-12-21T07:00:00+00:00', status: 'assigned', words_snapshot: [{ id: 'w1', word: 'apple' }] }
  ];
  const out = api.vbApplyCloudAssignments([], rows, { activeStudentName: '한주', resolveWordIds: () => ['w1'] });
  assert.equal(out.changed, true);
  assert.deepEqual(out.assignments.map(a => a.id), ['cloud-r3', 'cloud-r1', 'cloud-r2'], '미응시 최신순 → 완료');
  assert.equal(out.assignments[0].createdAt, vbLocalStamp('2026-12-21T07:10:00+00:00'));
  assert.equal(out.assignments[0].title, '최신 시험');
  assert.equal(out.assignments[2].status, 'completed', 'submitted → completed 매핑');

  // 응답 순서가 뒤섞여 와도 created_at 기준으로 최신이 맨 위
  const shuffled = api.vbApplyCloudAssignments([], [rows[2], rows[0], rows[1]], { activeStudentName: '한주', resolveWordIds: () => ['w1'] });
  assert.deepEqual(shuffled.assignments.map(a => a.id), ['cloud-r3', 'cloud-r1', 'cloud-r2']);
  // 새 단어 스냅샷이 없으면 wIds는 빈 배열
  assert.deepEqual(shuffled.assignments[0].wordIds, ['w1']);
});

test('v11.7.2 실행: 이미 로컬에 있는 시험도 서버 status=submitted·내용 갱신을 반영하고 완료 상태를 되돌리지 않는다', () => {
  const { api } = makePullHarness({ state: { role: 'student' } });
  const existing = [{
    id: 'cloud-r1', cloudId: 'r1', title: '옛 제목', studentName: '한주', status: 'pending',
    note: '옛 메모', dueDate: '', mode: 'mixed', timeLimitMin: 10, passScore: 80,
    createdAt: '2026-12-21 07:00', wordIds: ['w1'], examItemsSnapshot: [], shareCode: ''
  }];
  const row = {
    id: 'r1', title: '새 제목', student_name: '한주', status: 'submitted', note: '새 메모',
    due_date: '2026-12-25', mode: 'meaning', time_limit_min: 15, pass_score: 90,
    created_at: '2026-12-21T07:00:00+00:00', words_snapshot: [{ id: 'w1', word: 'apple' }],
    exam_items_snapshot: [{ itemId: 'i1' }]
  };
  const first = api.vbApplyCloudAssignments(existing, [row], { activeStudentName: '한주', resolveWordIds: () => ['w1', 'w2'] });
  assert.equal(first.changed, true, '기존 항목 갱신을 changed로 감지');
  const a = first.assignments[0];
  assert.equal(a.id, 'cloud-r1');
  assert.equal(a.status, 'completed', '서버 submitted → 로컬 completed 반영');
  assert.equal(a.title, '새 제목');
  assert.equal(a.note, '새 메모');
  assert.equal(a.dueDate, '2026-12-25');
  assert.equal(a.mode, 'meaning');
  assert.equal(a.timeLimitMin, 15);
  assert.equal(a.passScore, 90);
  assert.deepEqual(a.wordIds, ['w1', 'w2']);
  assert.deepEqual(a.examItemsSnapshot, [{ itemId: 'i1' }]);

  // 같은 응답을 한 번 더 받으면 변경 없음(불필요한 재렌더 방지)
  const second = api.vbApplyCloudAssignments(first.assignments, [row], { activeStudentName: '한주', resolveWordIds: () => ['w1', 'w2'] });
  assert.equal(second.changed, false);

  // 로컬 completed는 서버의 이전 assigned 응답으로 pending으로 되돌아가지 않는다
  const keepDone = api.vbApplyCloudAssignments(first.assignments, [Object.assign({}, row, { status: 'assigned' })], { activeStudentName: '한주', resolveWordIds: () => ['w1', 'w2'] });
  assert.equal(keepDone.assignments[0].status, 'completed');
  assert.equal(keepDone.changed, false);
});

test('v11.7.2 실행: pullAutoSync — 첫 로딩 중 syncLoading=true·로딩 렌더, 응답 후 최신순 병합·해제', async () => {
  let resolveFetch;
  const state = {
    role: 'student', studentTab: 'inbox', activeStudentName: '한주',
    words: [{ id: 'w1', word: 'apple' }], assignments: [], results: [],
    cloudSync: { url: 'https://x.supabase.co', anonKey: 'k', accessToken: 't', userId: 'u' }
  };
  const { api, calls } = makePullHarness({
    state,
    fetch: () => new Promise((resolve) => { resolveFetch = resolve; })
  });
  const p = api.pullAutoSync(true);
  assert.equal(api.getSyncLoading(), true);
  assert.equal(calls.renders >= 1, true, '첫 로딩 시작 시 로딩 표시 렌더');
  assert.equal(calls.fetches.length, 1);
  assert.ok(calls.fetches[0].url.includes('/rest/v1/assignments?select=*&order=created_at.desc&limit=100'));
  // 로딩 중 중복 호출은 무시
  await api.pullAutoSync(true);
  assert.equal(calls.fetches.length, 1);

  resolveFetch({
    status: 200, ok: true,
    json: async () => ([
      { id: 'new', title: '최신', created_at: '2026-12-21T07:10:00+00:00', status: 'assigned', words_snapshot: [{ id: 'w1', word: 'apple' }] },
      { id: 'old', title: '이전', created_at: '2026-12-21T07:00:00+00:00', status: 'assigned', words_snapshot: [{ id: 'w1', word: 'apple' }] }
    ])
  });
  await p;
  assert.equal(api.getSyncLoading(), false);
  assert.deepEqual(state.assignments.map(a => a.id), ['cloud-new', 'cloud-old'], '서버 최신순이 화면 맨 위');
  assert.equal(state.assignments[0].title, '최신');
  assert.ok(calls.states.some(s => s.includes('동기화 완료')));
});

test('v11.7.2 실행: pullAutoSync — 기존 시험의 서버 submitted 상태가 와도 changed=true로 렌더된다', async () => {
  const state = {
    role: 'student', studentTab: 'inbox', activeStudentName: '한주', words: [],
    assignments: [{ id: 'cloud-r1', cloudId: 'r1', title: '시험', status: 'pending', createdAt: '2026-12-21 07:00', wordIds: [] }],
    results: [], cloudSync: { url: 'https://x.supabase.co', anonKey: 'k', accessToken: 't', userId: 'u' }
  };
  const { api, calls } = makePullHarness({
    state,
    fetch: async () => ({
      status: 200, ok: true,
      json: async () => ([{ id: 'r1', title: '시험', status: 'submitted', created_at: '2026-12-21T07:00:00+00:00', words_snapshot: [] }])
    })
  });
  await api.pullAutoSync(true);
  assert.equal(state.assignments[0].status, 'completed');
  assert.equal(calls.saves, 1);
  assert.ok(calls.renders >= 1);
});

test('v11.7.2 실행: vbRequestImmediateSync — 즉시 1회 호출 후 1.5초 쿨다운 안의 재요청은 지연 호출된다', async () => {
  const state = { role: 'student', studentTab: 'inbox', activeStudentName: '한주', words: [], assignments: [{ id: 'a1', status: 'pending', createdAt: '2026-12-21 07:00' }], results: [], cloudSync: { url: 'https://x.supabase.co' } };
  const timers = [];
  const { api, calls } = makePullHarness({
    state,
    timers,
    fetch: async () => ({ status: 200, ok: true, json: async () => ([]) })
  });
  api.vbRequestImmediateSync('window-focus');
  assert.equal(calls.fetches.length, 1, '첫 트리거는 즉시 동기화');
  await Promise.resolve();
  await Promise.resolve();
  api.vbRequestImmediateSync('visibility-visible');
  assert.equal(calls.fetches.length, 1, '쿨다운 안 두 번째 요청은 바로 보내지 않음');
  assert.equal(timers.length, 1);
  assert.ok(timers[0].ms > 0 && timers[0].ms <= 1500, `쿨다운 지연: ${timers[0].ms}ms`);
  timers[0].fn();
  assert.equal(calls.fetches.length, 2, '쿨다운 후 지연 호출');
});

// ---------------------------------------------------------------------------
// 3. renderStudentInbox 실행: 로딩/빈 상태 · 미응시/완료 구분 · 최신순 · 필터
// ---------------------------------------------------------------------------
function buildInboxRenderer(syncLoadingValue, currentSyncState = '동기화 완료 (16:00)') {
  const { api } = makePullHarness({ state: { role: 'student' } });
  const factory = new Function(
    'state', 'esc', 'loadExamDraft', 'formatTime', 'assignmentSizeLabel', 'MODE_LABELS', 'assignmentFirstUnit',
    'renderTodayPlan', 'vbRenderStudentWeaknessCard', 'vbRenderStudentSelfQuizCard',
    'vbSortAssignments', 'vbAssignmentStatusKey', 'syncLoading', 'currentSyncState', 'navigator', 'formatDueBadge',
    `${badgeSrc}\n${inboxSrc}\nreturn { renderStudentInbox, vbStudentInboxSyncBadge };`
  );
  const render = (statePatch = {}) => {
    const state = Object.assign({ activeStudentName: '한주', assignments: [], inboxFilter: 'all' }, statePatch);
    const { renderStudentInbox } = factory(
      state,
      (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
      () => null,
      () => '05:00',
      () => '5문항',
      { mixed: '혼합', meaning: '객관식 뜻' },
      () => 'g1',
      () => '<section id="today-stub">오늘의 학습</section>',
      () => '<section id="weak-stub">내 약점</section>',
      () => '<section id="selfquiz-stub">자율 퀴즈</section>',
      api.vbSortAssignments,
      api.vbAssignmentStatusKey,
      syncLoadingValue,
      currentSyncState,
      { onLine: true },
      () => ''
    );
    return renderStudentInbox();
  };
  return { render, api };
}

test('v11.7.2 실행: 첫 로딩 중에는 로딩 표시, 로딩이 끝나면 빈 상태 문구를 보여 준다', () => {
  const loading = buildInboxRenderer(true).render();
  assert.ok(loading.includes('선생님이 보낸 시험을 불러오는 중...'));
  assert.equal(loading.includes('도착한 시험 요청이 없습니다.'), false);
  assert.ok(loading.includes('student-inbox-loading'));
  const idle = buildInboxRenderer(false).render();
  assert.ok(idle.includes('도착한 시험 요청이 없습니다.'));
  assert.equal(idle.includes('선생님이 보낸 시험을 불러오는 중...'), false);
});

test('v11.7.2 실행: 미응시가 완료보다 위, 같은 상태 안에서는 최신순, 상태 칩 필터가 동작한다', () => {
  const assignments = [
    { id: 'p-old', title: '미응시 오래됨', status: 'pending', createdAt: '2026-12-20 09:00', wordIds: ['w1'], mode: 'mixed', timeLimitMin: 10, passScore: 80 },
    { id: 'c-new', title: '완료 최신', status: 'completed', createdAt: '2026-12-21 12:00', wordIds: ['w1'], mode: 'mixed', timeLimitMin: 10, passScore: 80 },
    { id: 'p-new', title: '미응시 최신', status: 'pending', createdAt: '2026-12-21 10:00', wordIds: ['w1'], mode: 'mixed', timeLimitMin: 10, passScore: 80 }
  ];
  const { render } = buildInboxRenderer(false);
  const html = render({ assignments, inboxFilter: 'all' });
  const posPendingHeader = html.indexOf('data-inbox-group="pending"');
  const posCompletedHeader = html.indexOf('data-inbox-group="completed"');
  assert.ok(posPendingHeader >= 0 && posCompletedHeader > posPendingHeader, '미응시 그룹이 완료 그룹보다 위');
  const posPNew = html.indexOf('미응시 최신');
  const posPOld = html.indexOf('미응시 오래됨');
  const posCNew = html.indexOf('완료 최신');
  assert.ok(posPNew < posPOld, '같은 미응시 그룹 안에서는 최신순');
  assert.ok(posPOld < posCNew, '완료 시험은 미응시 아래');
  assert.ok(html.includes('id="student-inbox-sync-badge"'));
  assert.ok(html.includes('동기화됨'));
  assert.ok(html.includes('id="btn-manual-refresh-sync"'));
  assert.ok(html.includes('새로고침'));

  const pendingOnly = render({ assignments, inboxFilter: 'pending' });
  assert.ok(pendingOnly.includes('미응시 최신') && pendingOnly.includes('미응시 오래됨'));
  assert.equal(pendingOnly.includes('완료 최신'), false, '미응시 필터에서 완료 시험 숨김');
  const doneOnly = render({ assignments, inboxFilter: 'completed' });
  assert.ok(doneOnly.includes('완료 최신'));
  assert.equal(doneOnly.includes('미응시 최신'), false, '완료 필터에서 미응시 시험 숨김');
});

// ---------------------------------------------------------------------------
// 4. 즉시 동기화 배선 (포커스·가시성·탭 클릭)
// ---------------------------------------------------------------------------
test('v11.7.2: 창 포커스·탭 복귀·받은 시험 탭 클릭에 즉시 동기화가 배선되고 1.5초 쿨다운이 있다', () => {
  assert.ok(studentHtml.includes('const VB_IMMEDIATE_SYNC_COOLDOWN_MS = 1500;'));
  assert.ok(studentHtml.includes("window.addEventListener('focus', () => {"));
  assert.ok(studentHtml.includes("vbRequestImmediateSync('window-focus')"));
  assert.ok(studentHtml.includes("document.visibilityState === 'visible'"));
  assert.ok(studentHtml.includes("vbRequestImmediateSync('visibility-visible')"));
  const navSrc = sliceBetween(studentHtml, "document.querySelectorAll('[data-nav-tab]').forEach(btn => {", 'document.querySelectorAll(\'[data-jump-grammar]\').forEach(btn => {');
  assert.ok(navSrc.includes("if (tab === 'inbox' && typeof vbRequestImmediateSync === 'function') vbRequestImmediateSync('inbox-tab');"));
  const mobileNavSrc = sliceBetween(studentHtml, "mobileNav.addEventListener('click', (e) => {", 'saveState();\n          render();\n        });');
  assert.ok(mobileNavSrc.includes("tabId === 'inbox'"));
  assert.ok(mobileNavSrc.includes("vbRequestImmediateSync('inbox-tab')"));
  // 앱 부팅·로그인 직후 동기화는 유지
  assert.ok(studentHtml.includes('pullAutoSync(true);'));
  assert.ok(studentHtml.includes('pullAutoSync(false);'));
});

test('v11.7.2: 받은 시험 상태 칩 클릭 이벤트가 state.inboxFilter를 갱신한다', () => {
  assert.ok(studentHtml.includes("document.querySelectorAll('[data-inbox-filter]').forEach(btn => {"));
  assert.ok(studentHtml.includes("state.inboxFilter = (f === 'pending' || f === 'completed') ? f : 'all';"));
  assert.ok(studentHtml.includes("inboxFilter: 'all'"));
});

// ---------------------------------------------------------------------------
// 5. 버전 · 문서 일관성
// ---------------------------------------------------------------------------
test('v11.7.2: 버전·서비스워커·문서가 일관되게 갱신됐다', () => {
  assert.equal(pkg.version, '11.8.5');
  assert.ok(pkg.scripts['test:unit'].includes('tests/unit/v1172_student_inbox_sync.test.mjs'));
  assert.ok(read('tutor/sw.js').includes("const CACHE_NAME = 'vocabridge-tutor-v11-8-4';"));
  assert.ok(read('student/sw.js').includes("const CACHE_NAME = 'vocabridge-student-v11-8-4';"));
  assert.ok(rootHtml.includes('<footer>VocaBridge v11.8.5</footer>'));
  assert.ok(readme.startsWith('# VocaBridge v11.8.5'));
  assert.ok(gemini.includes('v11.8.3'));
});
