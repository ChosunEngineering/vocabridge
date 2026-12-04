// VocaBridge V4 Shared Module: FSRS-6 Spaced Repetition Scheduler
// ---------------------------------------------------------------------------
// Algorithm & default parameters ported from open-spaced-repetition/ts-fsrs
// (https://github.com/open-spaced-repetition/ts-fsrs, MIT License,
//  Copyright (c) 2022 Open Spaced Repetition). See THIRD_PARTY_NOTICES.md.
// This file is the single source of truth: scripts/sync-shared.mjs injects it
// verbatim (minus `export`) into tutor/index.html and student/index.html.
// Card shape is backward compatible with V2/V3 ({stability, difficulty, reps,
// lapses, lastReview, dueAt, nextIntervalDays}).
// ---------------------------------------------------------------------------
export const FSRS6_DEFAULT_W = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
  1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542
];
export const FSRS_DAY_MS = 86400000;
export const FSRS_RETENTION_PRESETS = { relaxed: 0.85, standard: 0.9, exam: 0.95 };
const FSRS_S_MIN = 0.001;
const FSRS_RELEARN_MS = 10 * 60 * 1000; // Again -> 10분 후 재확인 (ts-fsrs 기본 relearning step)
const FSRS_MAX_INTERVAL_DAYS = 365;

function fsrsClamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
function fsrsDecay(w) { return -w[20]; }
function fsrsFactor(w) { const d = fsrsDecay(w); return Math.pow(0.9, 1 / d) - 1; }

export function forgettingCurve(elapsedDays, stability, w = FSRS6_DEFAULT_W) {
  if (!(stability > 0)) return 0;
  return Math.pow(1 + fsrsFactor(w) * Math.max(0, elapsedDays) / stability, fsrsDecay(w));
}

export function nextIntervalDays(stability, desiredRetention = 0.9, w = FSRS6_DEFAULT_W) {
  const r = fsrsClamp(desiredRetention, 0.7, 0.97);
  const raw = (stability / fsrsFactor(w)) * (Math.pow(r, 1 / fsrsDecay(w)) - 1);
  return fsrsClamp(Math.round(raw), 1, FSRS_MAX_INTERVAL_DAYS);
}

function initStability(g, w) { return Math.max(w[g - 1], 0.1); }
function initDifficulty(g, w) { return w[4] - Math.exp(w[5] * (g - 1)) + 1; }

function nextDifficulty(d, g, w) {
  const delta = -w[6] * (g - 3);
  const damped = d + delta * (10 - d) / 9;               // linear damping
  const reverted = w[7] * initDifficulty(4, w) + (1 - w[7]) * damped; // mean reversion
  return fsrsClamp(reverted, 1, 10);
}

function recallStability(d, s, r, g, w) {
  const hard = g === 2 ? w[15] : 1;
  const easy = g === 4 ? w[16] : 1;
  return s * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(s, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) * hard * easy);
}

function forgetStability(d, s, r, w) {
  const sf = w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]);
  return Math.min(sf, s / Math.exp(w[17] * w[18]));
}

function shortTermStability(s, g, w) {
  let inc = Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(s, -w[19]);
  if (g >= 3) inc = Math.max(inc, 1);
  return s * inc;
}

// 결정적 fuzz: 같은 단어를 같은 날 몰아서 복습하지 않도록 간격을 ±5% 분산 (ts-fsrs fuzz 아이디어)
function fuzzInterval(days, seedStr) {
  if (days < 3 || !seedStr) return days;
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
  const u = ((h >>> 0) % 10000) / 10000; // 0..1
  const delta = Math.max(1, Math.round(days * 0.05));
  return fsrsClamp(days + Math.round((u * 2 - 1) * delta), 1, FSRS_MAX_INTERVAL_DAYS);
}

function normalizeCard(prevCard) {
  const c = Object.assign({ stability: 0, difficulty: 0, reps: 0, lapses: 0, lastReview: 0 }, prevCard || {});
  if (!Number.isFinite(c.stability) || c.stability < 0) c.stability = 0;
  if (!Number.isFinite(c.difficulty)) c.difficulty = 0;
  if (!Number.isFinite(c.reps) || c.reps < 0) c.reps = 0;
  if (!Number.isFinite(c.lapses) || c.lapses < 0) c.lapses = 0;
  if (!Number.isFinite(c.lastReview) || c.lastReview < 0) c.lastReview = 0;
  return c;
}

export function calcRetrievability(card, nowMs = Date.now(), w = FSRS6_DEFAULT_W) {
  if (!card || !card.lastReview || !(card.stability > 0)) return null;
  const elapsedDays = Math.max(0, (nowMs - card.lastReview) / FSRS_DAY_MS);
  return Math.round(forgettingCurve(elapsedDays, card.stability, w) * 100);
}

/**
 * rating: 1=Again(모름) 2=Hard(불확실) 3=Good(앎) 4=Easy(완전 숙지)
 * opts: { desiredRetention=0.9, w=FSRS6_DEFAULT_W, fuzzSeed='' }
 */
export function scheduleNextCard(prevCard, rating, nowMs = Date.now(), opts = {}) {
  const w = Array.isArray(opts.w) && opts.w.length >= 21 ? opts.w : FSRS6_DEFAULT_W;
  const retention = Number.isFinite(opts.desiredRetention) ? opts.desiredRetention : 0.9;
  const g = fsrsClamp(Math.round(Number(rating) || 1), 1, 4);
  const prev = normalizeCard(prevCard);
  const isNew = prev.reps === 0 || !(prev.stability > 0) || !prev.lastReview;

  let S, D;
  if (isNew) {
    S = initStability(g, w);
    D = fsrsClamp(initDifficulty(g, w), 1, 10);
  } else {
    const d0 = fsrsClamp(prev.difficulty || initDifficulty(3, w), 1, 10);
    const elapsedDays = Math.max(0, (nowMs - prev.lastReview) / FSRS_DAY_MS);
    if (elapsedDays < 1) {
      S = shortTermStability(prev.stability, g, w);
    } else {
      const r = forgettingCurve(elapsedDays, prev.stability, w);
      S = g === 1 ? forgetStability(d0, prev.stability, r, w) : recallStability(d0, prev.stability, r, g, w);
    }
    D = nextDifficulty(d0, g, w);
  }
  S = fsrsClamp(S, FSRS_S_MIN, 36500);

  const lapses = prev.lapses + (g === 1 && !isNew ? 1 : 0);
  let intervalDays;
  let dueAt;
  if (g === 1) {
    intervalDays = 0;
    dueAt = nowMs + FSRS_RELEARN_MS;
  } else {
    intervalDays = fuzzInterval(nextIntervalDays(S, retention, w), opts.fuzzSeed ? `${opts.fuzzSeed}:${prev.reps}` : '');
    dueAt = nowMs + intervalDays * FSRS_DAY_MS;
  }
  return {
    stability: Math.round(S * 1000) / 1000,
    difficulty: Math.round(D * 100) / 100,
    reps: prev.reps + 1,
    lapses,
    lastReview: nowMs,
    lastRating: g,
    nextIntervalDays: intervalDays,
    dueAt,
    algo: 'fsrs6'
  };
}

/** 버튼 위에 "10분 / 2일 / 5일 / 12일" 처럼 다음 간격 미리보기 (Anki 방식) */
export function previewIntervals(prevCard, nowMs = Date.now(), opts = {}) {
  const out = {};
  [1, 2, 3, 4].forEach((g) => {
    const c = scheduleNextCard(prevCard, g, nowMs, Object.assign({}, opts, { fuzzSeed: '' }));
    out[g] = c.dueAt - nowMs;
  });
  return out;
}

export function formatIntervalKo(ms) {
  if (!Number.isFinite(ms)) return '-';
  if (ms < 3600000) return `${Math.max(1, Math.round(ms / 60000))}분`;
  if (ms < FSRS_DAY_MS) return `${Math.round(ms / 3600000)}시간`;
  const d = Math.round(ms / FSRS_DAY_MS);
  if (d < 30) return `${d}일`;
  if (d < 365) return `${Math.round(d / 30 * 10) / 10}개월`;
  return `${Math.round(d / 365 * 10) / 10}년`;
}

/**
 * 시험 응답 → FSRS 등급 자동 산출 (정답 여부 + 응답 지연 = 망설임 진단)
 * 오답/미응답 → 1, 정답이지만 망설임(>= hesitantSec) → 2, 정답 보통 → 3, 정답 즉답(<= fastSec) → 4
 * 주관식(spelling)은 입력 시간이 필요하므로 기준을 1.6배 완화.
 */
export function implicitRating({ isCorrect, latencySec, qType } = {}) {
  if (!isCorrect) return 1;
  const lat = Number(latencySec);
  if (!Number.isFinite(lat) || lat <= 0) return 3;
  const k = qType === 'spelling' ? 1.6 : 1;
  if (lat >= 8 * k) return 2;
  if (lat <= 3 * k) return 4;
  return 3;
}

/** 같은 시험에서 한 단어가 여러 문항에 나오면 가장 낮은 등급 하나만 반영 */
export function aggregateRatings(entries) {
  const byWord = {};
  (entries || []).forEach((e) => {
    if (!e || !e.wordId) return;
    byWord[e.wordId] = byWord[e.wordId] ? Math.min(byWord[e.wordId], e.rating) : e.rating;
  });
  return byWord;
}

/** 앞으로 n일 동안 날짜별 복습 예정 단어 수 (0번째 = 오늘, 밀린 복습 포함) */
export function forecastDue(cardMap, nowMs = Date.now(), days = 7, validIds = null) {
  const counts = new Array(days).fill(0);
  const start = new Date(nowMs); start.setHours(0, 0, 0, 0);
  const startMs = start.getTime();
  Object.keys(cardMap || {}).forEach((id) => {
    if (validIds && !validIds.has(id)) return;
    const c = cardMap[id];
    if (!c || !Number.isFinite(c.dueAt)) return;
    const idx = Math.max(0, Math.floor((c.dueAt - startMs) / FSRS_DAY_MS));
    if (idx < days) counts[idx] += 1;
  });
  return counts;
}

/** Anki의 leech 개념: 반복해서 잊어버리는 단어 (lapses >= threshold) */
export function isLeech(card, threshold = 4) {
  return Boolean(card && Number(card.lapses) >= threshold);
}
