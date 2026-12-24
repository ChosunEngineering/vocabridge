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
  document.querySelectorAll('[data-stu-open-wrong]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studentTab = 'wrong';
      saveState();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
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
  const hasAny = sum.weakWordIds.length > 0 || sum.weakGrammarUnits.length > 0 || sum.examCount > 0;
  return `
    <section class="vb-stu-weak" aria-labelledby="vb-stu-weak-title">
      <div class="vb-stu-weak-head">
        <div>
          <h2 id="vb-stu-weak-title">내 약점 · 오답 요약</h2>
          <p>${esc(sum.advice)}</p>
        </div>
        ${sum.examCount > 0 && sum.recentAvg !== null ? `<span class="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700">최근 평균 ${sum.recentAvg}점 (${sum.examCount}회)</span>` : ''}
      </div>
      <div class="vb-stu-kpis">
        <div class="vb-stu-kpi"><span>집중 보완 단어</span><b>${sum.weakWordIds.length}개</b><small>오답 · 별표 · 반복 망각</small></div>
        <div class="vb-stu-kpi"><span>모름 선택 단어</span><b>${sum.dontKnowIds.length}개</b><small>${sum.totalWrong ? `오답 중 ${sum.dkRatioPct}%` : '기본 뜻 우선 암기'}</small></div>
        <div class="vb-stu-kpi"><span>자꾸 잊는 단어</span><b>${sum.leechIds.length}개</b><small>3회 이상 재학습</small></div>
        <div class="vb-stu-kpi"><span>취약 문법 단원</span><b>${sum.weakGrammarUnits.length}개</b><small>${sum.weakGrammarUnits[0] ? esc(sum.weakGrammarUnits[0].title) : '연습 후 자동 진단'}</small></div>
      </div>
      ${sum.topWrongWords.length ? `
        <div>
          <p class="text-[11px] font-bold text-slate-500 mb-1.5">자주 틀린 단어 (누르면 학습 카드로 이동)</p>
          <div class="vb-stu-tags">
            ${sum.topWrongWords.slice(0, 8).map((x) => `<button type="button" class="vb-stu-tag" data-open-study="${x.wordObj.id}"><span>${esc(x.wordObj.word)}</span><i>×${x.wrong}</i>${x.dk ? `<em>모름 ${x.dk}</em>` : ''}</button>`).join('')}
          </div>
        </div>
      ` : ''}
      ${sum.weakGrammarUnits.length ? `
        <div>
          <p class="text-[11px] font-bold text-slate-500 mb-1.5">취약 문법 유형 (누르면 집중 연습)</p>
          <div class="vb-stu-tags">
            ${sum.weakGrammarUnits.map((u) => `<button type="button" class="vb-stu-tag" data-today-action="grammar" data-today-arg="${esc(u.unitId)}"><span>${esc(u.code.replace('UNIT ', 'U'))} ${esc(u.title)}</span><i>정답률 ${u.pct}%</i></button>`).join('')}
          </div>
        </div>
      ` : ''}
      ${hasAny ? `
        <div class="vb-stu-actions">
          ${sum.weakWordIds.length ? `<button type="button" class="vb-stu-btn pri" data-stu-weak-study="all">약점 단어 ${sum.weakWordIds.length}개 카드 복습</button>` : ''}
          ${sum.dontKnowIds.length ? `<button type="button" class="vb-stu-btn" data-stu-weak-study="dk">'모름' 단어 ${sum.dontKnowIds.length}개 먼저 외우기</button>` : ''}
          ${sum.weakWordIds.length ? `<button id="btn-weak-part5-quiz" type="button" class="vb-stu-btn">약점 단어로 Part 5 미니 테스트</button>` : ''}
          <button type="button" class="vb-stu-btn" data-stu-open-wrong="1">오답 복습 전체 보기</button>
          ${sum.weakGrammarUnits[0] ? `<button type="button" class="vb-stu-btn" data-today-action="grammar" data-today-arg="${esc(sum.weakGrammarUnits[0].unitId)}">취약 문법 단원 연습</button>` : ''}
        </div>
      ` : ''}
    </section>
  `;
}

function vbRenderStudentSelfQuizCard() {
  const cats = [...new Set((state.words || []).map((w) => w && w.category).filter(Boolean))];
  const curScope = state.selfQuizScope || 'weak';
  const curSize = Number(state.selfQuizSize) || 10;
  const curMode = state.selfQuizMode || 'collocation';
  return `
    <details class="vb-self-want"><summary>시험으로 확인하고 싶을 때</summary>
    <section class="vb-self-quiz" aria-labelledby="vb-self-quiz-title">
      <div class="vb-self-quiz-head">
        <div>
          <h2 id="vb-self-quiz-title">자율 토익 Part 5 어휘 실전 연습</h2>
          <p>선생님 시험이 없어도 원하는 범위로 4지선다 + '모름' 실전 문제를 바로 풀고 복습 일정에 반영합니다.</p>
        </div>
      </div>
      <div class="vb-self-controls">
        <div class="vb-self-field">
          <label for="vb-self-quiz-scope">출제 범위</label>
          <select id="vb-self-quiz-scope">
            <option value="weak" ${curScope === 'weak' ? 'selected' : ''}>약점 · 오답 · 모름 단어 우선</option>
            <option value="today" ${curScope === 'today' ? 'selected' : ''}>오늘 복습 · 최근 학습 단어</option>
            <option value="all" ${curScope === 'all' ? 'selected' : ''}>전체 토익 빈출 무작위</option>
            ${cats.map((c) => `<option value="cat:${esc(c)}" ${curScope === `cat:${c}` ? 'selected' : ''}>주제 · ${esc(c)}</option>`).join('')}
          </select>
        </div>
        <div class="vb-self-field">
          <label for="vb-self-quiz-mode">문제 형식</label>
          <select id="vb-self-quiz-mode">
            <option value="collocation" ${curMode === 'collocation' ? 'selected' : ''}>토익 Part 5 예문 빈칸 4지선다 (권장)</option>
            <option value="meaning" ${curMode === 'meaning' ? 'selected' : ''}>품사별 뜻 고르기 4지선다</option>
          </select>
        </div>
        <div class="vb-self-field">
          <label for="vb-self-quiz-size">문항 수 · 제한 시간</label>
          <select id="vb-self-quiz-size">
            <option value="10" ${curSize === 10 ? 'selected' : ''}>10문항 · 5분 (빠른 점검)</option>
            <option value="20" ${curSize === 20 ? 'selected' : ''}>20문항 · 9분 (실전 하프)</option>
            <option value="30" ${curSize === 30 ? 'selected' : ''}>30문항 · 12분 (Part 5 한 세트)</option>
          </select>
        </div>
      </div>
      <div class="vb-stu-actions">
        <button id="btn-start-self-vocab-quiz" type="button" class="vb-stu-btn pri">Part 5 실전 연습 시작</button>
      </div>
    </section>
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
