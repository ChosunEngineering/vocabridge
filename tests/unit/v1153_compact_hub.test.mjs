// v11.5.2: 교사·학생 동기화 허브 컴팩트 개편 회귀 테스트
//  - 교사: 3탭 제거, 미로그인=로그인+선생님으로 시작하기 / 로그인 후=초대 카드 1장 + 링크 1탭 복사
//  - 교사: ③ 학습 그룹 중복 UI 제거, 상단 실시간 방 버튼으로 안내
//  - 학생: ?invite=CODE 자동 연결(로그인 직후 + 기로그인), 수동 코드 입력은 접힌 details 보조 입력
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const tutor = read('tutor/index.html');
const student = read('student/index.html');

function modalSlice(html, endMarker) {
  const start = html.indexOf('<div id="sync-modal"');
  const end = html.indexOf(endMarker, start);
  assert.ok(start > 0 && end > start, 'sync-modal 범위를 찾지 못함');
  return html.slice(start, end);
}
const tutorModal = modalSlice(tutor, '<!-- PeerJS 6-Digit Live Room Modal (Tutor) -->');
const studentModal = modalSlice(student, '<!-- Quick-Start & Keyboard Shortcut Guide Modal -->');

test('교사 허브: 3탭·상태 그리드·③ 학습 그룹 패널이 제거되었다', () => {
  assert.ok(!tutorModal.includes('data-hub-tab='), 'data-hub-tab 탭 버튼이 남아 있음');
  assert.ok(!tutorModal.includes('data-hub-panel='), 'data-hub-panel 패널이 남아 있음');
  assert.ok(!tutorModal.includes('hub-stat-account'), '상태 카드 그리드가 남아 있음');
  assert.ok(!tutorModal.includes('modal-tutor-group-name') && !tutorModal.includes('btn-hub-open-group'), '학습 그룹 개설 UI가 남아 있음');
  assert.ok(!tutorModal.includes('hub-tutor-group-list'), '학습 그룹 목록 UI가 남아 있음');
  assert.ok(tutorModal.includes('실시간 방'), '상단 실시간 방 버튼 안내 문구가 없음');
  assert.ok(tutor.includes('id="btn-open-peer-modal" type="button" aria-label="실시간 방"'), '상단 실시간 방 버튼은 유지');
});

test('교사 허브: 미로그인 화면은 Google 로그인 + 선생님으로 시작하기만 보여 준다', () => {
  const guest = tutorModal.slice(tutorModal.indexOf('<div id="hub-panel-guest"'), tutorModal.indexOf('<div id="hub-panel-tutor"'));
  assert.ok(guest.includes('id="btn-oauth-google"'), 'Google 로그인 버튼이 없음');
  assert.ok(guest.includes('id="btn-tutor-start-guest"') && guest.includes('data-vb-self-onboard'), '선생님으로 시작하기 버튼이 없음');
  const legacy = guest.match(/data-vb-auth-off hidden/g) || [];
  assert.ok(legacy.length >= 1, '이메일 로그인 폴백은 숨김 상태로 유지');
  assert.ok(!tutorModal.includes('<nav') && !tutorModal.includes('role="tablist"'), '탭형 내비게이션이 남아 있음');
});

test('교사 허브: 로그인 후 초대 코드 1장 + [초대 링크 1탭 복사] 버튼', () => {
  const authed = tutorModal.slice(tutorModal.indexOf('<div id="hub-panel-tutor"'), tutorModal.indexOf('<details id="sync-advanced-box"'));
  assert.ok(authed.includes('id="vb-account-card"'));
  assert.ok(authed.includes('id="vb-tutor-role-modal-note"') && authed.includes('data-vb-self-onboard'), '선생님 역할 개설 안내가 유지되어야 함');
  assert.ok(authed.includes('id="hub-primary-invite-code"'), '대표 초대 코드 표시가 없음');
  assert.ok(authed.includes('id="btn-copy-tutor-invite-link"') && authed.includes('초대 링크 1탭 복사'), '초대 링크 1탭 복사 버튼이 없음');
  assert.ok(authed.includes('<details id="hub-invite-more"'), '학생별 초대는 접힘 details 로 보조 제공');
  assert.ok(authed.includes('id="hub-tutor-student-list"'), '기존 학생별 초대 목록 컨테이너 유지');
});

test('교사 JS: 로그인 상태에 따라 패널을 전환하고 대표 초대 카드를 갱신한다', () => {
  assert.ok(tutor.includes('function vbRenderTutorInviteCard()'));
  assert.match(tutor, /guestPanel\.hidden = authed;\s*\n\s*if \(tutorPanel\) tutorPanel\.hidden = !authed;/);
  assert.ok(tutor.includes("document.getElementById('btn-copy-tutor-invite-link')?.addEventListener('click'"), '링크 복사 핸들러가 없음');
  assert.ok(tutor.includes('vbRosterInviteLink(code)'), '초대 링크 생성은 기존 헬퍼를 재사용');
  assert.ok(tutor.includes('data-hub-goto-roster'), '학생 관리 이동 핸들러가 없음');
});

test('교사: 로그인 전 선생님으로 시작하기 → 로그인 직후 자동으로 선생님 역할 개설', () => {
  assert.ok(tutor.includes("const VB_PENDING_TUTOR_START_KEY = 'vb_pending_tutor_start_v1'"));
  // 비로그인 상태에서 버튼을 누르면 플래그를 남기고 Google 로그인 버튼을 클릭한다
  const handler = tutor.slice(tutor.indexOf("closest('[data-vb-self-onboard]')"), tutor.indexOf('async function vbHandleOAuthCallback()'));
  assert.ok(handler.includes('sessionStorage.setItem(VB_PENDING_TUTOR_START_KEY'));
  assert.ok(handler.includes("document.getElementById('btn-oauth-google')"));
  assert.ok(handler.includes('g.click()'));
  // OAuth 콜백에서 플래그를 확인해 vbSelfOnboardTutor 를 호출한다
  const cb = tutor.slice(tutor.indexOf('async function vbHandleOAuthCallback()'), tutor.indexOf('function initVocaBridgeConnectHub'));
  assert.ok(cb.includes('sessionStorage.getItem(VB_PENDING_TUTOR_START_KEY)'));
  assert.ok(cb.includes('await vbSelfOnboardTutor()'));
  // 기존 보안 경로(become_tutor RPC)는 그대로
  assert.ok(tutor.includes('rpc/become_tutor'));
});

test('학생 허브: 3탭 제거, 미로그인 화면은 로그인 한 장으로 가볍게', () => {
  assert.ok(!studentModal.includes('data-hub-tab='), 'data-hub-tab 탭 버튼이 남아 있음');
  assert.ok(!studentModal.includes('data-hub-panel='), 'data-hub-panel 패널이 남아 있음');
  assert.ok(!studentModal.includes('hub-stat-account'), '상태 카드 그리드가 남아 있음');
  const guest = studentModal.slice(studentModal.indexOf('<div id="hub-panel-guest"'), studentModal.indexOf('<div id="hub-panel-student"'));
  assert.ok(guest.includes('id="btn-oauth-google"'));
  assert.ok(guest.includes('id="hub-pending-invite-banner"'), '초대 도착 배너 유지');
});

test('학생 허브: 수동 초대코드 입력은 접힌 details 보조 입력으로만 제공', () => {
  const box = studentModal.slice(studentModal.indexOf('<details id="hub-student-invite-box"'), studentModal.indexOf('<details id="hub-student-group-box"'));
  assert.ok(!box.includes(' open'), '초대코드 입력은 기본 접힘 상태여야 함');
  assert.match(box, /<summary[^>]*>[^<]*초대코드[^<]*<\/summary>/);
  assert.match(student, /<input id="sync-invite-code" type="text" maxlength="200"/, '기존 maxlength 200 규격 유지');
  assert.ok(box.includes('id="btn-link-invite-code"'));
  const group = studentModal.slice(studentModal.indexOf('<details id="hub-student-group-box"'));
  assert.ok(group.startsWith('<details id="hub-student-group-box"') && group.includes('id="modal-group-code-input"'));
  assert.ok(group.includes('id="btn-modal-join-group"'));
});

test('학생: ?invite=CODE 는 이미 로그인했으면 즉시, 미로그인이면 로그인 직후 자동 연결 + 토스트', () => {
  assert.ok(student.includes('async function vbLinkStudentWithInvite('));
  // URL 초대 인식부: 기로그인 시 자동 연결 호출
  const initBlock = student.slice(student.indexOf('// 학생 앱 URL 초대 링크 자동 인식'), student.indexOf("else if (rm.length === 6)"));
  assert.ok(initBlock.includes('if (isCloudAuthenticated())'));
  assert.ok(initBlock.includes('await vbLinkStudentWithInvite(inv, { successMessage:'));
  assert.ok(initBlock.includes('vbOpenConnectHub(\'account\')'), '미로그인이면 로그인 화면을 연다');
  assert.ok(initBlock.includes('sessionStorage.setItem(VB_PENDING_INVITE_KEY, inv)'));
  // OAuth 콜백: 로그인 완료 후 자동 연결
  const cb = student.slice(student.indexOf('로그인 전 초대 링크로 들어왔다면'), student.indexOf("} catch (e) {\n        console.warn('[VocaBridge OAuth]'", student.indexOf('로그인 전 초대 링크로 들어왔다면')));
  assert.ok(cb.includes('await vbLinkStudentWithInvite(pendingCode'), 'OAuth 콜백 자동 연결을 헬퍼로 통일');
  assert.ok(cb.includes('선생님 반에 자동으로 연결되었습니다!'));
  // 수동 [연결] 버튼도 같은 헬퍼 사용
  const manual = student.slice(student.indexOf("const linkInviteBtn = document.getElementById('btn-link-invite-code')"), student.indexOf('// 15. V2 RELIABLE SYNC ENGINE'));
  assert.ok(manual.includes('await vbLinkStudentWithInvite(code'));
  // 연결 성공 시 서버 RPC 는 기존 link_student_by_invite_code 그대로
  assert.ok(student.includes('rpc/link_student_by_invite_code'));
});

test('학생: ?invite=CODE 초대 인식 블록이 TDZ 로 조용히 실패하지 않는다', () => {
  const block = student.slice(student.indexOf('// 학생 앱 URL 초대 링크 자동 인식'), student.indexOf('const bindRoomSend'));
  // liveRoomInviteToken 은 스크립트 뒤쪽에서 let 으로 선언되므로, 평가 중 동기 대입하면 ReferenceError 가 try/catch 에 먹혀 초대 처리가 통째로 사라진다.
  assert.ok(!/^\s*liveRoomInviteToken\s*=/m.test(block.replace(/try \{ liveRoomInviteToken = roomInvite\.token; \} catch \(e3\) \{\}/g, '')), '동기 코드에서 liveRoomInviteToken 을 할당하면 안 됨');
  assert.ok(block.includes('try { liveRoomInviteToken = roomInvite.token; } catch (e3) {}'), '토큰 대입은 setTimeout 콜백 안에서 해야 함');
});

test('공통: 토스트가 온보딩·약관 모달 위에 보이도록 z-index 보강', () => {
  for (const [name, html] of [['student', student], ['tutor', tutor]]) {
    assert.ok(html.includes('id="toast-container" class="fixed bottom-5 right-5 z-[10070]'), `${name}: 토스트 컨테이너 z-index`);
  }
});

test('학생 JS: 로그인 상태 패널 전환과 연결 상태 표시', () => {
  assert.match(student, /guestPanel\.hidden = authed;\s*\n\s*if \(studentPanel\) studentPanel\.hidden = !authed;/);
  assert.ok(student.includes("const statusEl = document.getElementById('hub-student-link-status');"));
  assert.ok(student.includes('function vbSetHubTab(tabName)'));
  assert.ok(student.includes("box.open = true;"), '학습 그룹 바로가기는 접힌 details 를 펼친다');
});
