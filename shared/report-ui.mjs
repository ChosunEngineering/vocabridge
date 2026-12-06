// VocaBridge V8 Shared Module: 선생님 결과 분석 (학생별 현황 · 문법 유형별 정답률)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) after today-ui.
// 위쪽 함수는 순수 함수(테스트 대상), 아래 render/bind 함수는 앱 전역(state, esc …)을 쓴다.
// 근거가 되는 숫자는 학생의 시험 결과(채점된 답)와, 결과에 붙어 온 학습 리포트뿐이다.
// 선생님 기기의 자기 학습 기록은 학생 분석에 쓰지 않는다.
// ---------------------------------------------------------------------------
import { getGrammarItem, GRAMMAR_UNIT_MAP, buildGrammarExamItems } from './grammar-engine.mjs';
import { VB_DONT_KNOW, vbIsDontKnow } from './vocab-forms.mjs';

export function isGrammarResult(r) {
  if (!r) return false;
  if (r.kind === 'grammar') return true;
  const d = Array.isArray(r.details) ? r.details : [];
  return d.length > 0 && d.every((x) => x.qType === 'grammar' || getGrammarItem(x.wordId));
}

/** 단원별 문법 근거: 시험 문항(채점됨) + 학습 리포트의 연습 기록 */
export function grammarAccuracyByUnit(results, report) {
  const acc = {};
  const slot = (u) => acc[u] || (acc[u] = { n: 0, c: 0, exam: 0, practice: 0 });
  (results || []).forEach((r) => (r.details || []).forEach((d) => {
    const it = getGrammarItem(d.wordId);
    if (!it) return;
    const x = slot(it.unit.id);
    x.n += 1; x.c += d.isCorrect ? 1 : 0; x.exam += 1;
  }));
  const units = report && report.grammar && Array.isArray(report.grammar.units) ? report.grammar.units : [];
  units.forEach((u) => {
    if (!GRAMMAR_UNIT_MAP[u.u] || !(u.n > 0)) return;
    const x = slot(u.u);
    x.n += u.n; x.c += Math.min(u.c, u.n); x.practice += u.n;
  });
  return acc;
}

export function weakestGrammarUnits(acc, limit = 3, minN = 3) {
  return Object.keys(acc || {})
    .map((u) => ({ unitId: u, ...acc[u], rate: acc[u].n ? acc[u].c / acc[u].n : 0 }))
    .filter((x) => x.n >= minN && x.rate < 0.85)
    .sort((a, b) => a.rate - b.rate || b.n - a.n)
    .slice(0, limit);
}

export function summarizeWrongAnswers(details) {
  const wrong = (Array.isArray(details) ? details : []).filter((d) => d && !d.isCorrect);
  const dontKnow = wrong.filter((d) => vbIsDontKnow(String(d.userAns || '').trim()));
  const blank = wrong.filter((d) => {
    const a = String(d.userAns || '').trim();
    return !a || a === '(미응답)';
  });
  const mispicked = Math.max(0, wrong.length - dontKnow.length - blank.length);
  return {
    totalWrong: wrong.length,
    dontKnowCount: dontKnow.length,
    blankCount: blank.length,
    mispickedCount: mispicked,
    wrong,
    dontKnow
  };
}

export function frequentWrongWords(results, limit = 8) {
  const cnt = new Map();
  (results || []).forEach((r) => {
    if (isGrammarResult(r)) return;
    (r.details || []).forEach((d) => {
      if (d.isCorrect || !d.word) return;
      const k = d.wordId || d.word;
      const x = cnt.get(k) || { wordId: d.wordId, word: d.word, meaning: d.meaning, n: 0, dontKnow: 0 };
      x.n += 1;
      if (vbIsDontKnow(String(d.userAns || '').trim())) x.dontKnow += 1;
      cnt.set(k, x);
    });
  });
  return [...cnt.values()].sort((a, b) => b.n - a.n || String(a.word).localeCompare(String(b.word))).slice(0, limit);
}

const avgScore = (arr) => (arr.length ? Math.round(arr.reduce((a, r) => a + (Number(r.score) || 0), 0) / arr.length) : null);

/** 학생별 요약 (results는 최신순) */
export function studentSummaries(results, assignments, students) {
  return (students || []).map((s) => {
    const rs = (results || []).filter((r) => r.studentName === s.name);
    const gram = rs.filter(isGrammarResult);
    const vocab = rs.filter((r) => !isGrammarResult(r));
    const withReport = rs.find((r) => r.report);
    const report = withReport ? withReport.report : null;
    const gAcc = grammarAccuracyByUnit(gram, report);
    return {
      name: s.name,
      target: s.target || '',
      memo: s.memo || '',
      count: rs.length,
      vocabAvg: avgScore(vocab),
      grammarAvg: avgScore(gram),
      latest: rs[0] || null,
      pending: (assignments || []).filter((a) => a.studentName === s.name && a.status === 'pending').length,
      report,
      gAcc,
      weak: weakestGrammarUnits(gAcc, 3)
    };
  });
}

// ----- 화면 -----------------------------------------------------------------------
function reportPct(c, n) {
  return n ? Math.round((c / n) * 100) : 0;
}

function renderReportTiles(scopeResults, scopeAssign) {
  const gram = scopeResults.filter(isGrammarResult);
  const vocab = scopeResults.filter((r) => !isGrammarResult(r));
  const pending = scopeAssign.filter((a) => a.status === 'pending').length;
  const tile = (label, value, sub) => `<div class="vb-rp-tile"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;
  const va = avgScore(vocab);
  const ga = avgScore(gram);
  return `
    <section class="vb-rp-tiles">
      ${tile('보낸 시험', `${scopeAssign.length}`, pending ? `응시 대기 ${pending}` : '모두 응시함')}
      ${tile('제출된 결과', `${scopeResults.length}`, scopeResults[0] ? `최근 ${esc(String(scopeResults[0].submittedAt || '').slice(5, 16))}` : '아직 없음')}
      ${tile('단어 시험 평균', va == null ? '-' : `${va}점`, `${vocab.length}회`)}
      ${tile('문법 시험 평균', ga == null ? '-' : `${ga}점`, `${gram.length}회`)}
    </section>
  `;
}

function renderRosterTable(rows) {
  if (!rows.length) return '';
  return `
    <section class="vb-rp-card">
      <div class="vb-rp-head"><h3>학생별 현황</h3><p>이름을 누르면 학생 리포트를 봅니다.</p></div>
      <div class="vb-rp-roster">
        <div class="vb-rp-tr th"><span>학생</span><span>응시</span><span>단어 평균</span><span>문법 평균</span><span>대기</span><span>약한 문법 유형</span></div>
        ${rows.map((s) => `
          <button type="button" class="vb-rp-tr" data-report-stu="${esc(s.name)}">
            <span class="nm"><b>${esc(s.name)}</b>${s.target ? `<em>${esc(s.target)}</em>` : ''}</span>
            <span data-k="응시">${s.count}회</span>
            <span data-k="단어">${s.vocabAvg == null ? '-' : `${s.vocabAvg}점`}</span>
            <span data-k="문법">${s.grammarAvg == null ? '-' : `${s.grammarAvg}점`}</span>
            <span data-k="대기" class="${s.pending ? 'warn' : ''}">${s.pending}</span>
            <span class="wk">${s.weak.length ? s.weak.map((w) => `${esc(GRAMMAR_UNIT_MAP[w.unitId].code.slice(-2))} ${esc(GRAMMAR_UNIT_MAP[w.unitId].title)} ${reportPct(w.c, w.n)}%`).join(' · ') : '<i>근거 부족</i>'}</span>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

/** 근거가 충분한 유형(minN문항 이상)을 먼저, 그 안에서는 (c+1)/(n+2)가 낮은 순 */
export function sortUnitsByWeakness(acc, minN = 3) {
  const sm = (x) => (x.c + 1) / (x.n + 2);
  return Object.keys(acc || {}).map((u) => ({ unitId: u, ...acc[u] })).filter((x) => x.n > 0)
    .sort((a, b) => (a.n < minN) - (b.n < minN) || sm(a) - sm(b) || b.n - a.n);
}

function renderStudentReportPanel(s, scopeResults) {
  const units = sortUnitsByWeakness(s.gAcc);
  const words = frequentWrongWords(scopeResults, 10);
  const rep = s.report;
  const recent = scopeResults.slice(0, 10);
  const weakIds = s.weak.map((w) => w.unitId);
  return `
    <section class="vb-rp-card">
      <div class="vb-rp-head row">
        <div><button type="button" class="vb-rp-back" data-report-stu="전체">전체 학생</button><h3>${esc(s.name)} 리포트</h3><p>${esc([s.target, s.memo].filter(Boolean).join(' · ') || '목표를 적어 두면 여기에 보여요.')}</p></div>
        <div class="vb-rp-actions">
          <button type="button" class="vb-g-btn${weakIds.length ? ' primary' : ''}" data-assign-units="${esc(weakIds.join(','))}" data-assign-student="${esc(s.name)}">${weakIds.length ? '약한 문법 유형으로 시험' : '문법 시험 보내기'}</button>
          ${words.length ? `<button type="button" class="vb-g-btn" data-assign-words="${esc(words.map((w) => w.wordId).filter(Boolean).join(','))}" data-assign-student="${esc(s.name)}">자주 틀린 단어로 시험</button>` : ''}
        </div>
      </div>
      <div class="vb-rp-grid">
        <div>
          <h4>점수 기록</h4>
          ${recent.length ? `<div class="vb-rp-scores">${recent.map((r) => `
            <div><span class="d">${esc(String(r.submittedAt || '').slice(5, 10))}</span><span class="t">${esc(r.title)}</span><span class="k">${isGrammarResult(r) ? '문법' : '단어'}</span><i class="bar"><i style="width:${Math.max(2, Number(r.score) || 0)}%" class="${r.passed ? 'ok' : 'bad'}"></i></i><b>${Number(r.score) || 0}</b></div>
          `).join('')}</div>` : '<p class="vb-g-muted">아직 제출한 시험이 없어요.</p>'}
          <h4>자주 틀린 단어</h4>
          ${words.length ? `<div class="vb-rp-words">${words.map((w) => `<span><b>${esc(w.word)}</b>${w.n > 1 ? `<em>${w.n}회</em>` : ''}${w.dontKnow ? `<i class="vb-rp-dk-tag">모름${w.dontKnow > 1 ? ` ${w.dontKnow}` : ''}</i>` : ''}</span>`).join('')}</div>` : '<p class="vb-g-muted">틀린 단어가 없어요.</p>'}
        </div>
        <div>
          <h4>문법 유형별 정답률 <small>시험 + 연습 기록</small></h4>
          ${units.length ? `<div class="vb-g-byunit">${units.slice(0, 8).map((u) => {
            const unit = GRAMMAR_UNIT_MAP[u.unitId];
            const pct = reportPct(u.c, u.n);
            return `<div class="vb-g-urow static${u.n < 3 ? ' thin' : ''}"><span class="n">${esc(unit.code.slice(-2))}</span><span class="t">${esc(unit.title)}</span><span class="vb-g-bar ${pct >= 85 ? 'good' : (pct < 60 ? 'bad' : '')}"><i style="width:${pct}%"></i></span><span class="s">${pct}% · ${u.n}문항</span></div>`;
          }).join('')}</div>${units.some((u) => u.n < 3) ? '<p class="vb-g-muted">흐린 줄은 3문항 미만이라 아직 참고용입니다.</p>' : ''}` : '<p class="vb-g-muted">문법 시험 결과나 학습 리포트가 오면 유형별 정답률을 보여 드려요.</p>'}
          <h4>최근 학습 리포트</h4>
          ${rep ? `
            <div class="vb-rp-kv">
              <div><span>학습한 단어</span><b>${rep.vocab.studied}</b></div>
              <div><span>복습 밀린 단어</span><b>${rep.vocab.due}</b></div>
              <div><span>오래 기억하는 단어</span><b>${rep.vocab.solid}</b></div>
              <div><span>자꾸 잊는 단어</span><b>${rep.vocab.leeches}</b></div>
              <div><span>문법 오답 대기</span><b>${rep.grammar ? rep.grammar.wrong : 0}</b></div>
              <div><span>제출한 날 학습</span><b>${rep.today ? `${rep.today.newWords + rep.today.reviews}단어 · ${rep.today.grammar}문항` : '-'}</b></div>
            </div>
            <p class="vb-g-muted">시험을 제출할 때 학생 앱이 함께 보낸 요약입니다.</p>
          ` : '<p class="vb-g-muted">학생 앱에서 시험을 제출하면 학습 요약이 함께 옵니다.</p>'}
        </div>
      </div>
    </section>
  `;
}

function renderTutorInsights() {
  const filter = state.reportStudentFilter || '전체';
  const scopeResults = state.results.filter((r) => filter === '전체' || r.studentName === filter);
  const scopeAssign = state.assignments.filter((a) => filter === '전체' || a.studentName === filter);
  const rows = studentSummaries(state.results, state.assignments, state.students);
  const one = filter === '전체' ? null : rows.find((r) => r.name === filter);
  return `
    ${renderReportTiles(scopeResults, scopeAssign)}
    ${one ? renderStudentReportPanel(one, scopeResults) : renderRosterTable(rows)}
    ${renderVocabErrorCard(scopeResults)}
  `;
}

/** 단어 시험 오답 유형 (철자 · 문맥 결합 · 의미). 문법 시험은 제외한다. */
function renderVocabErrorCard(scopeResults) {
  const vocab = scopeResults.filter((r) => !isGrammarResult(r));
  if (!vocab.length) return '';
  const diag = diagnoseErrorPatterns(vocab);
  const m = diag.metrics;
  const bar = (label, pct, note) => `<div><span>${label}</span><b>${pct}%</b><i class="bar"><i style="width:${pct}%"></i></i><small>${note}</small></div>`;
  return `
    <section class="vb-rp-card">
      <div class="vb-rp-head row">
        <div><h3>단어 오답 유형</h3><p>${esc(diag.headline)}</p></div>
        ${diag.weakWordIds.length ? `<div class="vb-rp-actions"><button id="btn-ai-prescribe-test" type="button" class="vb-g-btn">틀린 단어 + 헷갈리는 단어로 시험</button></div>` : ''}
      </div>
      ${m.totalWrong ? `<div class="vb-rp-split">
        ${bar('철자 · 형태 혼동', m.orthoPct, '스펠링 문제에서 1~2글자 차이')}
        ${bar('문맥 · 전치사 결합', m.contextPct, '예문 빈칸 · 짝꿍 표현 문제')}
        ${bar('뜻 떠올리기', m.semanticPct, '뜻 고르기 · 듣기 · 동의어')}
      </div>` : ''}
      <p class="vb-rp-note">${esc(diag.prescription)}</p>
    </section>
  `;
}

const REPORT_PAGE = 12;
function reportScopedResults() {
  const f = state.reportStudentFilter || '전체';
  return state.results.filter((r) => f === '전체' || r.studentName === f);
}
function reportVisibleResults() {
  const all = reportScopedResults();
  return state.reportShowAll ? all : all.slice(0, REPORT_PAGE);
}
function reportMoreButton() {
  const n = reportScopedResults().length - REPORT_PAGE;
  return !state.reportShowAll && n > 0 ? `<button type="button" class="vb-g-btn vb-rp-more" data-report-more>이전 결과 ${n}개 더 보기</button>` : '';
}

/** 결과 카드의 오답 요약 (단어 시험: 단어 / 문법 시험: 유형, '모름' 선택과 오답 보기 선택을 구분) */
function renderResultWrongBlock(r) {
  const sum = summarizeWrongAnswers(r && r.details);
  const wrong = sum.wrong;
  if (!wrong.length) return `<p class="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl">모두 맞혔습니다.</p>`;
  const dkSummary = sum.dontKnowCount ? `<span class="vb-rp-dk-pill">모름 ${sum.dontKnowCount}</span>` : '';
  if (isGrammarResult(r)) {
    const cnt = {};
    const dkByUnit = {};
    wrong.forEach((d) => {
      const it = getGrammarItem(d.wordId);
      if (!it) return;
      cnt[it.unit.id] = (cnt[it.unit.id] || 0) + 1;
      if (vbIsDontKnow(String(d.userAns || '').trim())) dkByUnit[it.unit.id] = (dkByUnit[it.unit.id] || 0) + 1;
    });
    const ids = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
    return `
      <div class="bg-rose-50/70 border border-rose-100 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-bold text-rose-700">틀린 유형 (${wrong.length}):</span>
          ${dkSummary}
          ${ids.map((u) => `<span class="px-2 py-0.5 rounded-md bg-white border border-rose-200 text-xs font-bold text-rose-800">${esc(GRAMMAR_UNIT_MAP[u].code.slice(-2))} ${esc(GRAMMAR_UNIT_MAP[u].title)}${cnt[u] > 1 ? ` ×${cnt[u]}` : ''}${dkByUnit[u] ? ` <i class="vb-rp-dk-tag">모름 ${dkByUnit[u]}</i>` : ''}</span>`).join('')}
        </div>
        <button type="button" data-retest-result="${esc(r.id)}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700">틀린 ${wrong.length}문항으로 재시험</button>
      </div>`;
  }
  return `
    <div class="bg-rose-50/70 border border-rose-100 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-xs font-bold text-rose-700">오답 ${wrong.length}:</span>
        ${dkSummary}
        ${wrong.map((d) => {
          const isDk = vbIsDontKnow(String(d.userAns || '').trim());
          return `<span class="px-2 py-0.5 rounded-md bg-white border ${isDk ? 'border-slate-300 text-slate-700' : 'border-rose-200 text-rose-800'} text-xs font-bold">${esc(d.word)}${isDk ? ' <i class="vb-rp-dk-tag">모름</i>' : ''}</span>`;
        }).join('')}
      </div>
      <button type="button" data-retest-result="${esc(r.id)}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700">오답 단어로 재시험 요청</button>
    </div>`;
}

function bindReportEvents() {
  document.querySelectorAll('[data-report-more]').forEach((btn) => {
    btn.addEventListener('click', () => { state.reportShowAll = true; render(); });
  });
  document.querySelectorAll('[data-assign-units]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const units = String(btn.getAttribute('data-assign-units') || '').split(',').filter((u) => GRAMMAR_UNIT_MAP[u]);
      openGrammarAssignModal(units, { studentName: btn.getAttribute('data-assign-student') || '' });
    });
  });
  document.querySelectorAll('[data-assign-words]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ids = String(btn.getAttribute('data-assign-words') || '').split(',').filter((id) => state.words.some((w) => w.id === id));
      if (!ids.length) { showToast('단어장에 없는 단어라 시험을 만들 수 없어요.', 'error'); return; }
      state.selectedWordIds = ids;
      const stu = btn.getAttribute('data-assign-student');
      if (stu) state.activeStudentName = stu;
      const t = document.getElementById('af-title');
      if (t) t.value = `[보강] 자주 틀린 단어 ${ids.length}개`;
      openAssignModal();
    });
  });
}

// ----- 문법 시험지 인쇄 (토익 Part 5 형식, 정답·해설지 별도) -----------------------
function buildGrammarPrintSheetHtml(a, format) {
  const items = Array.isArray(a.examItemsSnapshot) && a.examItemsSnapshot.length
    ? a.examItemsSnapshot
    : buildGrammarExamItems(a.grammarKeys || [], a.grammarSeed || a.id);
  const withAnswers = format === 'answer';
  const L = ['A', 'B', 'C', 'D'];
  const qs = items.map((it, i) => `
    <li class="vb-pr-q">
      <p><b>${101 + i}.</b> ${esc(it.word)}</p>
      <ol class="vb-pr-opts">${(it.options || []).map((o, j) => `<li class="${withAnswers && (it.acceptableAnswers || []).includes(o) ? 'ans' : ''}">(${L[j]}) ${esc(o)}</li>`).join('')}</ol>
    </li>`).join('');
  const key = items.map((it, i) => {
    const j = (it.options || []).findIndex((o) => (it.acceptableAnswers || []).includes(o));
    return `<li><b>${101 + i}. (${L[j] || '-'})</b> ${esc((it.acceptableAnswers || [])[0] || '')}<span>${esc(it.meaning || '')}</span>${it.exp ? `<em>${esc(it.exp)}</em>` : ''}</li>`;
  }).join('');
  return `
    <div class="vb-pr">
      <div class="vb-pr-head">
        <div><p>VocaBridge 토익 Part 5 문법</p><h3>${esc(a.title)}${withAnswers ? ' (정답 · 해설)' : ''}</h3></div>
        <div class="vb-pr-meta"><p>이름: <b>${esc(a.studentName || '')}</b></p><p>날짜: ${nowLabel().slice(0, 10)} · 점수: ____ / ${items.length}</p><p>제한 시간 ${a.timeLimitMin || Math.ceil(items.length / 3)}분</p></div>
      </div>
      <p class="vb-pr-guide">빈칸에 들어갈 가장 알맞은 것을 (A)~(D) 중에서 고르세요.</p>
      <ol class="vb-pr-list">${qs}</ol>
      ${withAnswers ? `<div class="vb-pr-key"><h4>정답과 해설</h4><ol>${key}</ol></div>` : ''}
    </div>
  `;
}

/** 인쇄 창의 제목·형식 목록을 단어 시험지 / 문법 시험지에 맞춘다 */
const PRINT_FORMATS = {
  words: { title: 'A4 단어 시험지 미리보기', opts: [['en2ko', '영단어 → 뜻 쓰기'], ['ko2en', '뜻 → 영단어 쓰기'], ['answer', '선생님용 정답지']] },
  grammar: { title: 'A4 문법 시험지 미리보기', opts: [['en2ko', '문제지'], ['answer', '정답 · 해설지']] }
};
function setPrintModalMode(kind) {
  const cfg = PRINT_FORMATS[kind] || PRINT_FORMATS.words;
  const t = document.getElementById('print-modal-title');
  if (t) t.textContent = cfg.title;
  const sel = document.getElementById('print-format-select');
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = cfg.opts.map(([v, label]) => `<option value="${v}">${label}</option>`).join('');
  sel.value = cfg.opts.some(([v]) => v === prev) ? prev : cfg.opts[0][0];
}

function openGrammarPrintModal(a) {
  if (!a || !(a.grammarKeys || []).length) { showToast('인쇄할 문항이 없어요.', 'error'); return; }
  currentPrintContext = { title: a.title, studentName: a.studentName, wordsList: [], grammar: a };
  setPrintModalMode('grammar');
  const sel = document.getElementById('print-format-select');
  const html = buildGrammarPrintSheetHtml(a, sel ? sel.value : 'en2ko');
  document.getElementById('print-preview-body').innerHTML = html;
  document.getElementById('print-sheet-area').innerHTML = html;
  const modal = document.getElementById('print-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}
