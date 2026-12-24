const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('@playwright/test')); }
// v11.6 통합 로그인 모의 검증: 실제 Google 대신 가짜 Supabase 응답으로
//  - 루트(/) 통합 로그인 + 약관 동의 게이트 → resolve_login_role 결과에 따른 /student/ · /tutor/ 자동 분기
//  - ?invite=CODE 가 / 와 /student/ 어디로 들어와도 로그인 후 link_student_by_invite_code 로 자동 연결되는지
//  - /tutor/ 가드: 세션 없음 → /, 비허가 계정(student) → /student/, 승인된 tutor → 통과
//  - PKCE(S256)·로그아웃·오류 복귀 정리
// usage: npm run build && node tests/e2e/social_login_mock.cjs dist [screenshot_dir]
const DIST = path.resolve(process.argv[2] || 'dist'); const OUT = process.argv[3] || '';
const SB = 'https://hvhnapepzrtnpxwvbmat.supabase.co';
const APP = 'https://app.test';
const KEY = 'sb_publishable_Wc2PCYR48NijArvoCWF2YQ_SiO1LCUC';
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const users = {
  student: { id: '22222222-2222-2222-2222-222222222222', email: 'student@gmail.com', app_metadata: { provider: 'google' }, user_metadata: { full_name: '학생' } },
  tutor: { id: '11111111-1111-1111-1111-111111111111', email: 'teacher@gmail.com', app_metadata: { provider: 'google' }, user_metadata: { full_name: '선생님' } }
};

function sess(role) {
  return {
    url: SB, anonKey: KEY, email: users[role].email, userId: users[role].id,
    authProvider: 'google', role, accessToken: 'AT-' + role, refreshToken: 'RT-' + role,
    expiresAt: Date.now() + 3600 * 1000, lastSync: ''
  };
}

/** 한 시나리오용 컨텍스트 + 라우터. roleForToken(token) 이 resolve_login_role 응답을 결정한다. */
async function makeCtx(browser, { viewport = { width: 390, height: 844 } } = {}) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const state = {
    errors: [], consoleErrors: [], challenge: null, authorizeUrl: null, tokenBody: null,
    logoutCalled: false, linkBodies: [], consentBodies: [], resolveCalls: 0, recordLinkOk: true
  };
  await ctx.route(APP + '/**', async (route) => {
    const u = new URL(route.request().url());
    let p = u.pathname;
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, headers: { 'content-type': types[path.extname(f)] || 'application/octet-stream' }, body: fs.readFileSync(f) });
  });
  // 외부 CDN 은 테스트에서 막아 빠르게 진행한다.
  await ctx.route(/^https:\/\/(?!app\.test|hvhnapepzrtnpxwvbmat\.supabase\.co).*/, (route) => route.abort());
  await ctx.route(SB + '/**', async (route) => {
    const req = route.request(); const u = new URL(req.url());
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const auth = (req.headers()['authorization'] || '').replace(/^Bearer\s+/i, '');
    if (u.pathname === '/auth/v1/authorize') {
      state.authorizeUrl = u; state.challenge = u.searchParams.get('code_challenge');
      const redirectTo = u.searchParams.get('redirect_to') || (APP + '/');
      const target = redirectTo + (redirectTo.includes('?') ? '&' : '?') + 'code=test-auth-code-123';
      return route.fulfill({ status: 200, headers: { 'content-type': 'text/html' }, body: `<script>location.replace(${JSON.stringify(target)})</script>` });
    }
    if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'pkce') {
      state.tokenBody = JSON.parse(req.postData());
      const ok = crypto.createHash('sha256').update(state.tokenBody.code_verifier).digest('base64url') === state.challenge && state.tokenBody.auth_code === 'test-auth-code-123';
      if (!ok) return route.fulfill({ status: 400, headers: cors, body: JSON.stringify({ error_description: 'code verifier mismatch' }) });
      const role = state.nextRole || 'student';
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ access_token: 'AT-' + role, refresh_token: 'RT-' + role, expires_in: 3600, user: users[role] }) });
    }
    if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'refresh_token') {
      return route.fulfill({ status: 400, headers: cors, body: JSON.stringify({ error_description: 'refresh not expected' }) });
    }
    if (u.pathname === '/auth/v1/user') {
      const role = auth === 'AT-tutor' ? 'tutor' : 'student';
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify(users[role]) });
    }
    if (u.pathname === '/auth/v1/logout') { state.logoutCalled = true; return route.fulfill({ status: 204, headers: cors }); }
    if (u.pathname === '/rest/v1/rpc/resolve_login_role') {
      state.resolveCalls += 1;
      const role = auth === 'AT-tutor' ? 'tutor' : auth === 'AT-student' ? 'student' : '';
      if (!role) return route.fulfill({ status: 401, headers: cors, body: JSON.stringify({ message: 'Authentication required' }) });
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ ok: true, role, email: users[role].email }) });
    }
    if (u.pathname === '/rest/v1/rpc/link_student_by_invite_code') {
      const body = JSON.parse(req.postData() || '{}');
      state.linkBodies.push(body);
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify(state.recordLinkOk ? { ok: true } : { ok: false, error: 'invalid_code' }) });
    }
    if (u.pathname === '/rest/v1/rpc/record_consent') {
      state.consentBodies.push(JSON.parse(req.postData() || '{}'));
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ ok: true }) });
    }
    if (u.pathname.startsWith('/rest/v1/profiles')) return route.fulfill({ status: 200, headers: cors, body: JSON.stringify([{ role: auth === 'AT-tutor' ? 'tutor' : 'student' }]) });
    return route.fulfill({ status: 200, headers: cors, body: '[]' });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => state.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') state.consoleErrors.push(m.text().slice(0, 160)); });
  return { ctx, page, state };
}

async function gotoSoft(page, url, wait = 1400) {
  try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 }); } catch (e) { /* 리다이렉트로 중단될 수 있음 */ }
  await page.waitForTimeout(wait);
}

async function passConsent(page) {
  await page.waitForSelector('#vb-consent-overlay', { state: 'visible', timeout: 5000 });
  await page.check('#vb-consent-terms');
  await page.check('input[name="vb-consent-age"][value="over14"]');
  await page.click('#vb-consent-agree');
}

function seedScript(storageRole, sessionRole, extra) {
  // storageRole 앱의 저장소에 sessionRole 토큰(모의 서버가 역할을 판정하는 기준)을 심는다.
  const obj = Object.assign({}, extra || {}, { cloudSync: sess(sessionRole || storageRole) });
  // 같은 탭에서 리다이렉트된 뒤 다시 심지 않도록 한 번만 실행한다.
  return `try { if (!sessionStorage.getItem('vb_test_seeded')) { localStorage.setItem('vocabridge_${storageRole}_v2', ${JSON.stringify(JSON.stringify(obj))}); sessionStorage.setItem('vb_test_seeded', '1'); } } catch (e) {}`;
}

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const results = [];

  // ---------- 1. 루트 통합 로그인: 학생 계정 → /student/ ----------
  {
    const { ctx, page, state } = await makeCtx(browser);
    state.nextRole = 'student';
    await gotoSoft(page, APP + '/');
    const ui = await page.evaluate(() => ({
      google: !!document.getElementById('btn-oauth-google'),
      googleText: (document.getElementById('btn-oauth-google') || {}).textContent.trim(),
      twoCards: /학생으로 시작|선생님으로 시작/.test(document.body.innerText),
      studentHref: !!document.querySelector('a[href="student/"]'),
      tutorHref: !!document.querySelector('a[href="tutor/"]'),
      legalLink: !!document.querySelector('a[href="legal/"]'),
      version: (document.querySelector('footer') || {}).textContent.trim(),
      status: (document.getElementById('vb-root-status') || {}).textContent.trim()
    }));
    if (OUT) await page.screenshot({ path: path.join(OUT, 'v116-root-login.png') });
    await page.click('#btn-oauth-google');
    await page.waitForTimeout(300);
    const consentShown = await page.isVisible('#vb-consent-overlay');
    await page.check('#vb-consent-terms');
    await page.check('input[name="vb-consent-age"][value="over14"]');
    await page.click('#vb-consent-agree');
    await page.waitForURL(/\/student\/$/, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const url = page.url();
    await page.evaluate(() => { const b = document.getElementById('vb-ob-skip'); if (b) b.click(); });
    const stored = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('vocabridge_student_v2') || '{}').cloudSync || null; } catch (e) { return null; } });
    const tutorStored = await page.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vocabridge_tutor_v2') || '{}').cloudSync || {}).accessToken || ''; } catch (e) { return ''; } });
    await page.evaluate(() => { const b = document.getElementById('btn-open-sync-modal'); if (b) b.click(); });
    await page.waitForTimeout(350);
    const label = await page.textContent('#sync-auth-user').catch(() => '');
    if (OUT) await page.screenshot({ path: path.join(OUT, 'v116-student-after-login.png') });
    await page.evaluate(() => document.getElementById('btn-auth-logout').click());
    await page.evaluate(() => document.getElementById('confirm-ok-btn').click());
    await page.waitForTimeout(700);
    const labelAfterLogout = await page.textContent('#sync-auth-user').catch(() => '');
    results.push({
      name: 'root-login-student', ui, consentShown,
      pkce: Boolean(state.challenge) && state.authorizeUrl.searchParams.get('code_challenge_method') === 's256',
      redirectTo: state.authorizeUrl && state.authorizeUrl.searchParams.get('redirect_to'),
      tokenExchanged: Boolean(state.tokenBody), resolveCalls: state.resolveCalls,
      consentRecorded: state.consentBodies.length > 0,
      url, storedRole: stored && stored.role, storedEmail: stored && stored.email, tutorTokenLeft: tutorStored,
      label, labelAfterLogout, logoutCalled: state.logoutCalled,
      pageErrors: state.errors
    });
    await ctx.close();
  }

  // ---------- 2. 루트 통합 로그인: 승인된 선생님 계정 → /tutor/ ----------
  {
    const { ctx, page, state } = await makeCtx(browser, { viewport: { width: 1280, height: 860 } });
    state.nextRole = 'tutor';
    await gotoSoft(page, APP + '/');
    await page.click('#btn-oauth-google');
    await passConsent(page);
    await page.waitForURL(/\/tutor\/$/, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1600);
    const url = page.url();
    const info = await page.evaluate(() => ({
      hidden: document.documentElement.classList.contains('vb-role-checking'),
      bodyVisible: getComputedStyle(document.body).visibility !== 'hidden',
      hasTutorUi: !!document.getElementById('app-main') && (document.getElementById('app-main').innerText.length > 0),
      selfOnboardText: /선생님으로 시작하기|인증 신청/.test(document.body.innerText),
      storedTutorRole: (() => { try { return (JSON.parse(localStorage.getItem('vocabridge_tutor_v2') || '{}').cloudSync || {}).role || ''; } catch (e) { return ''; } })(),
      studentTokenLeft: (() => { try { return (JSON.parse(localStorage.getItem('vocabridge_student_v2') || '{}').cloudSync || {}).accessToken || ''; } catch (e) { return ''; } })()
    }));
    if (OUT) await page.screenshot({ path: path.join(OUT, 'v116-tutor-after-login.png') });
    // 로그아웃하면 통합 로그인(/)으로 돌아간다
    await page.evaluate(() => document.getElementById('btn-open-sync-modal').click());
    await page.waitForTimeout(300);
    await page.evaluate(() => document.getElementById('btn-auth-logout').click());
    await page.evaluate(() => document.getElementById('confirm-ok-btn').click());
    await page.waitForTimeout(900);
    const urlAfterLogout = page.url();
    results.push({ name: 'root-login-tutor', url, info, urlAfterLogout, logoutCalled: state.logoutCalled, resolveCalls: state.resolveCalls, pageErrors: state.errors });
    await ctx.close();
  }

  // ---------- 3. 루트 /?invite=CODE → 로그인 후 학생 모드에서 자동 연결 ----------
  {
    const { ctx, page, state } = await makeCtx(browser);
    state.nextRole = 'student';
    await gotoSoft(page, APP + '/?invite=ABC123DEF456');
    const bannerShown = await page.isVisible('#vb-root-invite');
    const cleanUrl = page.url();
    await page.click('#btn-oauth-google');
    await passConsent(page);
    await page.waitForURL(/\/student\//, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1500);
    results.push({
      name: 'root-invite', bannerShown, cleanUrl, finalUrl: page.url(),
      linkBodies: state.linkBodies, resolveCalls: state.resolveCalls,
      pendingStored: await page.evaluate(() => sessionStorage.getItem('vb_pending_invite_v1') || ''),
      pageErrors: state.errors
    });
    await ctx.close();
  }

  // ---------- 4. /student/?invite=CODE (미로그인) → 로그인 직후 자동 연결 ----------
  {
    const { ctx, page, state } = await makeCtx(browser);
    state.nextRole = 'student';
    await gotoSoft(page, APP + '/student/?invite=ABC123DEF456', 1800);
    const modalOpen = await page.evaluate(() => { const m = document.getElementById('sync-modal'); return !!m && !m.classList.contains('hidden'); });
    const pendingBanner = await page.isVisible('#hub-pending-invite-banner').catch(() => false);
    await page.click('#btn-oauth-google');
    await page.waitForTimeout(300);
    if (await page.isVisible('#vb-consent-overlay')) {
      await page.check('#vb-consent-terms');
      await page.check('input[name="vb-consent-age"][value="over14"]');
      await page.click('#vb-consent-agree');
    }
    await page.waitForURL(/code=|\/student\/$/, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(2200);
    results.push({ name: 'student-invite', modalOpen, pendingBanner, url: page.url(), linkBodies: state.linkBodies, resolveCalls: state.resolveCalls, pageErrors: state.errors });
    await ctx.close();
  }

  // ---------- 5. /tutor/ 가드 ----------
  {
    // 5a: 세션 없음 → /
    const a = await makeCtx(browser);
    await gotoSoft(a.page, APP + '/tutor/', 1200);
    const noSessionUrl = a.page.url();
    const loginShown = await a.page.evaluate(() => !!document.getElementById('btn-oauth-google'));
    results.push({ name: 'guard-no-session', url: noSessionUrl, loginShown, pageErrors: a.state.errors });
    await a.ctx.close();
    // 5b: 비허가(학생) 세션 → /student/
    const b = await makeCtx(browser);
    await b.ctx.addInitScript(seedScript('tutor', 'student'));
    await gotoSoft(b.page, APP + '/tutor/', 1800);
    results.push({ name: 'guard-unapproved', url: b.page.url(), tutorTokenLeft: await b.page.evaluate(() => (JSON.parse(localStorage.getItem('vocabridge_tutor_v2') || '{}').cloudSync || {}).accessToken || ''), studentToken: await b.page.evaluate(() => (JSON.parse(localStorage.getItem('vocabridge_student_v2') || '{}').cloudSync || {}).accessToken || ''), pageErrors: b.state.errors });
    await b.ctx.close();
  }

  // ---------- 6. 오류 복귀 주소 정리 ----------
  {
    const { ctx, page, state } = await makeCtx(browser);
    await gotoSoft(page, APP + '/?error=server_error&error_description=Unsupported+provider%3A+provider+is+not+enabled', 1500);
    results.push({ name: 'oauth-error', url: page.url(), status: await page.textContent('#vb-root-status').catch(() => ''), pageErrors: state.errors });
    await ctx.close();
  }

  await browser.close();

  let fail = 0;
  const check = (cond, label) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}`); if (!cond) fail += 1; };
  const r = Object.fromEntries(results.map((x) => [x.name, x]));

  // 1. 루트 통합 로그인(학생)
  const s = r['root-login-student'];
  check(s.ui.google && /Google로 계속하기/.test(s.ui.googleText), '루트: Google로 계속하기 버튼 하나');
  check(!s.ui.twoCards && !s.ui.studentHref && !s.ui.tutorHref, '루트: 학생/교사 2갈래 진입 제거');
  check(s.ui.legalLink && /VocaBridge v11\.\d+/.test(s.ui.version), '루트: /legal/ 링크와 버전 표기');
  check(s.consentShown, '루트: 로그인 전 약관·개인정보 동의 게이트');
  check(s.pkce && s.redirectTo === APP + '/', '루트: PKCE(S256) 시작 + redirect_to=/');
  check(s.tokenExchanged && s.resolveCalls >= 1, '루트: 코드 → 세션 교환 + resolve_login_role 호출');
  check(s.consentRecorded, '루트: 동의 기록 record_consent 전송');
  check(/\/student\/$/.test(s.url) && s.storedRole === 'student' && s.storedEmail === 'student@gmail.com', '루트: 비허가(학생) 계정 → /student/');
  check(s.tutorTokenLeft === '', '루트: 다른 앱(선생님) 세션 정리');
  check(/^로그인됨: /.test(s.label || ''), '학생 앱: 로그인 상태 표시');
  check(s.logoutCalled && s.labelAfterLogout === '미로그인', '학생 앱: 로그아웃');
  check(s.pageErrors.length === 0, '루트→학생: 페이지 오류 없음');

  // 2. 루트 통합 로그인(선생님)
  const t = r['root-login-tutor'];
  check(/\/tutor\/$/.test(t.url), '루트: 승인된 선생님 계정 → /tutor/');
  check(t.info && !t.info.hidden && t.info.bodyVisible && t.info.hasTutorUi, '선생님 앱: 가드 통과 후 화면 표시');
  check(t.info && !t.info.selfOnboardText, '선생님 앱: 셀프 온보딩/인증 신청 UI 없음');
  check(t.info && t.info.storedTutorRole === 'tutor' && t.info.studentTokenLeft === '', '선생님 앱: tutor 세션 저장 + 학생 세션 정리');
  check(/\/$/.test(t.urlAfterLogout) && t.logoutCalled, '선생님 앱: 로그아웃 → 통합 로그인(/)');
  check(t.pageErrors.length === 0, '루트→선생님: 페이지 오류 없음');

  // 3. 루트 초대 링크
  const i1 = r['root-invite'];
  check(i1.bannerShown && i1.cleanUrl === APP + '/', '루트 ?invite=: 초대 배너 표시 + 주소 정리');
  check(i1.linkBodies.length >= 1 && i1.linkBodies[0].p_invite_code === 'ABC123DEF456', '루트 ?invite=: 로그인 후 link_student_by_invite_code 호출');
  check(/\/student\//.test(i1.finalUrl), '루트 ?invite=: 학생 모드로 이동');
  check(i1.pageErrors.length === 0, '루트 ?invite=: 페이지 오류 없음');

  // 4. 학생 앱 초대 링크
  const i2 = r['student-invite'];
  check(i2.modalOpen && i2.pendingBanner, '학생 ?invite=: 로그인 창 + 초대 도착 배너');
  check(i2.linkBodies.length >= 1 && i2.linkBodies[0].p_invite_code === 'ABC123DEF456', '학생 ?invite=: 로그인 직후 자동 연결 RPC');
  check(i2.pageErrors.length === 0, '학생 ?invite=: 페이지 오류 없음');

  // 5. /tutor/ 가드
  check(r['guard-no-session'].url === APP + '/' && r['guard-no-session'].loginShown, '/tutor/ 가드: 세션 없음 → 통합 로그인(/)');
  check(/\/student\/$/.test(r['guard-unapproved'].url), '/tutor/ 가드: 비허가 계정 → /student/');
  check(r['guard-unapproved'].tutorTokenLeft === '' && r['guard-unapproved'].studentToken === 'AT-student', '/tutor/ 가드: tutor 토큰 제거 + 학생 세션 이전');
  check(r['guard-no-session'].pageErrors.length === 0 && r['guard-unapproved'].pageErrors.length === 0, '/tutor/ 가드: 페이지 오류 없음');

  // 6. 오류 복귀
  const e = r['oauth-error'];
  check(!/error=/.test(e.url), '오류 복귀: 주소에서 error 제거');
  check(Boolean(e.status && e.status.length > 0), '오류 복귀: 안내 문구 표시');
  check(e.pageErrors.length === 0, '오류 복귀: 페이지 오류 없음');

  if (OUT) fs.writeFileSync(path.join(OUT, 'v116-oauth-mock-report.json'), JSON.stringify(results, null, 2));
  if (fail) { console.log(`\n${fail} check(s) failed`); process.exit(1); }
  console.log('v11.6 unified login mock checks passed');
})();
