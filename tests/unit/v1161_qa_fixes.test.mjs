// VocaBridge v11.6.1 — QA 결함 M1~M4 · L1~L7 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VB_ROLE_RESOLVE_TIMEOUT_MS,
  vbRoleResolveSession,
  vbRoleMergeSession
} from '../../shared/login-role.mjs';
import {
  VB_LEGAL_CONSENT_KEY,
  vbLegalSaveConsent,
  vbLegalLoadConsent,
  vbLegalConsentNeedsSync,
  vbLegalSyncConsentIfNeeded
} from '../../shared/legal-ui.mjs';
import { vbAccountCardModel } from '../../shared/social-auth.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../..');

const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const rootHtml = read('index.html');
const tutorHtml = read('tutor/index.html');
const studentHtml = read('student/index.html');
const buildScript = read('scripts/build.mjs');
const loginRoleSrc = read('shared/login-role.mjs');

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

function relLuminance(hex) {
  const h = String(hex).replace('#', '');
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  ));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrastRatio(a, b) {
  const la = relLuminance(a);
  const lb = relLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// ---------- M2: resolve_login_role 타임아웃 ----------

test('M2: vbRoleResolveSession 은 6초 시간 상한(AbortController)을 두고, 무응답이면 status 0 으로 끝난다', async () => {
  assert.equal(VB_ROLE_RESOLVE_TIMEOUT_MS, 6000);
  assert.ok(loginRoleSrc.includes('AbortController'));
  assert.ok(loginRoleSrc.includes('export const VB_ROLE_RESOLVE_TIMEOUT_MS = 6000;'));
  const origFetch = globalThis.fetch;
  try {
    // 1) signal 을 존중하는 fetch (브라우저와 같은 동작)
    let sawSignal = false;
    globalThis.fetch = (url, opts) => new Promise((resolve, reject) => {
      if (opts && opts.signal) {
        sawSignal = true;
        opts.signal.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      }
    });
    const t0 = Date.now();
    const timed = await vbRoleResolveSession({ url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'AT', timeoutMs: 40 });
    assert.equal(timed.ok, false);
    assert.equal(timed.status, 0);
    assert.equal(timed.timedOut, true);
    assert.ok(Date.now() - t0 < 2000, 'timeoutMs 보다 훨씬 오래 걸렸음');
    assert.equal(sawSignal, true, 'AbortController signal 이 fetch 에 전달되지 않음');

    // 2) signal 을 무시하는 fetch 구현이어도 예약 거부로 시간 초과가 보장된다.
    globalThis.fetch = () => new Promise(() => {});
    const t1 = Date.now();
    const timed2 = await vbRoleResolveSession({ url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'AT', timeoutMs: 30 });
    assert.equal(timed2.ok, false);
    assert.equal(timed2.status, 0);
    assert.ok(Date.now() - t1 < 2000);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('M2: /tutor/ 가드는 try/finally 로 vb-role-checking 숨김을 반드시 해제하고 실패 시 / 로 보낸다', () => {
  const guard = sliceBetween(tutorHtml, 'async function vbGuardTutorPage()', 'async function vbHandleOAuthCallback()');
  assert.ok(guard.includes('try {'));
  assert.ok(guard.includes('} finally {'));
  assert.ok(guard.includes('vbRevealTutorPage();'));
  assert.ok(guard.includes('res = await vbRoleResolveSession(cfg);'));
  assert.ok(guard.includes('catch (e)'));
  assert.ok(guard.includes("location.replace('/')"));
  // 가드가 서버 오류 안내를 남겨 루트가 표시한다 (L3)
  assert.ok(guard.includes("sessionStorage.setItem('vb_root_notice_v1', notice)"));
  assert.ok(guard.includes('HTTP '));
});

// ---------- M3: 동의 기록 재시도 ----------

test('M3: vbLegalConsentNeedsSync 는 syncedAt 유무·계정 일치로 재전송 여부를 판단한다', () => {
  const conf = { url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'AT', userId: 'u1' };
  assert.equal(vbLegalConsentNeedsSync(conf, null), false);
  assert.equal(vbLegalConsentNeedsSync({}, { agreedAt: 1 }), false);
  assert.equal(vbLegalConsentNeedsSync(conf, { termsVersion: '1.1' }), true, 'syncedAt 없는 기록은 재시도 대상');
  assert.equal(vbLegalConsentNeedsSync(conf, { syncedAt: 123 }), false, 'syncedFor 없는 성공 기록은 전송됨으로 본다');
  assert.equal(vbLegalConsentNeedsSync(conf, { syncedAt: 123, syncedFor: 'u1' }), false);
  assert.equal(vbLegalConsentNeedsSync(conf, { syncedAt: 123, syncedFor: 'other' }), true, '다른 계정으로 보낸 기록은 다시 보낸다');
});

test('M3: vbLegalSyncConsentIfNeeded 는 미동기화 기록을 한 번 재전송하고 syncedAt 을 기록한다', async () => {
  const origLocalStorage = globalThis.localStorage;
  const origFetch = globalThis.fetch;
  const ls = makeLocalStorage();
  globalThis.localStorage = ls;
  const calls = [];
  try {
    vbLegalSaveConsent({ ageOver14: true });
    const before = JSON.parse(ls.getItem(VB_LEGAL_CONSENT_KEY));
    assert.equal(before.syncedAt, undefined);
    globalThis.fetch = async (url, opts) => {
      calls.push({ url: String(url), body: opts && opts.body });
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    };
    const conf = { url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'AT', userId: 'u-123' };
    const r1 = await vbLegalSyncConsentIfNeeded(conf);
    assert.equal(r1.ok, true);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].url.endsWith('/rest/v1/rpc/record_consent'));
    const after = vbLegalLoadConsent();
    assert.ok(after.syncedAt > 0, '성공 시 syncedAt 이 기록되어야 함');
    assert.equal(after.syncedFor, 'u-123');
    // 이미 동기화된 기록은 다시 보내지 않는다.
    const r2 = await vbLegalSyncConsentIfNeeded(conf);
    assert.equal(r2.skipped, true);
    assert.equal(calls.length, 1);
    // 다른 계정으로 바뀌면 다시 보낸다.
    const r3 = await vbLegalSyncConsentIfNeeded(Object.assign({}, conf, { userId: 'u-456' }));
    assert.equal(r3.ok, true);
    assert.equal(calls.length, 2);
  } finally {
    globalThis.fetch = origFetch;
    if (origLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = origLocalStorage;
  }
});

test('M3: 학생·교사 앱 부팅 경로가 미동기화 동의 기록 재시도를 호출한다', () => {
  assert.ok(studentHtml.includes('function vbLegalSyncConsentIfNeeded('));
  assert.ok(tutorHtml.includes('function vbLegalSyncConsentIfNeeded('));
  const studentBoot = sliceBetween(studentHtml, '// Initial boot', '// Safe PWA Service Worker Registration');
  assert.ok(studentBoot.includes("if (r.ok && typeof vbLegalSyncConsentIfNeeded === 'function') vbLegalSyncConsentIfNeeded();"));
  const guard = sliceBetween(tutorHtml, 'async function vbGuardTutorPage()', 'async function vbHandleOAuthCallback()');
  assert.ok(guard.includes("if (typeof vbLegalSyncConsentIfNeeded === 'function') vbLegalSyncConsentIfNeeded();"));
  // 루트의 best-effort 유지: 앱에서 재시도한다는 주석과 동작이 일치한다.
  assert.ok(rootHtml.includes('Promise.race([') && rootHtml.includes('setTimeout(resolve, 1500)'));
});

// ---------- M4: 계정 역할 정규화 ----------

test('M4: vbRoleMergeSession 은 저장소에 역할을 대상 역할로 정규화해 기록한다', () => {
  const origLocalStorage = globalThis.localStorage;
  globalThis.localStorage = makeLocalStorage();
  try {
    vbRoleMergeSession('student', { email: 'a@b.c', accessToken: 'AT', role: 'tutor' });
    const saved = JSON.parse(globalThis.localStorage.getItem('vocabridge_student_v2'));
    assert.equal(saved.cloudSync.role, 'student');
    assert.equal(saved.cloudSync.email, 'a@b.c');
    vbRoleMergeSession('tutor', { email: 't@b.c', accessToken: 'AT2' });
    const savedTutor = JSON.parse(globalThis.localStorage.getItem('vocabridge_tutor_v2'));
    assert.equal(savedTutor.cloudSync.role, 'tutor');
  } finally {
    if (origLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = origLocalStorage;
  }
});

test('M4: 학생으로 확정되는 가드·부팅 경로가 cloudSync.role 을 student 로 정규화한다', () => {
  const guard = sliceBetween(tutorHtml, 'async function vbGuardTutorPage()', 'async function vbHandleOAuthCallback()');
  assert.ok(guard.includes("state.cloudSync.role = 'student';"));
  assert.ok(guard.includes("vbRoleMergeSession('student', state.cloudSync);"));
  const studentBoot = sliceBetween(studentHtml, '// Initial boot', '// Safe PWA Service Worker Registration');
  assert.ok(studentBoot.includes("if (r.ok && r.role === 'student' && state.cloudSync.role !== 'student')"));
  assert.ok(studentBoot.includes("state.cloudSync.role = 'student';"));
  // 계정 카드 모델: student 역할이면 '학생'으로 표시되고, tutor 로 남아 있으면 '교사'가 된다(회귀 방지).
  const card = vbAccountCardModel({ email: 'a@b.c', accessToken: 'AT', authProvider: 'google', role: 'student' });
  assert.equal(card.sub, 'Google 계정 · 학생');
  assert.equal(vbAccountCardModel({ email: 'a@b.c', accessToken: 'AT', authProvider: 'google', role: 'tutor' }).sub, 'Google 계정 · 교사');
});

// ---------- M1: 교사 동기화 허브 첫 로드 ----------

test('M1: vbRefreshConnectHub 가 서버 명단을 아직 불러오지 않았으면 vbRosterRefresh(true) 를 호출한다', () => {
  const hub = sliceBetween(tutorHtml, 'function vbEnsureRosterForHub()', 'function vbRenderHubDynamicLists()');
  assert.ok(hub.includes('vbRosterRefresh(true)'));
  assert.ok(hub.includes('vbRoster.loadedAt') && hub.includes('vbRoster.loading'));
  assert.ok(hub.includes('isCloudAuthenticated()'));
  assert.ok(hub.includes('vbRefreshConnectHub()'), '로스터를 불러온 뒤 허브를 다시 그려야 함');
  const refresh = sliceBetween(tutorHtml, 'function vbRefreshConnectHub()', 'function vbRenderHubDynamicLists()');
  assert.ok(refresh.includes('vbEnsureRosterForHub();'), '허브 갱신 시 로스터 자동 로딩 호출이 없음');
  const guard = sliceBetween(tutorHtml, 'async function vbGuardTutorPage()', 'async function vbHandleOAuthCallback()');
  assert.ok(guard.includes('vbRefreshConnectHub();'), '교사 부팅(가드 통과) 때 허브를 갱신해야 함');
});

// ---------- L1: 루트 다크 모드 CSS ----------

test('L1: 루트 다크 모드 규칙이 공용 CSS 뒤에 있어 Google 버튼·안내문에 적용된다', () => {
  const sharedGoogleIdx = rootHtml.indexOf('.vb-oauth-google { background: #fff; color: #1f1f1f;');
  const sharedNoteIdx = rootHtml.indexOf('.vb-oauth-note { font-size: 13px; color: #5F6672;');
  const darkBlockIdx = rootHtml.lastIndexOf('@media (prefers-color-scheme: dark) {\n      .vb-oauth-google { background: #131314;');
  assert.ok(sharedGoogleIdx > 0 && sharedNoteIdx > 0);
  assert.ok(darkBlockIdx > sharedGoogleIdx, '다크 규칙이 공용 .vb-oauth-google 규칙보다 뒤에 있어야 함');
  assert.ok(darkBlockIdx > sharedNoteIdx, '다크 규칙이 공용 .vb-oauth-note 규칙보다 뒤에 있어야 함');
  const darkBlock = rootHtml.slice(darkBlockIdx, rootHtml.indexOf('}', rootHtml.indexOf('.vb-root-status.is-error', darkBlockIdx)) + 1);
  assert.ok(darkBlock.includes('.vb-oauth-google:hover'));
  assert.ok(darkBlock.includes('.vb-oauth-note, .vb-root-age-note, .vb-root-status { color: #9CA2AC; }'));
  // 대비: 다크 카드(#171a20) 위 #9CA2AC ≥ 4.5:1, 다크 Google 버튼(#131314/#e3e3e3) ≥ 4.5:1
  assert.ok(contrastRatio('#9CA2AC', '#171a20') >= 4.5, '다크 안내문 대비 부족');
  assert.ok(contrastRatio('#e3e3e3', '#131314') >= 4.5, '다크 Google 버튼 대비 부족');
});

// ---------- L2: pageshow busy 가드 ----------

test('L2: 루트 pageshow 핸들러는 bfcache 복귀이고 역할 확인 중이 아닐 때만 busy 를 푼다', () => {
  assert.ok(rootHtml.includes('var checkingRole = false;'));
  assert.ok(rootHtml.includes("window.addEventListener('pageshow', function (ev) {\n        if (!ev || !ev.persisted || checkingRole) return;\n        setBusy(false);"));
  assert.ok(rootHtml.includes('checkingRole = true;'));
});

// ---------- L3: 서버 오류 안내 ----------

test('L3: 루트와 교사 가드가 서버 오류(5xx 등) 시 구체적인 안내를 표시한다', () => {
  assert.ok(rootHtml.includes("서버가 로그인 상태를 확인하지 못했어요(HTTP ' + res.status + ')"));
  assert.ok(rootHtml.includes("sessionStorage.getItem('vb_root_notice_v1')"));
  assert.ok(tutorHtml.includes("'서버 오류(HTTP ' + res.status + ')로 선생님 권한을 확인하지 못했어요"));
});

// ---------- L4: 모바일 터치 타깃 ----------

test('L4: 루트·약관·학생·교사 모바일 터치 타깃이 44px 로 넓혀졌다', () => {
  assert.ok(rootHtml.includes('@media (max-width: 640px) {\n      .vb-root-links a { display: inline-flex; align-items: center; justify-content: center; min-height: 44px;'));
  assert.ok(buildScript.includes('header.top a { display:inline-flex; align-items:center; min-height:44px;'));
  assert.ok(buildScript.includes('nav.tabs a { display:inline-flex; align-items:center; justify-content:center; min-height:44px;'));
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes('.vb-cue-seg button, .vb-queue-chips button { min-height: 44px;'), `${name}: 칩 터치 높이 보강 없음`);
    assert.ok(html.includes('summary.vb-code-summary { min-height: 44px;'), `${name}: 코드 안내 펼침 높이 보강 없음`);
    // 펼침 줄을 포함한 모든 조작 요소의 기본 높이
    assert.ok(/:where\(button,summary,select,input[^{]*\{min-height:44px\}/.test(html), `${name}: 기본 터치 높이 없음`);
  }
});

// ---------- L5: 온보딩 Esc ----------

test('L5: 학생 온보딩 모달이 Escape 키로 닫힌다', () => {
  const ob = sliceBetween(studentHtml, 'function initVocaBridgeOnboarding()', '// VocaBridge v8.6: 홈 화면 바로가기');
  assert.ok(ob.includes("if (e.key === 'Escape')"));
  assert.ok(ob.includes("document.addEventListener('keydown', obKeyHandler)"));
  assert.ok(ob.includes("document.removeEventListener('keydown', obKeyHandler)"));
});

// ---------- L6: 모바일 마감 기한 입력 ----------

test('L6: 시험 요청 모달 마감 기한 입력이 모바일에서 한 줄 전체 폭을 쓴다', () => {
  const modal = sliceBetween(tutorHtml, 'id="assign-modal"', 'id="confirm-modal"');
  assert.ok(modal.includes('grid grid-cols-2 sm:grid-cols-3 gap-2.5'));
  assert.ok(modal.includes('class="col-span-2 sm:col-span-1"'));
  assert.ok(modal.includes('id="af-due" type="date" class="w-full min-w-0 px-3 py-2 text-sm'));
});

// ---------- L7: PKCE 없는 ?code= 정리 ----------

test('L7: PKCE 기록 없는 ?code=...&state=... 진입 시 주소창에서 OAuth 파라미터를 지운다', () => {
  const rootHandler = sliceBetween(rootHtml, 'async function handleOAuthReturn()', 'async function redirectIfSignedIn()');
  const rootNoPkce = sliceBetween(rootHandler, "if (oauthRet.kind === 'code' && !rec) {", 'return false;');
  assert.ok(rootNoPkce.includes("history.replaceState(history.state, '', vbStripOAuthParams(location))"));
  assert.ok(rootNoPkce.includes("new URLSearchParams(String(location.search || '').replace(/^\\?/, ''))"));
  // tutor/student 콜백도 같은 정리를 한다.
  const tutorCb = sliceBetween(tutorHtml, 'async function vbHandleOAuthCallback()', '} catch (e) {\n        console.warn(\'[VocaBridge OAuth]\'');
  const tutorNoPkce = sliceBetween(tutorCb, 'if (ret.kind === \'code\' && !rec) {', 'return;');
  assert.ok(tutorNoPkce.includes('vbStripOAuthParams(location)'));
  const studentCb = sliceBetween(studentHtml, 'async function vbHandleOAuthCallback()', 'if (VB_HUB_ROLE === \'student\' && pendingCode)');
  const studentNoPkce = sliceBetween(studentCb, 'if (ret.kind === \'code\' && !rec) {', 'return;');
  assert.ok(studentNoPkce.includes('vbStripOAuthParams(location)'));
});
