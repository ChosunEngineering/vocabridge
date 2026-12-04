import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleNextCard, calcRetrievability } from '../../shared/fsrs-engine.mjs';
import { analyzeMorphology, findConfusables } from '../../shared/morphology-engine.mjs';
import { canTransitionStatus, gradeExamSubmission } from '../../shared/exam-engine.mjs';

test('FSRS increases stability on Good/Easy and decreases on Again', () => {
  const now = 1_700_000_000_000;
  const c1 = scheduleNextCard(null, 4, now);
  assert.ok(c1.stability >= 5.0);
  assert.equal(calcRetrievability(c1, now), 100);
  const c2 = scheduleNextCard(c1, 1, now + 86400000);
  assert.ok(c2.stability < c1.stability);
  assert.equal(c2.lapses, 1);
});

test('Morphology & Confusable engine detects prefix/suffix and conform<->confirm', () => {
  const m = analyzeMorphology('compliance');
  assert.equal(m.prefix.part, 'com-');
  assert.equal(m.suffix.part, '-ance');
  const pool = [
    { id: '1', word: 'conform', meaning: '순응하다' },
    { id: '2', word: 'confirm', meaning: '확인하다' },
    { id: '3', word: 'revenue', meaning: '수익' }
  ];
  const confs = findConfusables(pool[0], pool, 3);
  assert.deepEqual(confs.map(c => c.word), ['confirm']);
});

test('Exam state machine & grading enforces valid transitions and exact scores', () => {
  assert.equal(canTransitionStatus('assigned', 'submitted'), true);
  assert.equal(canTransitionStatus('submitted', 'in_progress'), false);
  const res = gradeExamSubmission([
    { wordObj: { id: 'w1' }, qType: 'meaning', correctAnswer: '준수하다' },
    { wordObj: { id: 'w2' }, qType: 'spelling', correctAnswer: 'comply' }
  ], { 0: '준수하다', 1: 'COMPLY' }, 80);
  assert.equal(res.score, 100);
  assert.equal(res.passed, true);
  assert.equal(res.wrongWordIds.length, 0);
});
