import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  scheduleNextCard, calcRetrievability, previewIntervals, formatIntervalKo, implicitRating,
  aggregateRatings, forecastDue, isLeech, nextIntervalDays, FSRS6_DEFAULT_W
} from '../../shared/fsrs-engine.mjs';

const DAY = 86400000;
const T0 = 1_700_000_000_000;

test('FSRS-6: 21 default params and first-review stability equals w[g-1]', () => {
  assert.equal(FSRS6_DEFAULT_W.length, 21);
  for (const g of [1, 2, 3, 4]) {
    const c = scheduleNextCard(null, g, T0);
    assert.ok(Math.abs(c.stability - Math.max(FSRS6_DEFAULT_W[g - 1], 0.1)) < 0.001);
    assert.ok(c.difficulty >= 1 && c.difficulty <= 10);
  }
});

test('FSRS-6: R at due date ≈ desired retention, and higher retention => shorter interval', () => {
  const c = scheduleNextCard(scheduleNextCard(null, 3, T0), 3, T0 + 2 * DAY);
  const r = calcRetrievability(c, c.dueAt);
  assert.ok(r >= 88 && r <= 92, `r=${r}`);
  assert.ok(nextIntervalDays(20, 0.95) < nextIntervalDays(20, 0.9));
  assert.ok(nextIntervalDays(20, 0.9) < nextIntervalDays(20, 0.85));
});

test('FSRS-6: Again -> 10min relearn + lapse; Good grows stability; Easy > Good > Hard', () => {
  let c = scheduleNextCard(null, 3, T0);
  c = scheduleNextCard(c, 3, c.dueAt);
  const again = scheduleNextCard(c, 1, c.dueAt);
  assert.equal(again.lapses, 1);
  assert.equal(again.dueAt - c.dueAt, 10 * 60 * 1000);
  assert.ok(again.stability < c.stability);
  const p = previewIntervals(c, c.dueAt);
  assert.ok(p[1] < p[2] && p[2] <= p[3] && p[3] < p[4]);
  assert.equal(formatIntervalKo(p[1]), '10분');
});

test('FSRS-6: legacy V3 card shape (no algo field) is accepted', () => {
  const legacy = { stability: 2.5, difficulty: 5, reps: 1, lapses: 0, lastReview: T0, dueAt: T0 + 2.5 * DAY, nextIntervalDays: 2.5 };
  const c = scheduleNextCard(legacy, 3, T0 + 3 * DAY);
  assert.equal(c.reps, 2);
  assert.ok(c.stability > legacy.stability);
  assert.equal(c.algo, 'fsrs6');
  const bad = scheduleNextCard({ stability: NaN, difficulty: 'x', reps: -1 }, 3, T0);
  assert.ok(Number.isFinite(bad.stability) && Number.isFinite(bad.dueAt));
});

test('Implicit rating from correctness + latency (hesitation diagnosis)', () => {
  assert.equal(implicitRating({ isCorrect: false, latencySec: 1 }), 1);
  assert.equal(implicitRating({ isCorrect: true, latencySec: 9 }), 2);
  assert.equal(implicitRating({ isCorrect: true, latencySec: 5 }), 3);
  assert.equal(implicitRating({ isCorrect: true, latencySec: 2 }), 4);
  assert.equal(implicitRating({ isCorrect: true, latencySec: 9, qType: 'spelling' }), 3);
  assert.deepEqual(aggregateRatings([{ wordId: 'a', rating: 4 }, { wordId: 'a', rating: 2 }, { wordId: 'b', rating: 3 }]), { a: 2, b: 3 });
});

test('Forecast buckets overdue into today, leech threshold', () => {
  const now = new Date(2026, 0, 10, 12).getTime();
  const counts = forecastDue({ a: { dueAt: now - 5 * DAY }, b: { dueAt: now + DAY }, c: { dueAt: now + 30 * DAY }, z: { dueAt: now } }, now, 7, new Set(['a', 'b', 'c']));
  assert.deepEqual(counts, [1, 1, 0, 0, 0, 0, 0]);
  assert.equal(isLeech({ lapses: 4 }), true);
  assert.equal(isLeech({ lapses: 3 }), false);
});

test('Inline FSRS engine in tutor/student HTML matches shared/fsrs-engine.mjs', () => {
  execFileSync(process.execPath, ['scripts/sync-shared.mjs', '--check'], { stdio: 'pipe' });
});
