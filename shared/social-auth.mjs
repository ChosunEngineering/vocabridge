// VocaBridge v10.2 — Google · 카카오 소셜 로그인 (Supabase Auth /authorize + PKCE)
// 단일 원본: 수정 후 `npm run sync` 로 tutor/student index.html 에 주입된다.
// - 토큰을 URL(#access_token)에 싣지 않도록 PKCE(code + code_verifier) 흐름을 쓴다.
// - crypto.subtle 이 없는 환경(비보안 컨텍스트)에서는 Supabase 기본(implicit) 흐름으로 자동 대체한다.
// - DOM/전역 state 에 의존하지 않는 순수 함수만 둔다 (테스트: tests/unit/v102_social_auth.test.mjs).

export const VB_OAUTH_PROVIDERS = ['google', 'kakao'];
export const VB_OAUTH_PKCE_KEY = 'vb_oauth_pkce_v1';
export const VB_OAUTH_PKCE_TTL_MS = 10 * 60 * 1000;

export function vbOAuthProviderLabel(provider) {
  return provider === 'kakao' ? '카카오' : provider === 'google' ? 'Google' : String(provider || '');
}

export function vbB64Url(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i += 1) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** RFC 7636 code_verifier (43자, base64url). */
export function vbPkceVerifier(cryptoObj) {
  const bytes = new Uint8Array(32);
  cryptoObj.getRandomValues(bytes);
  return vbB64Url(bytes);
}

/** S256 code_challenge. crypto.subtle 이 없으면 null (호출 측에서 implicit 흐름으로 대체). */
export async function vbPkceChallenge(verifier, cryptoObj) {
  if (!cryptoObj || !cryptoObj.subtle || typeof cryptoObj.subtle.digest !== 'function') return null;
  const digest = await cryptoObj.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return vbB64Url(new Uint8Array(digest));
}

export function vbNormalizeAuthBase(url) {
  const u = String(url || '').trim().replace(/\/+$/, '');
  return /^https:\/\/[^\s/]+/.test(u) ? u : '';
}

/** 로그인 후 돌아올 주소: 현재 앱 경로(쿼리·해시 제외). Supabase Redirect URLs 에 등록해야 한다. */
export function vbOAuthRedirectTo(loc) {
  return String(loc.origin || '') + String(loc.pathname || '/');
}

export function vbBuildAuthorizeUrl({ baseUrl, provider, redirectTo, codeChallenge }) {
  const base = vbNormalizeAuthBase(baseUrl);
  if (!base) throw new Error('INVALID_AUTH_URL');
  if (!VB_OAUTH_PROVIDERS.includes(provider)) throw new Error('UNSUPPORTED_PROVIDER');
  const qs = new URLSearchParams({ provider, redirect_to: String(redirectTo || '') });
  if (codeChallenge) {
    qs.set('code_challenge', codeChallenge);
    qs.set('code_challenge_method', 's256');
  }
  return `${base}/auth/v1/authorize?${qs.toString()}`;
}

/**
 * 로그인 페이지에서 돌아왔을 때 주소를 해석한다.
 * @returns {{kind:'none'}|{kind:'error',error:string,description:string}|{kind:'code',code:string}|{kind:'token',accessToken:string,refreshToken:string,expiresIn:number}}
 */
export function vbParseOAuthReturn(search, hash) {
  const sp = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const hp = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const err = sp.get('error') || hp.get('error') || sp.get('error_code') || hp.get('error_code');
  const desc = sp.get('error_description') || hp.get('error_description') || '';
  if (err || desc) return { kind: 'error', error: String(err || ''), description: String(desc || err || '') };
  const accessToken = hp.get('access_token');
  if (accessToken) {
    return {
      kind: 'token',
      accessToken,
      refreshToken: hp.get('refresh_token') || '',
      expiresIn: parseInt(hp.get('expires_in') || '3600', 10) || 3600
    };
  }
  const code = sp.get('code');
  if (code && /^[\w.~-]{8,512}$/.test(code)) return { kind: 'code', code };
  return { kind: 'none' };
}

/** 소셜 로그인 관련 쿼리/해시만 지운 주소 (초대 코드 ?invite= 등 다른 값은 유지). */
export function vbStripOAuthParams(loc) {
  const sp = new URLSearchParams(String(loc.search || '').replace(/^\?/, ''));
  ['code', 'state', 'error', 'error_code', 'error_description', 'provider_token', 'provider_refresh_token'].forEach((k) => sp.delete(k));
  const hp = new URLSearchParams(String(loc.hash || '').replace(/^#/, ''));
  const hashIsOAuth = ['access_token', 'refresh_token', 'error', 'error_description'].some((k) => hp.has(k));
  const q = sp.toString();
  return String(loc.pathname || '/') + (q ? `?${q}` : '') + (hashIsOAuth ? '' : String(loc.hash || ''));
}

export function vbOAuthErrorMessage(description, provider) {
  const d = String(description || '');
  const who = vbOAuthProviderLabel(provider) || '소셜';
  if (/not enabled|unsupported provider|provider is not/i.test(d)) return `${who} 로그인이 아직 서버(Supabase)에서 켜져 있지 않습니다. 관리자에게 설정을 요청해 주세요.`;
  if (/KOE205|account_email/i.test(d)) return '카카오 앱에 이메일 동의 항목이 설정되지 않았습니다. 관리자 설정(카카오 동의항목 또는 Supabase "이메일 없는 사용자 허용")이 필요합니다.';
  if (/KOE006|redirect/i.test(d)) return '로그인 후 돌아올 주소가 등록되지 않았습니다. 관리자에게 Redirect URL 등록을 요청해 주세요.';
  if (/access_denied|cancel|denied/i.test(d)) return `${who} 로그인을 취소했습니다.`;
  if (/flow.?state|expired|code verifier|invalid.*code/i.test(d)) return '로그인 시간이 지났습니다. 다시 한 번 눌러 주세요.';
  return `${who} 로그인에 실패했습니다: ${d.slice(0, 120)}`;
}

/** PKCE 코드를 세션으로 교환한다. 실패 시 Error(message=서버 설명). */
export async function vbExchangeOAuthCode({ fetchFn, baseUrl, anonKey, code, verifier }) {
  const base = vbNormalizeAuthBase(baseUrl);
  if (!base || !anonKey || !code || !verifier) throw new Error('missing code verifier');
  const res = await fetchFn(`${base}/auth/v1/token?grant_type=pkce`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.msg || data.message || data.error || `HTTP ${res.status}`);
  }
  return data;
}

/** 카카오는 이메일이 없을 수 있다 → 닉네임·이름 순으로 표시 이름을 고른다. */
export function vbOAuthDisplayName(user) {
  const u = user || {};
  const m = u.user_metadata || {};
  return String(u.email || m.email || m.full_name || m.name || m.nickname || m.preferred_username || m.user_name || '소셜 계정').slice(0, 80);
}

export function vbOAuthProviderOf(user) {
  const u = user || {};
  return String((u.app_metadata && u.app_metadata.provider) || '').toLowerCase();
}

/** 토큰 응답(+사용자) → state.cloudSync 에 합칠 값. */
export function vbSessionFromAuth({ baseUrl, anonKey, tokens, user, now }) {
  const t = tokens || {};
  return {
    url: vbNormalizeAuthBase(baseUrl),
    anonKey,
    email: vbOAuthDisplayName(user),
    userId: String((user && user.id) || ''),
    authProvider: vbOAuthProviderOf(user) || '',
    accessToken: t.access_token || t.accessToken || '',
    refreshToken: t.refresh_token || t.refreshToken || '',
    expiresAt: (now || Date.now()) + ((parseInt(t.expires_in || t.expiresIn || 3600, 10) || 3600) * 1000)
  };
}

export function vbPkceRecordValid(rec, now) {
  return Boolean(
    rec && typeof rec.verifier === 'string' && rec.verifier.length >= 43 &&
    VB_OAUTH_PROVIDERS.includes(rec.provider) &&
    (now || Date.now()) - Number(rec.createdAt || 0) < VB_OAUTH_PKCE_TTL_MS
  );
}

/** v10.3: 로그인 상태 카드에 보여 줄 값. 로그인 안 했으면 authed=false. */
export function vbAccountCardModel(cfg) {
  const c = cfg || {};
  const authed = Boolean(c.email && c.accessToken);
  const name = String(c.email || '');
  const p = String(c.authProvider || '').toLowerCase();
  const via = p === 'google' ? 'Google 계정' : p === 'kakao' ? '카카오 계정' : '이메일 계정';
  const roleText = c.role === 'tutor' ? '교사' : c.role === 'student' ? '학생' : '';
  return {
    authed,
    name,
    initial: (name.trim()[0] || '?').toUpperCase(),
    provider: p === 'google' || p === 'kakao' ? p : 'email',
    sub: [via, roleText].filter(Boolean).join(' · ')
  };
}
