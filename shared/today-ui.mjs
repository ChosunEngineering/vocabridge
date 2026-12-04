// VocaBridge V8 Shared Module: "오늘의 학습" 카드 + 사이드바 요약 (both apps)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) after
// study-plan. It uses the app globals state, esc, render, saveState,
// getFsrsMap, getFsrsDueWordIds and the grammar-ui helpers.
// 점수·연속 기록 같은 게임 요소 없이, 오늘 할 일과 남은 양만 보여 준다.
// ---------------------------------------------------------------------------
import { buildTodayPlan, planDayKey } from './study-plan.mjs';

function todayPlanInput() {
  grammarEnsureState();
  const fsrs = getFsrsMap();
  const next = grammarNextUnit(state.grammarStats);
  return {
    pendingExams: state.assignments.filter((a) => a.status === 'pending').map((a) => ({ id: a.id, title: a.title, dueDate: a.dueDate })),
    dueWords: getFsrsDueWordIds().length,
    newWordsAvailable: state.words.reduce((n, w) => n + (fsrs[w.id] ? 0 : 1), 0),
    grammarDue: grammarReviewCounts(state.grammarSrs).total,
    grammarNext: next ? { unitId: next.id, code: next.code, title: next.title } : null,
    log: state.dailyLog
  };
}

/** 새 단어: 단어장 순서(DAY 순)에서 아직 한 번도 평가하지 않은 단어 */
function pickNewWordIds(n) {
  const fsrs = getFsrsMap();
  const out = [];
  for (const w of state.words) {
    if (!fsrs[w.id]) out.push(w.id);
    if (out.length >= n) break;
  }
  return out;
}

function renderTodayPlan() {
  const plan = buildTodayPlan(todayPlanInput());
  const firstOpen = plan.rows.find((r) => !r.done && r.action);
  const d = new Date();
  const dateLabel = `${d.getMonth() + 1}월 ${d.getDate()}일 ${['일', '월', '화', '수', '목', '금', '토'][d.getDay()]}요일`;
  return `
    <section class="vb-today" aria-labelledby="vb-today-title">
      <div class="vb-today-head">
        <div>
          <p class="vb-today-date">${dateLabel}</p>
          <h2 id="vb-today-title">오늘의 학습</h2>
        </div>
        <span class="vb-today-count">${plan.doneCount} / ${plan.total} 완료</span>
      </div>
      <ol class="vb-today-list">
        ${plan.rows.map((r) => `
          <li class="${r.done ? 'done' : ''}${r.urgent ? ' urgent' : ''}">
            <span class="dot" aria-hidden="true">${r.done ? '✓' : ''}</span>
            <div class="txt">
              <b>${esc(r.label)}</b>
              <span>${esc(r.detail)}</span>
              ${typeof r.progress === 'number' && !r.done ? `<i class="bar"><i style="width:${Math.round(r.progress * 100)}%"></i></i>` : ''}
            </div>
            ${r.action && !r.done ? `<button type="button" class="vb-today-go${firstOpen === r ? ' primary' : ''}" data-today-action="${r.action}" data-today-arg="${esc(r.arg == null ? '' : String(r.arg))}">${r.action === 'exam' ? '보기' : '시작'}</button>` : `<span class="vb-today-done">${r.done ? '완료' : ''}</span>`}
          </li>
        `).join('')}
      </ol>
    </section>
  `;
}

/** 사이드바 "오늘 할 일" 요약 (학생) */
function renderTodaySidebarCard() {
  const plan = buildTodayPlan(todayPlanInput());
  const get = (id) => plan.rows.find((r) => r.id === id);
  const exams = state.assignments.filter((a) => a.status === 'pending').length;
  const words = getFsrsDueWordIds().length;
  const gram = grammarReviewCounts(state.grammarSrs).total;
  const allDone = plan.doneCount === plan.total;
  return `
    <div class="flex items-center justify-between mb-2">
      <span class="font-extrabold text-slate-800">오늘 할 일</span>
      <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${allDone ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}">${plan.doneCount}/${plan.total} 완료</span>
    </div>
    <div class="grid grid-cols-3 gap-1.5 text-center">
      <button type="button" data-nav-tab="inbox" class="p-2 rounded-xl bg-white border border-slate-200/70 hover:border-slate-300">
        <div class="text-sm font-extrabold ${exams ? 'text-slate-900' : 'text-slate-400'}">${exams}</div>
        <div class="text-[10px] text-slate-500">시험</div>
      </button>
      <button type="button" data-today-action="review" data-today-arg="" class="p-2 rounded-xl bg-white border border-slate-200/70 hover:border-slate-300" ${words ? '' : 'disabled'}>
        <div class="text-sm font-extrabold ${words ? 'text-indigo-600' : 'text-slate-400'}">${words}</div>
        <div class="text-[10px] text-slate-500">단어 복습</div>
      </button>
      <button type="button" data-today-action="grammarReview" data-today-arg="" class="p-2 rounded-xl bg-white border border-slate-200/70 hover:border-slate-300" ${gram ? '' : 'disabled'}>
        <div class="text-sm font-extrabold ${gram ? 'text-indigo-600' : 'text-slate-400'}">${gram}</div>
        <div class="text-[10px] text-slate-500">문법 복습</div>
      </button>
    </div>
    ${get('new') && !get('new').done ? `<p class="mt-2 text-[11px] text-slate-500">새 단어 ${esc(get('new').detail)}</p>` : ''}
  `;
}

function runTodayAction(action, arg) {
  if (action === 'exam') {
    state.studentTab = 'inbox';
    render();
    const el = document.getElementById(`asg-${arg}`);
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('vb-flash'); setTimeout(() => el.classList.remove('vb-flash'), 1600); }
    return;
  }
  if (action === 'review') {
    const ids = getFsrsDueWordIds();
    if (!ids.length) { showToast('지금 복습할 단어가 없어요.', 'info'); return; }
    state.studyListIds = ids;
  } else if (action === 'new') {
    const ids = pickNewWordIds(Math.max(1, Number(arg) || DAILY_NEW_WORDS));
    if (!ids.length) { showToast('새로 배울 단어가 없어요.', 'info'); return; }
    state.studyListIds = ids;
  } else if (action === 'grammarReview') {
    grammarStartSession('review');
    return;
  } else if (action === 'grammar') {
    grammarStartSession('practice', { unitId: arg || null });
    return;
  } else {
    return;
  }
  state.studyIndex = 0;
  state.studySession = { 1: 0, 2: 0, 3: 0, 4: 0 };
  state.studyRevealedId = null;
  if (state.role === 'tutor') state.tutorTab = 'study';
  else state.studentTab = 'study';
  saveState();
  render();
  window.scrollTo({ top: 0 });
}

function bindTodayEvents() {
  document.querySelectorAll('[data-today-action]').forEach((btn) => {
    btn.addEventListener('click', () => runTodayAction(btn.getAttribute('data-today-action'), btn.getAttribute('data-today-arg')));
  });
}

/** 단어 평가·되돌리기 때 오늘 기록을 맞춘다 (새 단어 / 복습 구분) */
function logStudyRating(wasNew, delta = 1) {
  state.dailyLog = bumpDailyLog(state.dailyLog, wasNew ? 'newWords' : 'reviews', delta);
}

function todayKeyNow() {
  return planDayKey(Date.now());
}
