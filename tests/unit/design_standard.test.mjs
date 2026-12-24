import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

// 화면 값은 scripts/design-scale.mjs 의 표에 있는 것만 쓴다. 새 글자 크기·모서리·간격을 임의로 넣으면 여기서 걸린다.
// 기준의 이유와 출처는 docs/design-standard.md
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('모든 화면의 글자 크기·굵기·모서리·간격이 기준표 안에 있다', () => {
  let out = '';
  try {
    out = execFileSync('node', ['scripts/design-scale.mjs'], { cwd: new URL('../../', import.meta.url), encoding: 'utf8' });
  } catch (e) {
    assert.fail(`기준 밖 값이 있습니다. node scripts/design-scale.mjs --fix 로 맞추세요.\n${String(e.stdout || e).slice(0, 2000)}`);
  }
  assert.match(out, /기준 밖 값 0개/);
});

test('공용 부품의 버튼은 44px 이상이고 입력칸 글자는 17px이다', () => {
  const css = read('shared/base-ui.css');
  const rule = (sel) => (css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.]/g, '\\.')}[^{\\n]*\\{([^}]*)\\}`)) || [])[1] || '';
  assert.match(rule('.u-btn'), /min-height:44px/);
  assert.match(rule('.u-input'), /font-size:17px/);
});
