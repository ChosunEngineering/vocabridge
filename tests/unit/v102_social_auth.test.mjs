import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto, createHash } from 'node:crypto';
import {
  vbPkceVerifier, vbPkceChallenge, vbBuildAuthorizeUrl, vbParseOAuthReturn, vbStripOAuthParams,
  vbOAuthErrorMessage, vbExchangeOAuthCode, vbOAuthDisplayName, vbSessionFromAuth, vbPkceRecordValid, vbNormalizeAuthBase
} from '../../shared/social-auth.mjs';

test('PKCE verifier is 43-char base64url and challenge = S256(verifier)', async () => {
  const v = vbPkceVerifier(webcrypto);
  assert.match(v, /^[A-Za-z0-9_-]{43}$/);
  const c = await vbPkceChallenge(v, webcrypto);
  assert.equal(c, createHash('sha256').update(v).digest('base64url'));
  assert.equal(await vbPkceChallenge(v, {}), null);
});

test('authorize URL: only google/kakao, https only, PKCE params', () => {
  const u = new URL(vbBuildAuthorizeUrl({ baseUrl: 'https://x.supabase.co/', provider: 'kakao', redirectTo: 'https://app.test/student/', codeChallenge: 'abc' }));
  assert.equal(u.pathname, '/auth/v1/authorize');
  assert.equal(u.searchParams.get('provider'), 'kakao');
  assert.equal(u.searchParams.get('redirect_to'), 'https://app.test/student/');
  assert.equal(u.searchParams.get('code_challenge_method'), 's256');
  const implicit = new URL(vbBuildAuthorizeUrl({ baseUrl: 'https://x.supabase.co', provider: 'google', redirectTo: 'r' }));
  assert.equal(implicit.searchParams.has('code_challenge'), false);
  assert.throws(() => vbBuildAuthorizeUrl({ baseUrl: 'https://x.supabase.co', provider: 'github', redirectTo: 'r' }), /UNSUPPORTED/);
  assert.throws(() => vbBuildAuthorizeUrl({ baseUrl: 'http://x.supabase.co', provider: 'google', redirectTo: 'r' }), /INVALID/);
  assert.equal(vbNormalizeAuthBase('javascript:alert(1)'), '');
});

test('parse return: code / implicit token / error / none', () => {
  assert.deepEqual(vbParseOAuthReturn('?code=4b1c2d3e-aaaa-bbbb', ''), { kind: 'code', code: '4b1c2d3e-aaaa-bbbb' });
  const t = vbParseOAuthReturn('', '#access_token=AT&refresh_token=RT&expires_in=60&token_type=bearer');
  assert.equal(t.kind, 'token'); assert.equal(t.accessToken, 'AT'); assert.equal(t.expiresIn, 60);
  const e = vbParseOAuthReturn('?error=server_error&error_description=Unsupported+provider%3A+provider+is+not+enabled', '');
  assert.equal(e.kind, 'error'); assert.match(vbOAuthErrorMessage(e.description, 'kakao'), /카카오 로그인이 아직/);
  assert.equal(vbParseOAuthReturn('?invite=ABC', '').kind, 'none');
  assert.equal(vbParseOAuthReturn('?code=<script>', '').kind, 'none');
});

test('strip OAuth params keeps other query values', () => {
  assert.equal(vbStripOAuthParams({ pathname: '/student/', search: '?code=xyzxyzxyz&invite=AB12', hash: '' }), '/student/?invite=AB12');
  assert.equal(vbStripOAuthParams({ pathname: '/tutor/', search: '', hash: '#access_token=a&refresh_token=b' }), '/tutor/');
  assert.equal(vbStripOAuthParams({ pathname: '/tutor/', search: '', hash: '#study' }), '/tutor/#study');
});

test('error messages cover Kakao email consent, redirect, in-app block, cancel, expiry in plain Korean', () => {
  assert.match(vbOAuthErrorMessage('KOE205 account_email', 'kakao'), /이메일 동의/);
  assert.match(vbOAuthErrorMessage('redirect_uri mismatch', 'google'), /연결 주소|설정 확인/);
  assert.match(vbOAuthErrorMessage('403 disallowed_useragent', 'google'), /다른 브라우저/);
  assert.match(vbOAuthErrorMessage('access_denied', 'google'), /취소/);
  assert.match(vbOAuthErrorMessage('flow state expired', 'kakao'), /다시 한 번/);
  const fallback = vbOAuthErrorMessage('raw internal stack trace xyz', 'google');
  assert.ok(!fallback.includes('xyz') && !/Supabase|Redirect URL/i.test(fallback));
});

test('code exchange posts auth_code + code_verifier and surfaces server errors', async () => {
  let seen;
  const okFetch = async (url, init) => { seen = { url, init }; return { ok: true, status: 200, json: async () => ({ access_token: 'AT', refresh_token: 'RT', expires_in: 3600, user: { id: 'u1' } }) }; };
  const data = await vbExchangeOAuthCode({ fetchFn: okFetch, baseUrl: 'https://x.supabase.co', anonKey: 'k', code: 'c0de1234', verifier: 'v'.repeat(43) });
  assert.equal(data.access_token, 'AT');
  assert.equal(seen.url, 'https://x.supabase.co/auth/v1/token?grant_type=pkce');
  assert.deepEqual(JSON.parse(seen.init.body), { auth_code: 'c0de1234', code_verifier: 'v'.repeat(43) });
  assert.equal(seen.init.headers.apikey, 'k');
  const badFetch = async () => ({ ok: false, status: 400, json: async () => ({ error_description: 'invalid flow state, no valid flow state found' }) });
  await assert.rejects(vbExchangeOAuthCode({ fetchFn: badFetch, baseUrl: 'https://x.supabase.co', anonKey: 'k', code: 'c0de1234', verifier: 'v'.repeat(43) }), /flow state/);
});

test('Kakao user without email gets nickname; session shape', () => {
  assert.equal(vbOAuthDisplayName({ user_metadata: { nickname: '주주' } }), '주주');
  assert.equal(vbOAuthDisplayName({ email: 'a@b.c', user_metadata: { name: 'A' } }), 'a@b.c');
  const s = vbSessionFromAuth({ baseUrl: 'https://x.supabase.co', anonKey: 'k', tokens: { access_token: 'AT', refresh_token: 'RT', expires_in: 10 }, user: { id: 'u1', app_metadata: { provider: 'kakao' }, user_metadata: { name: 'K' } }, now: 1000 });
  assert.deepEqual(s, { url: 'https://x.supabase.co', anonKey: 'k', email: 'K', userId: 'u1', authProvider: 'kakao', accessToken: 'AT', refreshToken: 'RT', expiresAt: 11000 });
});

test('PKCE record expires after 10 minutes and must name a known provider', () => {
  const rec = { verifier: 'v'.repeat(43), provider: 'google', createdAt: 0 };
  assert.equal(vbPkceRecordValid(rec, 60_000), true);
  assert.equal(vbPkceRecordValid(rec, 11 * 60_000), false);
  assert.equal(vbPkceRecordValid({ ...rec, provider: 'x' }, 1), false);
});

test('v10.3 account card model', async () => {
  const { vbAccountCardModel } = await import('../../shared/social-auth.mjs');
  assert.equal(vbAccountCardModel({}).authed, false);
  const m = vbAccountCardModel({ email: 'kim@x.com', accessToken: 'AT', authProvider: 'kakao', role: 'student' });
  assert.deepEqual(m, { authed: true, name: 'kim@x.com', initial: 'K', provider: 'kakao', sub: '카카오 계정 · 학생' });
  assert.equal(vbAccountCardModel({ email: 'a', accessToken: 'b' }).sub, '이메일 계정');
});
