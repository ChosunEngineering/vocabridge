// VocaBridge v11.4 — P2P 실시간 방(PeerJS) 세션 보안 단일 원본
// 단일 원본: 수정 후 `npm run sync` 로 tutor/student index.html 에 주입된다.
//
// 왜 필요한가:
//  - 기존 6자리 방 코드는 "방 이름"일 뿐 권한이 없었다. 누구든 000000~999999 를 훑으면
//    열려 있는 방을 찾아 시험지를 가로채거나, 위조한 RESULT 를 선생님 화면에 밀어 넣을 수 있었다.
//  - 그래서 방을 열 때 무작위 세션 토큰을 만들고, (1) 초대 링크에 실린 토큰을 가진 참가자 또는
//    (2) 호스트가 화면에서 직접 허용한 참가자만 메시지를 보낼 수 있게 한다.
//  - RESULT 는 세션 토큰 + 배정 시험 소속 + 호스트(선생님 기기)의 정답 스냅샷 재계산으로 검증한다.
//    (클라이언트가 보낸 점수·정답 표시는 신뢰하지 않는다.)
//
// 순수 함수만 둔다 (DOM/전역 상태 의존 없음 → tests/unit/v114_p2p_writing_security.test.mjs).

export const VB_LIVE_ROOM_PREFIX = 'vocabridge-room-';
export const VB_LIVE_TOKEN_MIN_LENGTH = 16;
export const VB_LIVE_MAX_PAYLOAD_BYTES = 512 * 1024;
export const VB_LIVE_MESSAGE_TYPES = ['JOIN', 'JOIN_OK', 'JOIN_DENY', 'HELLO', 'ASSIGNMENT', 'RESULT', 'GRADED'];

function vbLiveCrypto(cryptoObj) {
  const c = cryptoObj || (typeof globalThis !== 'undefined' ? globalThis.crypto : null);
  if (!c || typeof c.getRandomValues !== 'function') throw new Error('secure_random_unavailable');
  return c;
}

/** 암호학적 난수 hex 문자열. 세션 토큰은 최소 16바이트(32자)를 쓴다. */
export function vbLiveRandomHex(cryptoObj, bytes) {
  const c = vbLiveCrypto(cryptoObj);
  const size = Math.max(16, Number(bytes) || 18);
  const buf = new Uint8Array(size);
  c.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < buf.length; i += 1) out += buf[i].toString(16).padStart(2, '0');
  return out;
}

/** 6자리 방 코드: Math.random 대신 암호학적 난수를 쓰고, 앞자리 0도 허용한다. */
export function vbLiveRoomCode(cryptoObj) {
  const c = vbLiveCrypto(cryptoObj);
  const buf = new Uint32Array(1);
  c.getRandomValues(buf);
  return String(buf[0] % 1000000).padStart(6, '0');
}

/** 방 세션: 사람이 부르는 6자리 코드 + 링크에만 실리는 비밀 토큰. */
export function vbLiveNewSession(cryptoObj) {
  return {
    code: vbLiveRoomCode(cryptoObj),
    token: vbLiveRandomHex(cryptoObj, 18),
    createdAt: Date.now()
  };
}

/** 길이·문자 지연을 줄인 상수 시간 비교. 짧은 값(빈 문자열·구버전 코드)은 항상 거절. */
export function vbLiveTokenEquals(a, b) {
  const x = String(a == null ? '' : a);
  const y = String(b == null ? '' : b);
  if (x.length < VB_LIVE_TOKEN_MIN_LENGTH || y.length < VB_LIVE_TOKEN_MIN_LENGTH) return false;
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i += 1) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/** 학생 앱 초대 링크: ?room=6자리&key=세션토큰&group=이름 */
export function vbLiveBuildInviteLink(studentBase, code, token, groupName) {
  const base = String(studentBase || '').split('#')[0].split('?')[0];
  const sp = new URLSearchParams();
  sp.set('room', String(code || '').replace(/\D/g, '').slice(0, 6));
  if (token) sp.set('key', String(token).slice(0, 96));
  if (groupName) sp.set('group', String(groupName).slice(0, 80));
  return `${base}?${sp.toString()}`;
}

/** 링크/검색어에서 방 코드·세션 토큰·그룹명을 꺼낸다. */
export function vbLiveParseInvite(search) {
  let sp;
  try {
    sp = new URLSearchParams(String(search || '').replace(/^[?#]/, ''));
  } catch (e) {
    return { code: '', token: '', group: '' };
  }
  const code = (sp.get('room') || '').replace(/\D/g, '').slice(0, 6);
  return {
    code: code.length === 6 ? code : '',
    token: String(sp.get('key') || '').slice(0, 96),
    group: String(sp.get('group') || '').slice(0, 80)
  };
}

/** 참가자가 보내는 첫 메시지. roomCode 로 방을 밝히고, 초대 링크로 왔으면 token 을 함께 보낸다. */
export function vbLiveJoinMessage({ roomCode, token, studentName, studentId }) {
  return {
    type: 'JOIN',
    roomCode: String(roomCode || '').replace(/\D/g, '').slice(0, 6),
    token: String(token || '').slice(0, 96),
    studentName: String(studentName || '').slice(0, 80),
    studentId: String(studentId || '').slice(0, 80),
    joinedAt: Date.now()
  };
}

/**
 * 호스트가 입장을 허용할지 판단한다.
 * - 6자리 코드만 맞고 토큰이 없으면 호스트의 직접 허용(hostApproved)이 있어야 들어온다.
 * - 초대 링크의 토큰이 맞으면 자동 허용.
 */
export function vbLiveJoinVerdict({ session, message, hostApproved }) {
  if (!session || !session.code || !session.token) return { allow: false, autoApproved: false, reason: 'no_room' };
  if (!message || message.type !== 'JOIN') return { allow: false, autoApproved: false, reason: 'not_join' };
  if (String(message.roomCode || '') !== String(session.code)) return { allow: false, autoApproved: false, reason: 'room_mismatch' };
  if (vbLiveTokenEquals(session.token, message.token)) return { allow: true, autoApproved: true, reason: 'invite_token' };
  if (hostApproved === true) return { allow: true, autoApproved: false, reason: 'host_approved' };
  return { allow: false, autoApproved: false, reason: 'host_approval_required' };
}

/** 승인된 연결이 보낸 모든 메시지는 세션 토큰을 달고 있어야 한다 (위조 RESULT/시험지 차단). */
export function vbLiveAuthorizeMessage({ expectedToken, data }) {
  if (!data || typeof data !== 'object' || !data.type) return { ok: false, reason: 'empty_message' };
  if (!expectedToken) return { ok: false, reason: 'no_session' };
  if (!vbLiveTokenEquals(expectedToken, data.token)) return { ok: false, reason: 'bad_token' };
  if (!VB_LIVE_MESSAGE_TYPES.includes(data.type)) return { ok: false, reason: 'unknown_type' };
  return { ok: true, reason: 'ok' };
}

/** 메시지 크기 상한 (거대 payload 로 화면을 멈추게 하는 공격 방지). */
export function vbLivePayloadOk(data) {
  try {
    const size = JSON.stringify(data == null ? '' : data).length;
    return size > 0 && size <= VB_LIVE_MAX_PAYLOAD_BYTES;
  } catch (e) {
    return false;
  }
}

export function vbLiveNormalizeAnswer(raw, ignoreCase) {
  let v = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  if (ignoreCase) v = v.toLowerCase();
  v = v.replace(/^[\s"'`.,!?;:]+/, '').replace(/[\s"'`.,!?;:]+$/, '');
  return v;
}

/**
 * 호스트(선생님 기기)가 학생이 보낸 결과를 다시 채점한다.
 * 선생님이 출제할 때 만든 정답 스냅샷(examItemsSnapshot)만 믿는다.
 * @returns {{ok:boolean, reason:string, result?:object, claimedScore?:number}}
 */
export function vbLiveResultVerdict({ result, assignment, studentName }) {
  if (!result || typeof result !== 'object') return { ok: false, reason: 'empty_result' };
  if (!assignment || !assignment.id) return { ok: false, reason: 'unknown_assignment' };
  if (assignment.examItemsSnapshot && assignment.examItemsSnapshot.length === 0) {
    return { ok: false, reason: 'no_snapshot' };
  }
  const snapshot = Array.isArray(assignment.examItemsSnapshot) ? assignment.examItemsSnapshot.filter(Boolean) : [];
  if (!snapshot.length) return { ok: false, reason: 'no_snapshot' };

  const claimName = String(result.studentName || '').trim();
  if (studentName && claimName && studentName !== claimName) return { ok: false, reason: 'student_mismatch' };
  if (assignment.studentName && claimName && assignment.studentName !== claimName) {
    return { ok: false, reason: 'assignment_mismatch' };
  }

  const details = Array.isArray(result.details) ? result.details : [];
  const byItem = new Map();
  for (const d of details) {
    if (d && d.itemId != null) byItem.set(String(d.itemId), d);
  }

  let correctCount = 0;
  const wrongWordIds = [];
  const verifiedDetails = snapshot.map((item, idx) => {
    // 학생에게는 정답을 뺀 문항을 보내므로 답은 가려진 번호(q1)로 온다. 예전 화면은 원래 번호로 보낸다.
    const detail = byItem.get(String(item.itemId)) || byItem.get(`q${idx + 1}`) || {};
    const userAns = detail.userAns;
    const ignoreCase = item.qType === 'spelling' || item.qType === 'collocation' || item.qType === 'paraphrase';
    const normUser = vbLiveNormalizeAnswer(userAns, ignoreCase);
    const answers = Array.isArray(item.acceptableAnswers) ? item.acceptableAnswers : [];
    const accepted = answers.map((a) => vbLiveNormalizeAnswer(a, ignoreCase)).filter(Boolean);
    const right = Boolean(normUser) && normUser !== '모름' && accepted.includes(normUser);
    if (right) correctCount += 1;
    else if (item.wordId) wrongWordIds.push(item.wordId);
    const latencySec = Number(detail.latencySec) >= 0 ? Number(detail.latencySec) : null;
    return {
      itemId: item.itemId,
      wordId: item.wordId,
      word: item.word,
      meaning: item.meaning,
      qType: item.qType,
      userAns: String(userAns == null ? '' : userAns).slice(0, 200) || '(미응답)',
      correctAnswer: answers[0] || '',
      isCorrect: right,
      latencySec,
      hesitant: right && latencySec !== null && latencySec >= 8,
      ...(item.qType === 'grammar' ? { unitId: item.unitId || '', exp: item.exp || '' } : {})
    };
  });

  const total = snapshot.length;
  const score = Math.round((correctCount / total) * 100);
  const passScore = Number(assignment.passScore || 80);
  return {
    ok: true,
    reason: 'verified',
    claimedScore: Number(result.score),
    result: Object.assign({}, result, {
      total,
      correctCount,
      score,
      passed: score >= passScore,
      wrongWordIds,
      hesitantWordIds: verifiedDetails.filter((d) => d.hesitant).map((d) => d.wordId),
      details: verifiedDetails,
      kind: snapshot.every((it) => it.qType === 'grammar') ? 'grammar' : 'vocab',
      verified: true,
      verifiedBy: 'host_recompute',
      verifiedAt: Date.now()
    })
  };
}

/** 학생이 "선생님 기기에서 다시 채점된 결과"를 화면에 표시할 때 쓰는 짧은 안내. */
export function vbLiveVerdictLabel(ok) {
  return ok
    ? '선생님 기기에서 다시 채점해 확인된 결과입니다.'
    : '선생님 기기에서 확인하지 못한 결과입니다.';
}
