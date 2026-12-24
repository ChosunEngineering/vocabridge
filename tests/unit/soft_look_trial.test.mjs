// 시험 디자인(?look=soft): 기본은 꺼져 있고, 기존 화면·동작을 바꾸지 않는지 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildTodayPlan } from '../../shared/study-plan.mjs';

const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const student = read('student/index.html');
const src = read('shared/soft-ui.mjs');

function load(input, softOn = true) {
  const body = src.replace(/^import .*$/m, '');
  return new Function('buildTodayPlan', 'todayPlanInput', 'esc', 'document',
    `${body}; return { vbSoftOn, vbSoftHome, vbSoftBridge };`)(
    buildTodayPlan, () => input,
    (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
    { documentElement: { classList: { contains: () => softOn } } });
}
const base = { pendingExams: [], dueWords: 0, newWordsAvailable: 100, grammarDue: 0, grammarNext: { unitId: 'u1', code: 'UNIT 01', title: '동사 자리' }, log: null };

function runHead(html, search, stored) {
  const code = html.match(/<script>\s*\/\* 시험 디자인[\s\S]*?\*\/([\s\S]*?)<\/script>/)[1];
  const store = stored ? { vb_look: stored } : {};
  const classes = [];
  new Function('location', 'localStorage', 'document', code)(
    { search },
    { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    { documentElement: { classList: { add: (c) => classes.push(c) } }, querySelector: () => null });
  return { on: classes.includes('vb-soft'), store };
}

test('시험 디자인은 기본으로 꺼져 있고, 켜면 기억되며, basic 으로 꺼진다', () => {
  for (const html of [student, read('index.html')]) {
    assert.equal(runHead(html, '').on, false);
    const on = runHead(html, '?invite=ABC&look=soft');
    assert.equal(on.on, true);
    assert.equal(on.store.vb_look, 'soft');
    assert.equal(runHead(html, '', 'soft').on, true);
    const off = runHead(html, '?look=basic', 'soft');
    assert.equal(off.on, false);
    assert.equal(off.store.vb_look, undefined);
  }
});

test('시험 디자인 CSS 는 vb-soft 표시나 전용 클래스 안에서만 적용된다', () => {
  const css = read('shared/soft-ui.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '');
  for (const m of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    for (const sel of m[1].split(',')) assert.match(sel.trim(), /^html\.vb-soft|\.vb-soft-/, sel.trim());
  }
});

test('선생님 앱에는 넣지 않는다', () => {
  assert.ok(!read('tutor/index.html').includes('vb-soft'));
});

test('받은 시험이 있으면 시험이 가장 먼저, 나머지 할 일도 빠짐없이 나온다', () => {
  const input = { ...base, dueWords: 18, pendingExams: [{ id: 'a"1', title: 'DAY 4', dueDate: '' }] };
  const html = load(input).vbSoftHome();
  assert.ok(html.indexOf('data-today-action="exam"') < html.indexOf('data-today-action="review"'));
  assert.ok(html.includes('data-today-arg="a&quot;1"'));
  for (const r of buildTodayPlan(input).rows) assert.equal(html.split(`data-today-action="${r.action}"`).length, 2, r.id);
});

test('복습만 남으면 단어 수를 말하고, 모두 마치면 시작 버튼이 없다', () => {
  assert.match(load({ ...base, dueWords: 18 }).vbSoftHome(), /잊기 직전인 단어<br>18개/);
  const fresh = load(base).vbSoftHome();
  assert.match(fresh, /0 \/ 2 완료/);
  assert.ok(!fresh.includes('마친 일'));
  const now = new Date();
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const done = load({ ...base, log: { day, newWords: 999, reviews: 5, grammar: 999, exams: 1 } }).vbSoftHome();
  assert.match(done, /모두 마쳤어요/);
  assert.ok(!done.includes('data-today-action'));
});
