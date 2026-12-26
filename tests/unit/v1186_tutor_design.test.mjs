import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const tutor = readFileSync(new URL('../../tutor/index.html', import.meta.url), 'utf8');
const student = readFileSync(new URL('../../student/index.html', import.meta.url), 'utf8');

test('모든 창은 공용 창 부품을 쓴다', () => {
  for (const [name, html, ids] of [
    ['tutor', tutor, ['sync-modal', 'assign-modal', 'confirm-modal', 'peer-modal', 'word-modal', 'day-range-modal']],
    ['student', student, ['sync-modal', 'confirm-modal']]
  ]) {
    for (const id of ids) {
      const at = html.indexOf(`<div id="${id}"`);
      assert.ok(at > 0, `${name}: ${id} 없음`);
      assert.ok(html.slice(at, at + 700).includes('u-dialog'), `${name}: ${id} 가 공용 창 부품을 쓰지 않음`);
    }
  }
});

test('숨긴 부품은 부품의 display 보다 먼저 숨는다', () => {
  for (const html of [tutor, student]) assert.ok(html.includes('.hidden:is(.u-btn,.u-stack,.u-box,.u-progress){display:none}'));
});

test('학생 한 명에게 버튼 하나만 두고 나머지는 더보기에 둔다', () => {
  const at = tutor.indexOf('function renderTutorRoster()');
  const fn = tutor.slice(at, tutor.indexOf('\n    function ', at + 40));
  assert.equal((fn.match(/vb-ro-act u-btn/g) || []).length, 1);
  assert.ok(fn.includes('u-menu'));
});
