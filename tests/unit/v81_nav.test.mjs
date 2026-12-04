import test from 'node:test';
import assert from 'node:assert/strict';
import { vbNavScreenKey, vbNavPushScreen, vbNavPrevScreen, vbDetectViewportProfile, vbGetAdaptiveMobileTabs } from '../../shared/nav-ui.mjs';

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

test('student mobile tabs adapt 3 -> 4 -> 5 slots by phone width', () => {
  const xsTabs = vbGetAdaptiveMobileTabs(false, [], 2, 5, vbDetectViewportProfile(360, 740, true));
  const smTabs = vbGetAdaptiveMobileTabs(false, [], 2, 5, vbDetectViewportProfile(390, 844, true));
  const lgTabs = vbGetAdaptiveMobileTabs(false, [], 2, 5, vbDetectViewportProfile(430, 932, true));
  assert.deepEqual(xsTabs.map((t) => t.id), ['inbox', 'exam', 'study']);
  assert.deepEqual(smTabs.map((t) => t.id), ['inbox', 'study', 'grammar', 'exam']);
  assert.deepEqual(lgTabs.map((t) => t.id), ['inbox', 'study', 'grammar', 'exam', 'wrong']);
});
