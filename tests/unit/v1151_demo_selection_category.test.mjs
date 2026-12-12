// v11.5.1: 첫 화면 예시 선택 6단어 제거 · 교재 출처(ETS)가 드러나던 분류 이름 변경
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const apps = ['tutor/index.html', 'student/index.html'].map((p) => [p, readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')]);

for (const [name, html] of apps) {
  test(`${name}: 기본 상태에 예시 단어가 미리 선택돼 있지 않다`, () => {
    assert.match(html, /selectedWordIds: \[\],\n\s+filterCategory: '전체'/);
    assert.match(html, /selectedWordIds: isLegacyDemoSelection\(parsed\.selectedWordIds\) \? \[\]/);
  });
  test(`${name}: 화면에 보이는 분류·안내 문구에 'ETS 기출'이 없다(이전 이름은 자동 변환용으로만 남음)`, () => {
    const hits = html.split('\n').filter((l) => l.includes('ETS 기출'));
    assert.deepEqual(hits.map((l) => l.trim()), ["'ETS 기출 LC/RC 리뷰': 'TOEIC 실전 LC/RC 리뷰'"]);
    assert.ok(html.includes("'TOEIC 실전 LC/RC 리뷰',"));
  });
}

test('예전 예시 선택만 비우고 직접 고른 선택은 유지한다', () => {
  const html = apps[0][1];
  const src = html.slice(html.indexOf('const LEGACY_DEMO_SELECTION'), html.indexOf('function isLegacyDemoStudent'));
  const isLegacyDemoSelection = new Function(`${src}; return isLegacyDemoSelection;`)();
  assert.equal(isLegacyDemoSelection(['w1', 'w2', 'w3', 'w22', 'w29', 'w36']), true);
  assert.equal(isLegacyDemoSelection(['w1', 'w2', 'w3']), false);
  assert.equal(isLegacyDemoSelection(['w1', 'w2', 'w3', 'w22', 'w29', 'w37']), false);
  assert.equal(isLegacyDemoSelection(undefined), false);
});
