// VocaBridge V7: grammar units + grammar review (FSRS) engine
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  GRAMMAR_UNITS, GRAMMAR_GROUPS, GRAMMAR_UNIT_MAP, grammarItemKey, getGrammarItem,
  grammarUnitStats, recordGrammarAnswer, grammarReviewQueue, grammarReviewCounts, normalizeGrammarSrs
} from '../../shared/grammar-engine.mjs';

const MIN = 60000;

test('curriculum: 31 units, every unit in exactly one group, 8+ drills each', () => {
  assert.equal(GRAMMAR_UNITS.length, 31);
  const grouped = GRAMMAR_GROUPS.flatMap((g) => g.units);
  assert.equal(new Set(grouped).size, GRAMMAR_UNITS.length);
  GRAMMAR_UNITS.forEach((u) => {
    assert.ok(grouped.includes(u.id), u.id);
    assert.ok(u.drills.filter((d) => d.type !== 'error').length >= 8, `${u.id} has too few drills`);
    assert.ok(u.decisionSteps.length >= 3 && u.traps.length >= 2, u.id);
  });
  ['g9', 'g10', 'g11', 'g12', 'g13', 'g14', 'g15', 'g16', 'g17', 'g18', 'g19', 'g20', 'g21', 'g22', 'g23', 'g24', 'g25', 'g26', 'g27', 'g28', 'g29', 'g30', 'g31'].forEach((id) => assert.ok(GRAMMAR_UNIT_MAP[id], id));
});

test('every drill has one blank (or 4-5 numbered underlines), unique options and the answer among them', () => {
  GRAMMAR_UNITS.forEach((u) => u.drills.forEach((d, i) => {
    if (d.type === 'error') {
      const marks = (d.q.match(/[①②③④⑤]\[[^\]]+\]/g) || []).map((m) => m[0]);
      assert.ok(marks.length >= 4 && marks.length <= 5, `${u.id}#${i} underline count`);
      assert.deepEqual(marks, d.opts, `${u.id}#${i} markers match options`);
      assert.ok(d.fix && d.fix.length > 0, `${u.id}#${i} fix`);
    } else {
      assert.equal(d.q.split('______').length, 2, `${u.id}#${i} blank`);
      assert.equal(d.opts.length, 4, `${u.id}#${i} opts`);
    }
    assert.equal(new Set(d.opts).size, 4, `${u.id}#${i} unique`);
    assert.ok(d.opts.includes(d.ans), `${u.id}#${i} answer`);
    assert.ok(d.exp && d.exp.length > 5, `${u.id}#${i} explanation`);
  }));
});

test('unit stats count answered/correct and done', () => {
  const u = GRAMMAR_UNIT_MAP.g9;
  const ans = { 0: u.drills[0].ans, 1: 'wrong' };
  const s = grammarUnitStats(u, ans);
  assert.deepEqual([s.answered, s.correct, s.done], [2, 1, false]);
  const all = Object.fromEntries(u.drills.map((d, i) => [i, d.ans]));
  assert.equal(grammarUnitStats(u, all).done, true);
});

test('wrong answer → wrong list + FSRS Again card; correct later → removed, scheduled days out', () => {
  const key = grammarItemKey('g11', 3);
  assert.equal(getGrammarItem(key).unit.id, 'g11');
  let s = recordGrammarAnswer({}, key, false, 0);
  assert.deepEqual(s.wrong, [key]);
  assert.equal(s.cards[key].lastRating, 1);
  assert.equal(s.cards[key].dueAt, 10 * MIN);
  assert.deepEqual(grammarReviewCounts(s, 0), { total: 1, wrong: 1, due: 0 });
  s = recordGrammarAnswer(s, key, true, 20 * MIN);
  assert.deepEqual(s.wrong, []);
  assert.ok(s.cards[key].dueAt > 20 * MIN + 86400000 * 0.5);
  assert.equal(grammarReviewQueue(s, 21 * MIN).length, 0);
  assert.deepEqual(grammarReviewQueue(s, s.cards[key].dueAt), [key]);
});

test('review queue puts wrong items first and ignores unknown keys', () => {
  let s = recordGrammarAnswer({}, 'g1:0', true, 0);
  s = recordGrammarAnswer(s, 'g2:1', false, 0);
  s.cards['g99:0'] = { dueAt: 0 };
  s.wrong.push('nope');
  s = normalizeGrammarSrs(s);
  const q = grammarReviewQueue(s, 365 * 86400000);
  assert.deepEqual(q, ['g2:1', 'g1:0']);
});

test('both apps embed the synced grammar engine and the v7 grammar UI', () => {
  for (const app of ['tutor', 'student']) {
    const html = fs.readFileSync(new URL(`../../${app}/index.html`, import.meta.url), 'utf8');
    assert.ok(html.includes('/* @vb-shared:grammar-engine:begin */'), app);
    assert.ok(html.includes('function renderGrammarReviewPanel'), app);
    assert.ok(html.includes('recordGrammarAnswer(state.grammarSrs'), app);
    assert.ok(html.includes('grammarSrs: state.grammarSrs'), app);
  }
});
