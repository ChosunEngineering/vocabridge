import test from 'node:test';
import assert from 'node:assert/strict';
import { vbNavScreenKey, vbNavPushScreen, vbNavPrevScreen, vbDetectViewportProfile, vbMenuItems, vbMenuTitle } from '../../shared/nav-ui.mjs';

test('screen key follows role + tab', () => {
  assert.equal(vbNavScreenKey({ role: 'tutor', tutorTab: 'bank', studentTab: 'inbox' }), 'tutor:bank');
  assert.equal(vbNavScreenKey({ role: 'student', tutorTab: 'bank', studentTab: 'study' }), 'student:study');
});

test('screen stack keeps one entry per screen and caps length', () => {
  let st = [];
  for (const tab of ['inbox', 'study', 'grammar', 'study']) st = vbNavPushScreen(st, { key: `student:${tab}`, role: 'student', tab });
  assert.deepEqual(st.map((x) => x.tab), ['inbox', 'grammar', 'study']);
  for (let i = 0; i < 30; i += 1) st = vbNavPushScreen(st, { key: `k${i}`, role: 'student', tab: String(i) }, 5);
  assert.equal(st.length, 5);
});

test('previous screen skips other role and current screen', () => {
  const st = [{ key: 'tutor:bank', role: 'tutor', tab: 'bank' }, { key: 'student:inbox', role: 'student', tab: 'inbox' }, { key: 'student:study', role: 'student', tab: 'study' }];
  assert.equal(vbNavPrevScreen(st, { key: 'student:study', role: 'student' }).tab, 'inbox');
  assert.equal(vbNavPrevScreen(st, { key: 'tutor:study', role: 'tutor' }).tab, 'bank');
  assert.equal(vbNavPrevScreen([], { key: 'x', role: 'student' }), null);
});

test('viewport profile detects phone-xs/sm/lg, landscape phone, tablet, laptop, desktop', () => {
  assert.equal(vbDetectViewportProfile(360, 740, true).env, 'phone-xs');
  assert.equal(vbDetectViewportProfile(390, 844, true).env, 'phone-sm');
  assert.equal(vbDetectViewportProfile(430, 932, true).env, 'phone-lg');
  assert.equal(vbDetectViewportProfile(740, 360, true).env, 'phone-land');
  assert.equal(vbDetectViewportProfile(820, 1180, true).env, 'tablet');
  assert.equal(vbDetectViewportProfile(1180, 760, false).env, 'laptop');
  assert.equal(vbDetectViewportProfile(1440, 900, false).env, 'desktop');
});

test('메뉴: 학생 4개, 선생님 5개이고 화면 크기에 따라 달라지지 않는다', () => {
  assert.deepEqual(vbMenuItems(false, 2).map((t) => t.label), ['오늘', '단어', '듣기', '문법', '복습']);
  assert.deepEqual(vbMenuItems(true, 2).map((t) => t.label), ['단어장', '결과', '학생', '수업', '문법']);
  assert.equal(vbMenuItems.length, 2);
  assert.equal(vbMenuItems(false, 2)[0].count, 2);
  assert.ok(vbMenuItems(true, 2).every((t) => !t.count));
});

test('메뉴: 모든 화면이 메뉴 하나에 속하고 제목은 메뉴 이름과 같다', () => {
  for (const tab of ['inbox', 'exam', 'study', 'listen', 'grammar', 'wrong']) assert.equal(vbMenuItems(false, 0).filter((t) => t.members.includes(tab)).length, 1, tab);
  assert.equal(vbMenuTitle(false, 'wrong'), '복습');
  assert.equal(vbMenuTitle(false, 'exam'), '시험');
  assert.equal(vbMenuTitle(true, 'requests'), '결과');
});
