// VocaBridge v11.6 — 통합 로그인 후 자동 모드 분기 · 선생님 이메일 화이트리스트 가드 (단일 원본)
// 단일 원본: 수정 후 `npm run sync` 로 tutor · student · 루트 index.html 에 주입된다.
//  - 로그인 완료 시 Supabase RPC resolve_login_role() 이 서버에서 profiles.role 을 확정한다.
//    (approved_tutor_emails 에 있는 이메일 → tutor, 그 외 → student)
//  - 클라이언트는 서버가 돌려준 role 로만 화면을 정한다. 허가되지 않은 계정에 tutor 권한을 주지 않는다.
//  - DOM/전역 state 에 의존하지 않는 순수 함수 + localStorage/fetch 헬퍼만 둔다.

export const VB_ROLE_STORAGE_KEYS = { student: 'vocabridge_student_v2', tutor: 'vocabridge_tutor_v2' };
// v11.8.2: 계정에 종속된 보조 저장소(전송 대기 큐·시험 임시답안·같은 브라우저 탭 간 버스).
// 다른 계정으로 전환되거나 로그아웃하면 반드시 비운다.
export const VB_ACCOUNT_SIDE_STORAGE_KEYS = ['vocabridge_sync_queue_v1', 'vocabridge_exam_draft_v1', 'vocabridge_shared_bus_v1'];
// v11.8.2: 계정에 귀속되는 역할 저장소 필드와 초기값 팩토리.
// 다크모드·글자크기·음성속도 등 UI 환경설정 필드(이 목록에 없음)는 유지한다.
export const VB_ACCOUNT_STATE_DEFAULTS = {
  students: () => [],
  activeStudentName: () => '',
  reportStudentFilter: () => '전체',
  reportShowAll: () => false,
  assignments: () => [],
  results: () => [],
  awaitingGrades: () => [],
  selectedWordIds: () => [],
  masteredIds: () => [],
  starredIds: () => [],
  fuzzyIds: () => [],
  fsrs: () => ({}),
  wordNotes: () => ({}),
  wordSteps: () => ({}),
  wordHard: () => ({}),
  listenDone: () => ({}),
  listenMiss: () => ({}),
  listenAt: () => ({}),
  grammarDrillAnswers: () => ({}),
  grammarStats: () => null,
  grammarSrs: () => ({ cards: {}, wrong: [] }),
  grammarMocks: () => [],
  grammarSession: () => null,
  dailyLog: () => null,
  part6Answers: () => ({}),
  part6Idx: () => 0,
  studySession: () => ({ 1: 0, 2: 0, 3: 0, 4: 0 }),
  studyUndo: () => null,
  studyRevealedId: () => null,
  studyListIds: () => [],
  studyIndex: () => 0,
  customWords: () => [],
  editedWords: () => ({}),
  deletedWordIds: () => [],
  inboxFilter: () => 'all',
  activeExam: () => null,
  speakingId: () => null,
  exams: () => []
};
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

/** 계정 종속 상태 필드의 새 기본값 객체를 만든다. */
export function vbRoleAccountDataDefaults() {
  const out = {};
  Object.keys(VB_ACCOUNT_STATE_DEFAULTS).forEach((k) => {
    const make = VB_ACCOUNT_STATE_DEFAULTS[k];
    out[k] = typeof make === 'function' ? make() : make;
  });
  return out;
}

/** 저장소 객체에서 계정 종속 데이터를 모두 기본값으로 초기화한다(UI 설정은 유지). */
export function vbRoleResetAccountDataObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const d = vbRoleAccountDataDefaults();
  Object.keys(d).forEach((k) => { obj[k] = d[k]; });
  obj.ownerUserId = '';
  return obj;
}

/** 저장된 상태의 계정 소유자 ID(ownerUserId 우선, 없으면 이전 버전의 cloudSync.userId). */
export function vbRoleStoredOwnerId(obj) {
  if (!obj || typeof obj !== 'object') return '';
  return String(obj.ownerUserId || (obj.cloudSync && obj.cloudSync.userId) || '');
}

/** 계정 종속 데이터가 하나라도 남아 있는지. */
export function vbRoleHasAccountData(obj) {
  if (!obj || typeof obj !== 'object') return false;
  const arrKeys = ['students', 'assignments', 'results', 'awaitingGrades', 'selectedWordIds', 'masteredIds', 'starredIds', 'fuzzyIds', 'customWords', 'deletedWordIds', 'grammarMocks', 'exams'];
  for (const k of arrKeys) if (Array.isArray(obj[k]) && obj[k].length > 0) return true;
  const mapKeys = ['wordNotes', 'wordSteps', 'wordHard', 'listenDone', 'listenMiss', 'listenAt', 'fsrs', 'grammarDrillAnswers', 'editedWords', 'part6Answers'];
  for (const k of mapKeys) if (obj[k] && typeof obj[k] === 'object' && Object.keys(obj[k]).length > 0) return true;
  if (obj.activeStudentName) return true;
  if (obj.dailyLog || obj.grammarStats) return true;
  return false;
}

/** 이전 버전이 로그아웃하면서 토큰만 지우고 남긴 흔적(이메일은 있는데 userId 없음). */
export function vbRoleIsLoggedOutResidue(obj) {
  const cs = obj && obj.cloudSync;
  return !!(cs && !cs.userId && (cs.email || cs.authProvider));
}

/** 계정 종속 보조 저장소(전송 대기 큐·시험 임시답안·공유 버스)를 비운다. */
export function vbRoleClearAccountSideStorage() {
  try {
    if (typeof localStorage === 'undefined') return;
    VB_ACCOUNT_SIDE_STORAGE_KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
  } catch (e) {}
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
    const nextUid = String((session && session.userId) || '');
    const prevUid = vbRoleStoredOwnerId(obj);
    // v11.8.2: 다른 계정(userId 불일치)으로 세션을 심거나, 이전 버전의 로그아웃 잔재가 남은 채
    // 새 계정으로 로그인하면 이전 계정의 학생·시험·결과·메모·큐를 모두 비운다.
    const switched = Boolean(nextUid && prevUid && nextUid !== prevUid);
    const residue = Boolean(nextUid && !prevUid && vbRoleIsLoggedOutResidue(obj));
    const prevCloud = obj.cloudSync || {};
    if (switched || residue) {
      vbRoleResetAccountDataObject(obj);
      vbRoleClearAccountSideStorage();
      // 이전 계정의 linkedTeacher 등 세션 부가 플래그가 새 계정으로 넘어가지 않게 기본 설정만 남긴다.
      obj.cloudSync = Object.assign({ url: prevCloud.url, anonKey: prevCloud.anonKey }, session || {}, { role: vbRoleNormalize(role) });
    } else {
      // v11.6.1 (M4): 대상 역할로 옮기는 세션의 role 은 항상 그 역할로 정규화한다.
      // (비승인 교사 세션을 학생 저장소로 옮길 때 계정 카드가 '교사'로 남지 않게 한다.)
      obj.cloudSync = Object.assign({}, prevCloud, session || {}, { role: vbRoleNormalize(role) });
    }
    if (nextUid) obj.ownerUserId = nextUid;
    localStorage.setItem(key, JSON.stringify(obj));
    return true;
  } catch (e) {
    return false;
  }
}

/** 해당 역할 앱의 로그인 토큰을 지우고 계정 종속 데이터도 함께 초기화한다(로그아웃·계정 전환). */
export function vbRoleClearAuth(role) {
  try {
    const key = VB_ROLE_STORAGE_KEYS[vbRoleNormalize(role)];
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const obj = JSON.parse(raw) || {};
    if (obj.cloudSync) {
      ['authProvider', 'role', 'accessToken', 'refreshToken', 'expiresAt', 'userId', 'email'].forEach((k) => delete obj.cloudSync[k]);
    }
    // v11.8.2: 토큰만 지우고 학생·시험·결과·메모를 남기지 않는다.
    vbRoleResetAccountDataObject(obj);
    vbRoleClearAccountSideStorage();
    localStorage.setItem(key, JSON.stringify(obj));
    return true;
  } catch (e) {
    return false;
  }
}

/** v11.8.2: 토큰 만료 시 로그인 토큰만 지운다. ownerUserId·계정 데이터는 남겨
 *  같은 계정으로 다시 로그인하면 이어 쓰고, 다른 계정이면 ownerUserId 불일치로 초기화되게 한다. */
export function vbRoleClearAuthTokensOnly(role) {
  try {
    const key = VB_ROLE_STORAGE_KEYS[vbRoleNormalize(role)];
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const obj = JSON.parse(raw) || {};
    if (!obj.cloudSync) return false;
    ['authProvider', 'role', 'accessToken', 'refreshToken', 'expiresAt', 'userId', 'email'].forEach((k) => delete obj.cloudSync[k]);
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
