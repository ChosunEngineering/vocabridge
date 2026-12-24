// VocaBridge V8 Shared Module: daily study plan + learning report (pure functions)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) into both apps.
// "오늘의 학습"은 게임 요소 없이 할 일 목록만 보여 준다: 받은 시험 → 단어 복습 →
// 새 단어 → 문법 복습 → 문법 연습. 기록은 오늘 하루치만 남기고 날짜가 바뀌면 비운다.
// ---------------------------------------------------------------------------
import { calcRetrievability, isLeech } from './fsrs-engine.mjs';
import { VB_DONT_KNOW, vbIsDontKnow } from './vocab-forms.mjs';
import { GRAMMAR_UNIT_MAP, getGrammarItem, grammarDiagnosis } from './grammar-engine.mjs';

export const DAILY_NEW_WORDS = 20;
export const DAILY_GRAMMAR_ITEMS = 10;

const toCount = (v) => Math.max(0, Math.floor(Number(v) || 0));

/** 기기 시간대 기준 날짜 키 (YYYY-MM-DD) */
export function planDayKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 서버 시각(UTC ISO)을 기기 시간대의 'YYYY-MM-DD HH:mm' 으로 바꾼다. */
export function vbLocalStamp(iso) {
  const raw = String(iso || '');
  const d = new Date(raw);
  if (!raw || Number.isNaN(d.getTime())) return raw.slice(0, 16).replace('T', ' ');
  return `${planDayKey(d.getTime())} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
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
    if (r != null && r >= 90 && Number(c.stability) >= 21) solid += 1;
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

/**
 * v11.2 학생 자가 약점·오답 요약 (순수 함수).
 * 시험 채점 기록 + FSRS-6 기억 상태 + 문법 연습 기록에서 학생이 지금 바로 보완할 약점만 뽑는다.
 */
export function buildStudentWeaknessSummary({
  results = [],
  fsrsMap = {},
  grammarStats = {},
  words = [],
  starredIds = [],
  masteredIds = [],
  nowMs = Date.now()
} = {}) {
  const byId = new Map((words || []).filter(Boolean).map((w) => [w.id, w]));
  const masteredSet = new Set(masteredIds || []);
  const wrongCnt = new Map();
  const dkIds = new Set();
  const hesitantIds = new Set();
  let totalWrong = 0;
  let totalDk = 0;

  (results || []).forEach((r) => {
    if (!r || !Array.isArray(r.details)) return;
    r.details.forEach((d) => {
      if (!d || d.qType === 'grammar' || getGrammarItem(d.wordId)) return;
      if (d.hesitant && d.wordId && byId.has(d.wordId)) hesitantIds.add(d.wordId);
      if (d.isCorrect) return;
      totalWrong += 1;
      const isDk = vbIsDontKnow(String(d.userAns || '').trim());
      if (isDk) {
        totalDk += 1;
        if (d.wordId && byId.has(d.wordId) && !masteredSet.has(d.wordId)) dkIds.add(d.wordId);
      }
      if (d.wordId && byId.has(d.wordId)) {
        const cur = wrongCnt.get(d.wordId) || { wordObj: byId.get(d.wordId), wrong: 0, dk: 0 };
        cur.wrong += 1;
        if (isDk) cur.dk += 1;
        wrongCnt.set(d.wordId, cur);
      }
    });
  });

  const leechWordObjs = (words || [])
    .filter((w) => w && isLeech(fsrsMap && fsrsMap[w.id], 3) && !masteredSet.has(w.id))
    .sort((a, b) => (Number(fsrsMap[b.id]?.lapses) || 0) - (Number(fsrsMap[a.id]?.lapses) || 0));

  const topWrongWords = [...wrongCnt.values()]
    .sort((a, b) => b.wrong - a.wrong || b.dk - a.dk || a.wordObj.word.localeCompare(b.wordObj.word))
    .slice(0, 10);

  // 통합 약점 단어 ID (오답 빈도 → 모름 → 반복 망각 → 별표 순, 이미 숙지 완료한 단어는 후순위 제외)
  const weakOrder = [];
  const pushUnique = (id) => { if (id && byId.has(id) && !weakOrder.includes(id)) weakOrder.push(id); };
  topWrongWords.forEach((x) => { if (!masteredSet.has(x.wordObj.id)) pushUnique(x.wordObj.id); });
  dkIds.forEach((id) => pushUnique(id));
  leechWordObjs.forEach((w) => pushUnique(w.id));
  (starredIds || []).forEach((id) => { if (!masteredSet.has(id)) pushUnique(id); });
  hesitantIds.forEach((id) => { if (!masteredSet.has(id)) pushUnique(id); });

  // 문법 약점: 자가 연습(grammarStats) + 문법 시험 채점 결과 합산
  const gMerged = Object.assign({}, grammarStats || {});
  (results || []).forEach((r) => {
    (r && r.details ? r.details : []).forEach((d) => {
      if (!d || !getGrammarItem(d.wordId)) return;
      const prev = gMerged[d.wordId] || { n: 0, c: 0, last: 0, ok: false };
      gMerged[d.wordId] = { n: prev.n + 1, c: prev.c + (d.isCorrect ? 1 : 0), last: prev.last || nowMs, ok: Boolean(d.isCorrect) };
    });
  });
  const gDiag = grammarDiagnosis(gMerged);
  const weakGrammarUnits = (gDiag.weakest || []).slice(0, 3).map((u) => ({
    unitId: u.unitId,
    code: GRAMMAR_UNIT_MAP[u.unitId]?.code || u.unitId,
    title: GRAMMAR_UNIT_MAP[u.unitId]?.title || '',
    pct: Math.round((u.accuracy || 0) * 100),
    attempts: u.attempts || 0
  }));

  const recentScores = (results || []).slice(0, 5).map((r) => Number(r.score) || 0);
  const recentAvg = recentScores.length ? Math.round(recentScores.reduce((a, b) => a + b, 0) / recentScores.length) : null;
  const dkRatioPct = totalWrong > 0 ? Math.round((totalDk / totalWrong) * 100) : 0;

  let advice = '오늘의 학습이나 자율 Part 5 테스트를 풀면 내 약점 단어와 취약 문법이 여기에 정리됩니다.';
  if (totalWrong > 0) {
    advice = dkRatioPct >= 50
      ? `틀린 문제 중 ${dkRatioPct}%가 '모름' 선택입니다. 기본 뜻 암기가 우선이므로 '모름 단어 먼저 외우기'로 뜻을 익힌 뒤 다시 풀어 보세요.`
      : `틀린 문제의 ${100 - dkRatioPct}%가 비슷한 보기 혼동입니다. 단어 학습창의 '예문 빈칸 추론' 모드와 품사 파생어 대조표로 문맥 속 쓰임을 잡으세요.`;
  } else if (weakOrder.length > 0) {
    advice = `별표·반복 복습 대상 단어 ${weakOrder.length}개가 모여 있습니다. 잊기 전에 카드로 가볍게 훑어보세요.`;
  }

  return {
    weakWordIds: weakOrder,
    dontKnowIds: [...dkIds],
    leechIds: leechWordObjs.map((w) => w.id),
    hesitantIds: [...hesitantIds],
    topWrongWords,
    weakGrammarUnits,
    recentAvg,
    examCount: (results || []).length,
    totalWrong,
    totalDk,
    dkRatioPct,
    advice
  };
}

/**
 * v11.2 학생 자율 토익 Part 5 어휘 미니 테스트 출제 대상 단어 선정 (순수 함수).
 * scope: 'weak'(약점·오답·모름 우선) | 'today'(복습 예정 + 최근 학습) | 'all'(전체 빈출) | `cat:<카테고리명>`
 */
export function pickSelfQuizWordIds({
  scope = 'weak',
  size = 10,
  words = [],
  weakWordIds = [],
  dueWordIds = [],
  fsrsMap = {},
  random = Math.random
} = {}) {
  const targetSize = Math.max(4, Math.min(40, Math.floor(Number(size) || 10)));
  const validWords = (words || []).filter((w) => w && w.id && w.word && w.meaning);
  if (!validWords.length) return [];
  const byId = new Map(validWords.map((w) => [w.id, w]));

  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const out = [];
  const pushFrom = (ids) => {
    for (const id of ids) {
      if (out.length >= targetSize) break;
      if (byId.has(id) && !out.includes(id)) out.push(id);
    }
  };

  if (scope && scope.startsWith('cat:')) {
    const cat = scope.slice(4);
    const catIds = shuffle(validWords.filter((w) => w.category === cat).map((w) => w.id));
    pushFrom(catIds);
  } else if (scope === 'weak') {
    pushFrom(shuffle(weakWordIds || []));
    pushFrom(shuffle(dueWordIds || []));
  } else if (scope === 'today') {
    pushFrom(shuffle(dueWordIds || []));
    const learnedIds = shuffle(Object.keys(fsrsMap || {}).filter((id) => byId.has(id)));
    pushFrom(learnedIds);
  }

  if (out.length < targetSize) {
    // Part 5 예문 빈칸 출제가 가능한 예문 보유 단어를 우선 보충
    const withEx = shuffle(validWords.filter((w) => w.exampleEn && !out.includes(w.id)).map((w) => w.id));
    pushFrom(withEx);
  }
  if (out.length < targetSize) {
    pushFrom(shuffle(validWords.map((w) => w.id)));
  }
  return out.slice(0, targetSize);
}
