const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('@playwright/test')); }
// v10.2 소셜 로그인 모의 검증: 실제 Google/카카오 대신 가짜 Supabase 응답으로 PKCE 왕복·로그아웃·오류 복귀를 확인한다.
// usage: npm run build && node tests/e2e/social_login_mock.cjs dist [screenshot_dir]
const DIST = path.resolve(process.argv[2] || 'dist'); const OUT = process.argv[3] || '';
const SB = 'https://hvhnapepzrtnpxwvbmat.supabase.co';
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
  const results = [];
  for (const [app, provider, viewport] of [['student', 'google', { width: 390, height: 844 }], ['tutor', 'google', { width: 1280, height: 860 }]]) {
    const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    let challenge = null, tokenBody = null, authorizeUrl = null, logoutCalled = false;
    await ctx.route('https://app.test/**', async (route) => {
      let p = new URL(route.request().url()).pathname;
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DIST, p);
      if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
      route.fulfill({ status: 200, headers: { 'content-type': types[path.extname(f)] || 'application/octet-stream' }, body: fs.readFileSync(f) });
    });
    await ctx.route(SB + '/**', async (route) => {
      const req = route.request(); const u = new URL(req.url());
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (u.pathname === '/auth/v1/authorize') {
        authorizeUrl = u; challenge = u.searchParams.get('code_challenge');
        const target = u.searchParams.get('redirect_to') + '?code=test-auth-code-123';
        return route.fulfill({ status: 200, headers: { 'content-type': 'text/html' }, body: `<script>location.replace(${JSON.stringify(target)})</script>` });
      }
      if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'pkce') {
        tokenBody = JSON.parse(req.postData());
        const ok = crypto.createHash('sha256').update(tokenBody.code_verifier).digest('base64url') === challenge && tokenBody.auth_code === 'test-auth-code-123';
        if (!ok) return route.fulfill({ status: 400, headers: cors, body: JSON.stringify({ error_description: 'code verifier mismatch' }) });
        const user = provider === 'kakao'
          ? { id: '11111111-1111-1111-1111-111111111111', app_metadata: { provider: 'kakao' }, user_metadata: { nickname: '카카오학생' } }
          : { id: '22222222-2222-2222-2222-222222222222', email: 'teacher@gmail.com', app_metadata: { provider: 'google' }, user_metadata: { full_name: 'T' } };
        return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 3600, user }) });
      }
      if (u.pathname === '/auth/v1/logout') { logoutCalled = true; return route.fulfill({ status: 204, headers: cors }); }
      if (u.pathname.startsWith('/rest/v1/profiles')) return route.fulfill({ status: 200, headers: cors, body: JSON.stringify([{ role: app === 'tutor' ? 'student' : 'student' }]) });
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });
    await page.goto(`https://app.test/${app}/`);
    await page.waitForTimeout(1200);
    const hadOnboarding = await page.evaluate(() => { const b = document.getElementById('vb-ob-skip'); if (b) { b.click(); return true; } return false; });
    await page.evaluate(() => document.getElementById('btn-open-sync-modal').click());
    await page.waitForTimeout(400);
    if (OUT) await page.screenshot({ path: path.join(OUT, `${app}-login-modal.png`) });
    // v11.4: 로그인 전 이용약관·개인정보 동의 게이트를 먼저 통과한다.
    await page.click(`#btn-oauth-${provider}`);
    await page.waitForTimeout(400);
    if (await page.isVisible('#vb-consent-overlay')) {
      await page.check('#vb-consent-terms');
      await page.check('input[name="vb-consent-age"][value="over14"]');
      await Promise.all([page.waitForURL(/code=|\/(tutor|student)\/$/, { timeout: 10000 }).catch(() => {}), page.click('#vb-consent-agree')]);
    } else {
      await page.waitForURL(/code=|\/(tutor|student)\/$/, { timeout: 10000 }).catch(() => {});
    }
    await page.waitForTimeout(2500);
    const label = await page.textContent('#sync-auth-user').catch(() => '');
    const url = page.url();
    const toast = await page.evaluate(() => Array.from(document.querySelectorAll('[id*=toast], .toast')).map((e) => e.textContent.trim()).join(' | ')).catch(() => '');
    await page.evaluate(() => document.getElementById('btn-open-sync-modal').click());
    await page.waitForTimeout(300);
    if (OUT) await page.screenshot({ path: path.join(OUT, `${app}-after-login.png`) });
    await page.evaluate(() => document.getElementById('btn-auth-logout').click());
    await page.waitForTimeout(500);
    const labelAfterLogout = await page.textContent('#sync-auth-user').catch(() => '');
    // error path
    await page.goto(`https://app.test/${app}/?error=server_error&error_description=Unsupported+provider%3A+provider+is+not+enabled`);
    await page.waitForTimeout(1500);
    const errUrl = page.url();
    results.push({ app, provider, hadOnboarding, pkce: Boolean(challenge) && authorizeUrl.searchParams.get('code_challenge_method') === 's256', redirectTo: authorizeUrl && authorizeUrl.searchParams.get('redirect_to'), tokenExchanged: Boolean(tokenBody), label, url, toast: toast.slice(0, 200), logoutCalled, labelAfterLogout, errUrl, errors: errors.filter((e) => e.startsWith('pageerror')) });
    await ctx.close();
  }
  await browser.close();
  let fail = 0;
  for (const r of results) {
    const checks = {
      'PKCE(S256)로 로그인 시작': r.pkce,
      '코드 → 세션 교환': r.tokenExchanged,
      '로그인 표시': /^로그인됨: /.test(r.label || ''),
      '주소에서 code 제거': !/[?&]code=/.test(r.url),
      '로그아웃 시 서버 세션 종료': r.logoutCalled && r.labelAfterLogout === '미로그인',
      '오류 복귀 주소 정리': !/error=/.test(r.errUrl),
      '페이지 오류 없음': r.errors.length === 0
    };
    for (const [k, v] of Object.entries(checks)) { console.log(`${v ? 'ok  ' : 'FAIL'} ${r.app}/${r.provider}: ${k}`); if (!v) fail += 1; }
    if (r.errors.length) console.log(r.errors.join('\n'));
  }
  if (fail) process.exit(1);
  console.log('social login mock checks passed');
})();
