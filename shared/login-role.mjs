// VocaBridge v11.6 — 통합 로그인 후 자동 모드 분기 · 선생님 이메일 화이트리스트 가드 (단일 원본)
// 단일 원본: 수정 후 `npm run sync` 로 tutor · student · 루트 index.html 에 주입된다.
//  - 로그인 완료 시 Supabase RPC resolve_login_role() 이 서버에서 profiles.role 을 확정한다.
//    (approved_tutor_emails 에 있는 이메일 → tutor, 그 외 → student)
//  - 클라이언트는 서버가 돌려준 role 로만 화면을 정한다. 허가되지 않은 계정에 tutor 권한을 주지 않는다.
//  - DOM/전역 state 에 의존하지 않는 순수 함수 + localStorage/fetch 헬퍼만 둔다.

export const VB_ROLE_STORAGE_KEYS = { student: 'vocabridge_student_v2', tutor: 'vocabridge_tutor_v2' };
export const VB_ROLE_DEFAULT_SUPABASE_URL = 'https://hvhnapepzrtnpxwvbmat.supabase.co';
export const VB_ROLE_DEFAULT_SUPABASE_KEY = 'sb_publishable_Wc2PCYR48NijArvoCWF2YQ_SiO1LCUC';
// v11.6.1 (M2): 로그인 역할 확인 요청이 멈춰도 화면이 영원히 숨은 채 남지 않도록 fetch 에 거는 시간 상한(ms).
export const VB_ROLE_RESOLVE_TIMEOUT_MS = 6000;

export function vbRoleNormalize(role) {
  return role === 'tutor' ? 'tutor' : 'student';
}

/** 역할별 기본 화면 경로 */
export function vbRoleHomePath(role) {
  return vbRoleNormalize(role) === 'tutor' ? '/tutor/' : '/student/';
}

/**
 * 로그인 완료 후 이동할 주소.
 * - tutor: /tutor/
 * - student: /student/  (+ 초대 코드 ?invite=CODE, 또는 원래 쿼리 ?room=... 를 그대로 넘긴다)
 */
export function vbRoleDestination(role, opts) {
  const o = opts || {};
  if (vbRoleNormalize(role) === 'tutor') return '/tutor/';
  const invite = typeof vbNormalizeInviteCode === 'function'
    ? vbNormalizeInviteCode(o.invite || '')
    : String(o.invite || '').trim().toUpperCase();
  if (invite) return `/student/?invite=${encodeURIComponent(invite)}`;
  const extra = String(o.search || '').trim();
  if (extra && extra !== '?') {
    const qs = extra.startsWith('?') ? extra : `?${extra}`;
    return `/student/${qs}`;
  }
  return '/student/';
}

/** resolve_login_role() RPC 결과(jsonb 또는 배열) → 'tutor' | 'student'. 알 수 없으면 student(안전). */
export function vbRoleFromRpcPayload(data) {
  const row = Array.isArray(data) ? data[0] : data;
  return row && row.role === 'tutor' ? 'tutor' : 'student';
}

/** OAuth 복귀 주소에서 로그인 관련 파라미터만 지운 나머지 쿼리(초대 코드·방 코드 보존). */
export function vbRoleExtraSearch(search) {
  const sp = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  ['code', 'state', 'error', 'error_code', 'error_description', 'provider_token', 'provider_refresh_token'].forEach((k) => sp.delete(k));
  const q = sp.toString();
  return q ? `?${q}` : '';
}

/** 해당 역할 앱의 저장 상태에서 cloudSync(로그인 세션)만 읽는다. */
export function vbRoleReadCloudSync(role) {
  try {
    const raw = localStorage.getItem(VB_ROLE_STORAGE_KEYS[vbRoleNormalize(role)]);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return (obj && obj.cloudSync) || null;
  } catch (e) {
    return null;
  }
}

/**
 * 로그인 세션을 해당 역할 앱의 저장 상태(cloudSync)에 합친다.
 * 앱은 다음 로드 때 이 cloudSync 로 로그인 상태를 인식한다(기존 학습 데이터는 유지).
 */
export function vbRoleMergeSession(role, session) {
  try {
    const key = VB_ROLE_STORAGE_KEYS[vbRoleNormalize(role)];
    let obj = {};
    try {
      const raw = localStorage.getItem(key);
      if (raw) obj = JSON.parse(raw) || {};
    } catch (e) {
      obj = {};
    }
    // v11.6.1 (M4): 대상 역할로 옮기는 세션의 role 은 항상 그 역할로 정규화한다.
    // (비승인 교사 세션을 학생 저장소로 옮길 때 계정 카드가 '교사'로 남지 않게 한다.)
    obj.cloudSync = Object.assign({}, obj.cloudSync || {}, session || {}, { role: vbRoleNormalize(role) });
    localStorage.setItem(key, JSON.stringify(obj));
    return true;
  } catch (e) {
    return false;
  }
}

/** 해당 역할 앱의 로그인 토큰만 지운다(학습 데이터는 유지). */
export function vbRoleClearAuth(role) {
  try {
    const key = VB_ROLE_STORAGE_KEYS[vbRoleNormalize(role)];
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const obj = JSON.parse(raw) || {};
    if (!obj.cloudSync) return false;
    ['authProvider', 'role', 'accessToken', 'refreshToken', 'expiresAt', 'userId'].forEach((k) => delete obj.cloudSync[k]);
    localStorage.setItem(key, JSON.stringify(obj));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * v11.6.1 (M2): 시간 상한이 있는 fetch.
 * - AbortController 로 요청을 끊고, fetch 구현이 signal 을 무시하더라도 예약 거부로 시간 초과를 보장한다.
 */
async function vbRoleFetchWithTimeout(url, opts, timeoutMs) {
  const ms = Math.max(1, Number(timeoutMs) || VB_ROLE_RESOLVE_TIMEOUT_MS);
  const init = Object.assign({}, opts || {});
  let controller = null;
  let timer = null;
  if (typeof AbortController !== 'undefined') {
    controller = new AbortController();
    init.signal = controller.signal;
  }
  const work = fetch(url, init);
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      try { if (controller) controller.abort(); } catch (e) {}
      const err = new Error('resolve_login_role timeout');
      err.name = 'AbortError';
      reject(err);
    }, ms);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** resolve_login_role RPC 호출. */
export async function vbRolePostResolveRpc(url, key, accessToken, timeoutMs) {
  const res = await vbRoleFetchWithTimeout(`${String(url).replace(/\/+$/, '')}/rest/v1/rpc/resolve_login_role`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: '{}'
  }, timeoutMs);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/**
 * 저장된 세션으로 서버 역할을 확인한다.
 * 토큰이 만료돼 401/403 이면 refresh token 으로 한 번 갱신을 시도한다.
 * @returns {Promise<{ok:boolean, role:'tutor'|'student', status:number, session:object|null, data:any}>}
 */
export async function vbRoleResolveSession(cfg) {
  const c = cfg || {};
  if (!c.url || !c.anonKey || !c.accessToken) {
    return { ok: false, role: 'student', status: 0, session: null, data: null };
  }
  let accessToken = c.accessToken;
  let session = null;
  let r;
  let timedOut = false;
  const timeoutMs = Number(c.timeoutMs) || VB_ROLE_RESOLVE_TIMEOUT_MS;
  try {
    r = await vbRolePostResolveRpc(c.url, c.anonKey, accessToken, timeoutMs);
  } catch (e) {
    timedOut = Boolean(e && e.name === 'AbortError');
    return { ok: false, role: 'student', status: 0, session: null, data: null, timedOut };
  }
  if ((r.status === 401 || r.status === 403) && c.refreshToken) {
    try {
      const res = await vbRoleFetchWithTimeout(`${String(c.url).replace(/\/+$/, '')}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: c.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: c.refreshToken })
      }, timeoutMs);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.access_token) {
        accessToken = data.access_token;
        session = {
          accessToken: data.access_token,
          refreshToken: data.refresh_token || c.refreshToken,
          expiresAt: Date.now() + ((parseInt(data.expires_in || 3600, 10) || 3600) * 1000)
        };
        r = await vbRolePostResolveRpc(c.url, c.anonKey, accessToken, timeoutMs);
      }
    } catch (e) {
      // 갱신 실패 → 아래에서 원래 실패 결과를 그대로 돌려준다.
    }
  }
  if (!r.ok) return { ok: false, role: 'student', status: r.status, session, data: r.data };
  return { ok: true, role: vbRoleFromRpcPayload(r.data), status: r.status, session, data: r.data };
}
