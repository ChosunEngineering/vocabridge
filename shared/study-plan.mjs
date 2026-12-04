// VocaBridge V8 Shared Module: daily study plan + learning report (pure functions)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) into both apps.
// "오늘의 학습"은 게임 요소 없이 할 일 목록만 보여 준다: 받은 시험 → 단어 복습 →
// 새 단어 → 문법 복습 → 문법 연습. 기록은 오늘 하루치만 남기고 날짜가 바뀌면 비운다.
// ---------------------------------------------------------------------------
import { calcRetrievability, isLeech } from './fsrs-engine.mjs';

export const DAILY_NEW_WORDS = 20;
export const DAILY_GRAMMAR_ITEMS = 10;

const toCount = (v) => Math.max(0, Math.floor(Number(v) || 0));

/** 기기 시간대 기준 날짜 키 (YYYY-MM-DD) */
export function planDayKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function normalizeDailyLog(log, nowMs = Date.now()) {
  const day = planDayKey(nowMs);
  const l = log && typeof log === 'object' && log.day === day ? log : {};
  return { day, newWords: toCount(l.newWords), reviews: toCount(l.reviews), grammar: toCount(l.grammar), exams: toCount(l.exams) };
}

export function bumpDailyLog(log, field, by = 1, nowMs = Date.now()) {
  const l = normalizeDailyLog(log, nowMs);
  if (Object.prototype.hasOwnProperty.call(l, field) && field !== 'day') l[field] = Math.max(0, l[field] + Math.trunc(Number(by) || 0));
  return l;
}

/** 마감일까지 남은 날 (오늘 0, 지남 음수, 없으면 null) */
export function daysUntil(dueDate, nowMs = Date.now()) {
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(dueDate))) return null;
  const today = planDayKey(nowMs);
  const diff = Math.round((Date.parse(`${dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
  return Number.isFinite(diff) ? diff : null;
}

/**
 * 오늘의 학습 목록.
 * input = { pendingExams: [{id,title,dueDate}], dueWords, newWordsAvailable, grammarDue,
 *           grammarNext: {unitId, code, title} | null, log, dailyNew, dailyGrammar, nowMs }
 * 각 행: { id, label, detail, done, action, arg }
 */
export function buildTodayPlan(input = {}) {
  const nowMs = Number.isFinite(input.nowMs) ? input.nowMs : Date.now();
  const log = normalizeDailyLog(input.log, nowMs);
  const dailyNew = toCount(input.dailyNew) || DAILY_NEW_WORDS;
  const dailyGrammar = toCount(input.dailyGrammar) || DAILY_GRAMMAR_ITEMS;
  const rows = [];

  const exams = (Array.isArray(input.pendingExams) ? input.pendingExams : [])
    .map((a) => ({ ...a, left: daysUntil(a.dueDate, nowMs) }))
    .sort((a, b) => (a.left ?? 999) - (b.left ?? 999));
  if (exams.length) {
    const first = exams[0];
    const when = first.left == null ? '' : (first.left < 0 ? '마감 지남' : (first.left === 0 ? '오늘 마감' : `마감 ${first.left}일 전`));
    rows.push({ id: 'exam', label: '받은 시험 풀기', detail: `${exams.length}개 남음${when ? ` · ${when}` : ''}`, done: false, action: 'exam', arg: first.id, urgent: first.left != null && first.left <= 0 });
  } else if (log.exams > 0) {
    rows.push({ id: 'exam', label: '받은 시험 풀기', detail: `오늘 ${log.exams}개 제출`, done: true, action: null, arg: null });
  }

  const due = toCount(input.dueWords);
  rows.push(due > 0
    ? { id: 'review', label: '단어 복습', detail: `${due}개 · 잊기 직전인 단어부터`, done: false, action: 'review', arg: null }
    : { id: 'review', label: '단어 복습', detail: log.reviews ? `오늘 ${log.reviews}개 복습 완료` : '지금 복습할 단어 없음', done: true, action: null, arg: null });

  if (toCount(input.newWordsAvailable) > 0 || log.newWords > 0) {
    const doneNew = log.newWords >= dailyNew;
    rows.push({ id: 'new', label: '새 단어', detail: `${Math.min(log.newWords, dailyNew)} / ${dailyNew}개`, done: doneNew, action: doneNew ? null : 'new', arg: Math.max(1, dailyNew - log.newWords), progress: Math.min(1, log.newWords / dailyNew) });
  }

  const gDue = toCount(input.grammarDue);
  if (gDue > 0) rows.push({ id: 'grammarReview', label: '문법 복습', detail: `${gDue}문항 · 틀렸던 문제와 다시 볼 문제`, done: false, action: 'grammarReview', arg: null });

  const gn = input.grammarNext;
  const doneG = log.grammar >= dailyGrammar;
  rows.push({
    id: 'grammar', label: '문법 연습',
    detail: `${gn ? `${gn.code} ${gn.title} · ` : ''}${Math.min(log.grammar, dailyGrammar)} / ${dailyGrammar}문항`,
    done: doneG, action: doneG ? null : 'grammar', arg: gn ? gn.unitId : null, progress: Math.min(1, log.grammar / dailyGrammar)
  });

  const total = rows.length;
  const doneCount = rows.filter((r) => r.done).length;
  return { rows, total, doneCount, log };
}

/**
 * 선생님께 보내는 학습 요약 (시험 결과에 붙음).
 * fsrsMap: {wordId: card}, wordIds: 현재 단어장 id 목록, grammar: grammarProgressSummary(...) 결과
 */
export function buildLearningReport({ fsrsMap = {}, wordIds = null, grammar = null, log = null, nowMs = Date.now() } = {}) {
  const valid = wordIds ? new Set(wordIds) : null;
  let studied = 0, due = 0, solid = 0, leeches = 0;
  Object.keys(fsrsMap || {}).forEach((id) => {
    const c = fsrsMap[id];
    if (!c || (valid && !valid.has(id))) return;
    studied += 1;
    if (Number(c.dueAt) <= nowMs) due += 1;
    const r = calcRetrievability(c, nowMs);
    if (r != null && r >= 0.9 && Number(c.stability) >= 21) solid += 1;
    if (isLeech(c)) leeches += 1;
  });
  const l = log ? normalizeDailyLog(log, nowMs) : null;
  return {
    v: 8,
    at: nowMs,
    vocab: { studied, due, solid, leeches },
    grammar: grammar || null,
    today: l ? { newWords: l.newWords, reviews: l.reviews, grammar: l.grammar } : null
  };
}

/** 학생 앱이 보낸 리포트를 검증·정리 (코드·실시간·클라우드로 들어온 값은 신뢰하지 않음) */
export function sanitizeLearningReport(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const num = (v, max = 1e6) => Math.min(max, toCount(v));
  const vocab = raw.vocab && typeof raw.vocab === 'object' ? raw.vocab : {};
  const g = raw.grammar && typeof raw.grammar === 'object' ? raw.grammar : null;
  const units = g && Array.isArray(g.units) ? g.units.slice(0, 64)
    .filter((u) => u && /^g\d{1,3}$/.test(String(u.u)))
    .map((u) => {
      const n = num(u.n, 1e5);
      return { u: String(u.u), n, c: Math.min(n, num(u.c, 1e5)), m: num(u.m, 999), s: num(u.s, 999), t: num(u.t, 999) };
    }) : [];
  const today = raw.today && typeof raw.today === 'object' ? raw.today : null;
  return {
    v: 8,
    at: Number(raw.at) > 0 ? Number(raw.at) : 0,
    vocab: { studied: num(vocab.studied), due: num(vocab.due), solid: num(vocab.solid), leeches: num(vocab.leeches) },
    grammar: g ? { units, wrong: num(g.wrong, 1e4), due: num(g.due, 1e4), at: Number(g.at) > 0 ? Number(g.at) : 0 } : null,
    today: today ? { newWords: num(today.newWords, 1e4), reviews: num(today.reviews, 1e4), grammar: num(today.grammar, 1e4) } : null
  };
}
