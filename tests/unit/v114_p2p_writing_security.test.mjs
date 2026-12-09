// VocaBridge v11.4 — P2P 실시간 방 세션 보안 + 자체 영작 점검 엔진 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { webcrypto } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../..');

const live = await import(pathToFileURL(path.join(root, 'shared/live-room.mjs')).href);
const writing = await import(pathToFileURL(path.join(root, 'shared/writing-feedback.mjs')).href);

const tutorHtml = fs.readFileSync(path.join(root, 'tutor/index.html'), 'utf8');
const studentHtml = fs.readFileSync(path.join(root, 'student/index.html'), 'utf8');

test('실시간 방: 6자리 코드는 암호학적 난수로 만들고 세션 토큰은 32자 이상이다', () => {
  const codes = new Set();
  for (let i = 0; i < 200; i += 1) {
    const s = live.vbLiveNewSession(webcrypto);
    assert.match(s.code, /^\d{6}$/);
    assert.ok(s.token.length >= 32, '세션 토큰이 너무 짧음');
    assert.match(s.token, /^[0-9a-f]+$/);
    codes.add(s.code);
  }
  assert.ok(codes.size > 180, `6자리 코드가 충분히 무작위가 아님 (${codes.size}/200)`);
  assert.throws(() => live.vbLiveNewSession({}), /secure_random_unavailable/);
});

test('실시간 방: 입장은 초대 토큰 또는 호스트 직접 허용이 있어야 한다 (6자리 코드만으로는 불가)', () => {
  const session = live.vbLiveNewSession(webcrypto);
  const bare = { type: 'JOIN', roomCode: session.code, token: '', studentName: '이서연' };
  assert.deepEqual(
    live.vbLiveJoinVerdict({ session, message: bare, hostApproved: false }),
    { allow: false, autoApproved: false, reason: 'host_approval_required' }
  );
  assert.equal(live.vbLiveJoinVerdict({ session, message: bare, hostApproved: true }).allow, true);
  assert.equal(live.vbLiveJoinVerdict({ session, message: { ...bare, token: session.token }, hostApproved: false }).autoApproved, true);
  assert.equal(live.vbLiveJoinVerdict({ session, message: { ...bare, roomCode: '000000', token: session.token } }).allow, false);
  assert.equal(live.vbLiveJoinVerdict({ session, message: { ...bare, token: '123456' } }).allow, false, '구버전 6자리 코드는 토큰이 아니다');
  assert.equal(live.vbLiveJoinVerdict({ session: null, message: bare }).allow, false);
});

test('실시간 방: 위조·무토큰 메시지(위조 RESULT 포함)는 절대 통과하지 않는다', () => {
  const token = live.vbLiveNewSession(webcrypto).token;
  assert.equal(live.vbLiveAuthorizeMessage({ expectedToken: token, data: { type: 'RESULT', payload: {} } }).ok, false);
  assert.equal(live.vbLiveAuthorizeMessage({ expectedToken: token, data: { type: 'RESULT', token: '123456', payload: {} } }).ok, false);
  assert.equal(live.vbLiveAuthorizeMessage({ expectedToken: token, data: { type: 'RESULT', token: token.slice(0, 20), payload: {} } }).ok, false);
  assert.equal(live.vbLiveAuthorizeMessage({ expectedToken: token, data: { type: 'EVIL', token, payload: {} } }).ok, false);
  assert.equal(live.vbLiveAuthorizeMessage({ expectedToken: '', data: { type: 'RESULT', token, payload: {} } }).ok, false);
  assert.equal(live.vbLiveAuthorizeMessage({ expectedToken: token, data: { type: 'RESULT', token, payload: {} } }).ok, true);
  assert.equal(live.vbLiveTokenEquals(token, token), true, '같은 토큰은 통과해야 함');
  assert.equal(live.vbLiveTokenEquals(token, token.toUpperCase()), false, '토큰 비교는 대소문자를 구분한다');
  assert.equal(live.vbLiveTokenEquals(token, token.slice(0, -1)), false);
  assert.equal(live.vbLiveTokenEquals('', ''), false);
});

test('실시간 방: 초대 링크는 ?room=&key= 를 싣고, 파서는 6자리 코드만 인정한다', () => {
  const session = live.vbLiveNewSession(webcrypto);
  const link = live.vbLiveBuildInviteLink('https://vocabridge.vercel.app/student/', session.code, session.token, '화목 800반');
  assert.ok(link.startsWith('https://vocabridge.vercel.app/student/?'));
  assert.ok(link.includes(`room=${session.code}`));
  assert.ok(link.includes(`key=${session.token}`));
  const parsed = live.vbLiveParseInvite(new URL(link).search);
  assert.deepEqual(parsed, { code: session.code, token: session.token, group: '화목 800반' });
  assert.deepEqual(live.vbLiveParseInvite('?room=12345&key=abc'), { code: '', token: 'abc', group: '' });
});

test('실시간 방: 학생이 보낸 점수는 믿지 않고 선생님 스냅샷으로 다시 채점한다', () => {
  const assignment = {
    id: 'asg-1',
    studentName: '이서연',
    passScore: 80,
    examItemsSnapshot: [
      { itemId: 'i1', wordId: 'w1', qType: 'meaning', acceptableAnswers: ['시행하다', '실행하다'] },
      { itemId: 'i2', wordId: 'w2', qType: 'spelling', acceptableAnswers: ['comply'] },
      { itemId: 'i3', wordId: 'w3', qType: 'meaning', acceptableAnswers: ['배정하다'] }
    ]
  };
  const forged = {
    id: 'res-1',
    assignmentId: 'asg-1',
    studentName: '이서연',
    total: 3,
    correctCount: 3,
    score: 100,
    details: [
      { itemId: 'i1', userAns: '시행하다' },
      { itemId: 'i2', userAns: 'complay' },
      { itemId: 'i3', userAns: '모름' }
    ]
  };
  const verdict = live.vbLiveResultVerdict({ result: forged, assignment, studentName: '이서연' });
  assert.equal(verdict.ok, true);
  assert.equal(verdict.claimedScore, 100);
  assert.equal(verdict.result.correctCount, 1, '실제로 맞힌 1문항만 인정해야 함');
  assert.equal(verdict.result.score, 33);
  assert.equal(verdict.result.passed, false);
  assert.equal(verdict.result.verified, true);
  assert.equal(verdict.result.verifiedBy, 'host_recompute');
  assert.deepEqual(verdict.result.wrongWordIds, ['w2', 'w3']);

  assert.equal(live.vbLiveResultVerdict({ result: forged, assignment: null }).ok, false);
  assert.equal(live.vbLiveResultVerdict({ result: forged, assignment: { ...assignment, examItemsSnapshot: [] } }).ok, false);
  assert.equal(live.vbLiveResultVerdict({ result: forged, assignment, studentName: '박지훈' }).reason, 'student_mismatch');
  assert.equal(live.vbLiveResultVerdict({ result: { ...forged, studentName: '박지훈' }, assignment }).reason, 'assignment_mismatch');
  assert.equal(live.vbLivePayloadOk({ type: 'RESULT', payload: { details: 'x'.repeat(600 * 1024) } }), false);
  assert.equal(live.vbLivePayloadOk({ type: 'RESULT', payload: { details: [] } }), true);
});

test('앱 코드가 새 방 세션 로직을 쓰고 구버전 무인증 수용 경로를 남기지 않는다', () => {
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    assert.ok(html.includes('function vbLiveJoinVerdict'), `${name}: 입장 판정 함수가 주입되지 않음`);
    assert.ok(html.includes('vbLiveResultVerdict'), `${name}: 결과 재채점이 없음`);
    assert.ok(html.includes('vbLiveNewSession(window.crypto)'), `${name}: 세션 생성이 없음`);
    assert.ok(html.includes("data.type === 'JOIN'"), `${name}: 입장 요청 처리 없음`);
    assert.ok(html.includes("type: 'JOIN_DENY'"), `${name}: 입장 거절 처리 없음`);
  }
  assert.equal(/conn\.on\('data', handleIncomingPeerData\)/.test(tutorHtml), false, '연결 주인을 넘기지 않는 옛 데이터 핸들러가 남아 있음');
  assert.equal(/const code = String\(Math\.floor\(100000 \+ Math\.random\(\) \* 900000\)\)/.test(tutorHtml), false, 'Math.random 6자리 코드가 남아 있음');
});

test('영작 점검: 외부 API 없이 규칙·사전으로 문법·철자·구문 오류를 잡는다', () => {
  const lexicon = writing.vbWritingLexicon(
    writing.VB_WRITING_CORE_WORDS.concat(['department', 'revise', 'policy', 'comply', 'allocate', 'budget', 'meeting', 'report', 'schedule', 'employee', 'receive'])
  );

  const bad = writing.vbCheckWriting('I recieved the informations about the meeting.', { word: 'receive' }, { lexicon });
  assert.equal(bad.ok, false);
  assert.ok(bad.ruleIds.includes('uncountable-plural'), '불가산 명사 복수를 잡지 못함');
  // v11.5: 같은 뜻의 굴절형(received)을 제안할 수 있다. 오타를 잡는 것이 목적이다.
  assert.ok(bad.suggestions.some((x) => x.word === 'recieved' && /^receive(d)?$/.test(x.suggestion)), '철자 제안이 없음');

  assert.ok(writing.vbWritingRuleIssues('He have a car.').hits.includes('subj-verb-he'));
  assert.ok(writing.vbWritingRuleIssues('This is more better.').hits.includes('double-comparative'));
  assert.ok(writing.vbWritingRuleIssues('I bought a apple.').hits.includes('article-a-vowel'));
  assert.ok(writing.vbWritingRuleIssues('We discussed about the plan.').hits.includes('discuss-about'));
  assert.ok(writing.vbWritingRuleIssues('She arrived to the office.').hits.includes('arrive-to'));
  assert.ok(writing.vbWritingRuleIssues('I did not went there.').hits.includes('do-past'));
  assert.ok(writing.vbWritingRuleIssues('There is many reasons.').hits.includes('there-is-plural'));
  assert.ok(writing.vbWritingRuleIssues('We  met the team.').hits.includes('double-space'));

  const good = writing.vbCheckWriting('All employees must comply with the new safety regulations.', { word: 'comply' }, { lexicon });
  assert.equal(good.ok, true, `올바른 문장을 틀렸다고 표시함: ${good.issues.join(' | ')}`);
  assert.equal(good.usedTarget, true);

  // 굴절형(complied)도 목표 단어 사용으로 인정한다
  const inflected = writing.vbCheckWriting('She complied with the policy.', { word: 'comply' }, { lexicon });
  assert.equal(inflected.usedTarget, true);

  assert.ok(String(good.source).includes('자체 영작 점검 엔진'));
  assert.equal(String(good.source).includes('LanguageTool'), false);
  assert.equal(writing.VB_WRITING_ENGINE_VERSION.startsWith('v11.4'), true);
  // '모름' 응답은 정답 처리하지 않는다
  const dontKnow = writing.vbCheckWriting('모름', { word: 'comply' }, { lexicon });
  assert.equal(dontKnow.usedTarget, false);
});

test('영작 점검: 앱의 점검 함수는 네트워크를 쓰지 않고 자체 엔진으로 위임한다', () => {
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    const fn = html.slice(html.indexOf('function runWritingCheck'), html.indexOf('function runWritingCheck') + 900);
    assert.equal(/fetch\(/.test(fn), false, `${name}: 영작 점검에서 네트워크 호출이 남아 있음`);
    assert.ok(/vbCheckWriting\(/.test(html.slice(html.indexOf('function checkWritingLocal'), html.indexOf('function checkWritingLocal') + 700)), `${name}: 자체 엔진 위임이 없음`);
    assert.ok(html.includes('자체 영작 점검 엔진'), `${name}: 안내 문구가 갱신되지 않음`);
  }
});
