// VocaBridge V8 Shared Module: "오늘의 학습" 카드 + 사이드바 요약 (both apps)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) after
// study-plan. It uses the app globals state, esc, render, saveState,
// getFsrsMap, getFsrsDueWordIds and the grammar-ui helpers.
// 점수·연속 기록 같은 게임 요소 없이, 오늘 할 일과 남은 양만 보여 준다.
// ---------------------------------------------------------------------------
import { buildTodayPlan, planDayKey, buildStudentWeaknessSummary, pickSelfQuizWordIds } from './study-plan.mjs';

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
      <div class="u-head">
        <h2 id="vb-today-title" class="u-title">오늘의 학습</h2>
        <span class="u-note">${plan.total}개 중 ${plan.doneCount}개 마침</span>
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
  const exams = state.assignments.filter((a) => a.status === 'pending').length;
  const words = getFsrsDueWordIds().length;
  const gram = grammarReviewCounts(state.grammarSrs).total;
  const row = (label, n, attrs) => `<button type="button" ${attrs} ${n ? '' : 'disabled'}><span>${label}</span><b>${n}</b></button>`;
  return `
    <p class="vb-side-head">오늘 할 일<span>${plan.total}개 중 ${plan.doneCount}개</span></p>
    <div class="vb-side-rows">
      ${row('받은 시험', exams, 'data-nav-tab="inbox"')}
      ${row('단어 복습', words, 'data-today-action="review" data-today-arg=""')}
      ${row('문법 복습', gram, 'data-today-action="grammarReview" data-today-arg=""')}
    </div>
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
    if (state.role !== 'tutor' && typeof vbWordStartNext === 'function' && vbWordStartNext()) { window.scrollTo({ top: 0 }); return; }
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
  document.querySelectorAll('[data-stu-weak-study]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.getAttribute('data-stu-weak-study') || 'all';
      const sum = vbComputeStudentWeakness();
      const ids = kind === 'dk' ? sum.dontKnowIds : sum.weakWordIds;
      if (!ids.length) { showToast('복습할 약점 단어가 아직 없습니다.', 'info'); return; }
      state.studyListIds = ids;
      state.studyQueueMode = 'weak';
      state.studyIndex = 0;
      state.studyRevealedId = null;
      state.studentTab = 'study';
      saveState();
      render();
      window.scrollTo({ top: 0 });
    });
  });
  const startSelfBtn = document.getElementById('btn-start-self-vocab-quiz');
  if (startSelfBtn) {
    startSelfBtn.addEventListener('click', () => {
      const scopeEl = document.getElementById('vb-self-quiz-scope');
      const sizeEl = document.getElementById('vb-self-quiz-size');
      const modeEl = document.getElementById('vb-self-quiz-mode');
      vbStartSelfVocabQuiz({
        scope: scopeEl ? scopeEl.value : (state.selfQuizScope || 'weak'),
        size: sizeEl ? Number(sizeEl.value) : (state.selfQuizSize || 10),
        mode: modeEl ? modeEl.value : (state.selfQuizMode || 'collocation')
      });
    });
  }
  const weakQuizBtn = document.getElementById('btn-weak-part5-quiz');
  if (weakQuizBtn) {
    weakQuizBtn.addEventListener('click', () => {
      vbStartSelfVocabQuiz({ scope: 'weak', size: 10, mode: 'collocation' });
    });
  }
}

function vbComputeStudentWeakness() {
  grammarEnsureState();
  return buildStudentWeaknessSummary({
    results: state.results || [],
    fsrsMap: getFsrsMap(),
    grammarStats: state.grammarStats || {},
    words: state.words || [],
    starredIds: state.starredIds || [],
    masteredIds: state.masteredIds || [],
    nowMs: Date.now()
  });
}

function vbRenderStudentWeaknessCard() {
  const sum = vbComputeStudentWeakness();
  // 틀린 기록이 없으면 0만 늘어놓게 되므로 아예 그리지 않는다.
  if (!sum.topWrongWords.length && !sum.weakGrammarUnits.length && !sum.dontKnowIds.length) return '';
  const chev = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  return `
    <section class="u-card u-stack" aria-labelledby="vb-stu-weak-title">
      <div>
        <h2 id="vb-stu-weak-title" class="u-sub">자주 틀리는 것</h2>
        ${sum.recentAvg !== null ? `<p class="u-note">최근 시험 평균 ${sum.recentAvg}점</p>` : ''}
      </div>
      <div class="u-list">
        ${sum.topWrongWords.slice(0, 5).map((x) => `<button type="button" data-open-study="${x.wordObj.id}"><span class="grow"><b class="u-sub">${esc(x.wordObj.word)}</b><span class="u-text">${x.wrong}번 틀림${x.dk ? `, 그중 ${x.dk}번은 모름` : ''}</span></span>${chev}</button>`).join('')}
        ${sum.weakGrammarUnits.map((u) => `<button type="button" data-today-action="grammar" data-today-arg="${esc(u.unitId)}"><span class="grow"><b class="u-sub">${esc(u.title)}</b><span class="u-text">문법, 정답률 ${u.pct}%</span></span>${chev}</button>`).join('')}
      </div>
      <div class="u-btns fill">
        ${sum.weakWordIds.length ? `<button type="button" class="u-btn" data-stu-weak-study="all">${sum.weakWordIds.length}개 카드로 보기</button>` : ''}
        ${sum.weakWordIds.length ? '<button id="btn-weak-part5-quiz" type="button" class="u-btn">빈칸 문제로 풀기</button>' : ''}
      </div>
    </section>
  `;
}

function vbRenderStudentSelfQuizCard() {
  const cats = [...new Set((state.words || []).map((w) => w && w.category).filter(Boolean))];
  const curScope = state.selfQuizScope || 'weak';
  const curSize = Number(state.selfQuizSize) || 10;
  const curMode = state.selfQuizMode || 'collocation';
  const opt = (v, cur, label) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
  return `
    <details class="u-card u-fold">
      <summary>혼자 시험 보기<span>원할 때만</span></summary>
      <div class="u-stack">
        <div><label class="u-label" for="vb-self-quiz-scope">어떤 단어로</label>
          <select id="vb-self-quiz-scope" class="u-input">
            ${opt('weak', curScope, '틀린 단어 먼저')}${opt('today', curScope, '오늘 복습할 단어')}${opt('all', curScope, '전체 단어')}
            ${cats.map((c) => opt(`cat:${c}`, curScope, c)).join('')}
          </select></div>
        <div><label class="u-label" for="vb-self-quiz-mode">문제 종류</label>
          <select id="vb-self-quiz-mode" class="u-input">
            ${opt('collocation', curMode, '예문 빈칸')}${opt('meaning', curMode, '뜻 고르기')}
          </select></div>
        <div><label class="u-label" for="vb-self-quiz-size">문항 수</label>
          <select id="vb-self-quiz-size" class="u-input">
            ${opt(10, curSize, '10문항, 5분')}${opt(20, curSize, '20문항, 9분')}${opt(30, curSize, '30문항, 12분')}
          </select></div>
        <button id="btn-start-self-vocab-quiz" type="button" class="u-btn main big">시작</button>
      </div>
    </details>
  `;
}

function vbStartSelfVocabQuiz({ scope = 'weak', size = 10, mode = 'collocation', wordIds: only = null, label = '' } = {}) {
  // wordIds 를 주면(단어 탭에서 학생이 직접 연 시험) 그 안에서만 낸다. 이때 '자율 연습' 카드의 설정은 건드리지 않는다.
  const given = Array.isArray(only) && only.length > 0;
  if (!given) {
    state.selfQuizScope = scope;
    state.selfQuizSize = Number(size) || 10;
    state.selfQuizMode = mode === 'meaning' ? 'meaning' : 'collocation';
  }
  const quizSize = given ? Number(size) || 10 : state.selfQuizSize;
  const quizMode = mode === 'meaning' ? 'meaning' : 'collocation';
  const sum = vbComputeStudentWeakness();
  const inside = given ? new Set(only) : null;
  const wordIds = pickSelfQuizWordIds({
    scope: given ? 'all' : scope,
    size: quizSize,
    words: given ? (state.words || []).filter((w) => inside.has(w.id)) : state.words || [],
    weakWordIds: sum.weakWordIds,
    dueWordIds: getFsrsDueWordIds(),
    fsrsMap: getFsrsMap()
  });
  if (!wordIds.length) {
    showToast('출제할 단어가 없습니다.', 'error');
    return;
  }
  const scopeLabel = given ? label : scope === 'weak' ? '약점·오답 집중' : (scope === 'today' ? '오늘 복습·학습' : (scope.startsWith('cat:') ? scope.slice(4) : '전체 빈출'));
  const pseudoAssign = {
    id: 'self-' + Date.now(),
    title: `[자율 연습] ${scopeLabel}${given ? ' ' : ' Part 5 '}(${wordIds.length}문항)`,
    studentName: state.activeStudentName || '학생',
    wordIds,
    mode: quizMode,
    timeLimitMin: quizSize <= 10 ? 5 : (quizSize <= 20 ? 9 : 12),
    passScore: 80
  };
  const questions = buildExamQuestions(pseudoAssign);
  if (!questions.length) {
    showToast('문항을 생성할 수 없습니다.', 'error');
    return;
  }
  if (typeof examTimerInterval !== 'undefined' && examTimerInterval) clearInterval(examTimerInterval);
  state.activeExam = {
    assignmentId: pseudoAssign.id,
    isSelfPractice: true,
    selfQuizOpts: given ? { wordIds: only, label, size: quizSize, mode: quizMode } : { scope, size: quizSize, mode: quizMode },
    title: pseudoAssign.title,
    studentName: pseudoAssign.studentName,
    passScore: pseudoAssign.passScore,
    questions,
    currentIdx: 0,
    answers: {},
    timeLeftSec: pseudoAssign.timeLimitMin * 60,
    tabLeaveCount: 0,
    qStartTs: Date.now(),
    qLatencies: {},
    finished: false,
    resultRecord: null
  };
  state.role = 'student';
  state.studentTab = 'exam';
  saveState();
  examTimerInterval = setInterval(() => {
    if (!state.activeExam || state.activeExam.finished) {
      clearInterval(examTimerInterval);
      return;
    }
    if (document.getElementById('vb-exit')) return;
    state.activeExam.timeLeftSec -= 1;
    if (state.activeExam.timeLeftSec % 5 === 0 && typeof saveExamDraft === 'function') saveExamDraft();
    const timerEl = document.getElementById('exam-timer-display');
    if (timerEl && typeof formatTime === 'function') timerEl.textContent = formatTime(Math.max(0, state.activeExam.timeLeftSec));
    if (state.activeExam.timeLeftSec <= 0) submitExam();
  }, 1000);
  render();
  window.scrollTo({ top: 0 });
}

/** 단어 평가·되돌리기 때 오늘 기록을 맞춘다 (새 단어 / 복습 구분) */
function logStudyRating(wasNew, delta = 1) {
  state.dailyLog = bumpDailyLog(state.dailyLog, wasNew ? 'newWords' : 'reviews', delta);
}

function todayKeyNow() {
  return planDayKey(Date.now());
}
