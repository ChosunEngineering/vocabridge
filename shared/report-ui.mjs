// VocaBridge V8 Shared Module: 선생님 결과 분석 (학생별 현황 · 문법 유형별 정답률)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) after today-ui.
// 위쪽 함수는 순수 함수(테스트 대상), 아래 render/bind 함수는 앱 전역(state, esc …)을 쓴다.
// 근거가 되는 숫자는 선생님이 낸 시험의 채점 결과뿐이다. 학생의 자율 학습 기록은 받지도 보여 주지도 않는다.
// 선생님 기기의 자기 학습 기록은 학생 분석에 쓰지 않는다.
// ---------------------------------------------------------------------------
import { getGrammarItem, GRAMMAR_UNIT_MAP, buildGrammarExamItems, grammarSeedRandom } from './grammar-engine.mjs';
import { VB_DONT_KNOW, vbIsDontKnow, vbBuildClozeItem, vbMaskSentenceCloze, vbFindSmartConfusables, vbInterchangeable, vbPosKind } from './vocab-forms.mjs';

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

/** 학생이 '모름'을 명시적으로 선택한 단어만 빈도순으로 추출 (기초 암기 보강 출제용) */
export function frequentDontKnowWords(results, limit = 15) {
  const cnt = new Map();
  (results || []).forEach((r) => {
    if (isGrammarResult(r)) return;
    (r.details || []).forEach((d) => {
      if (d.isCorrect || !d.word || !vbIsDontKnow(String(d.userAns || '').trim())) return;
      const k = d.wordId || d.word;
      const x = cnt.get(k) || { wordId: d.wordId, word: d.word, meaning: d.meaning, n: 0 };
      x.n += 1;
      cnt.set(k, x);
    });
  });
  return [...cnt.values()].sort((a, b) => b.n - a.n || String(a.word).localeCompare(String(b.word))).slice(0, limit);
}

/** 정답이지만 오래 망설인(>=8초) 불안정 기억 단어 ID 추출 */
export function collectHesitantWordIds(results, limit = 15) {
  const cnt = new Map();
  (results || []).forEach((r) => {
    if (isGrammarResult(r)) return;
    (r.hesitantWordIds || []).forEach((wid) => {
      if (wid) cnt.set(wid, (cnt.get(wid) || 0) + 1);
    });
    (r.details || []).forEach((d) => {
      if (d && d.hesitant && d.wordId) cnt.set(d.wordId, (cnt.get(d.wordId) || 0) + 1);
    });
  });
  return [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
}

/**
 * 동명이인·이름 변경 안전 매칭:
 * 1) 양쪽에 id(studentId / stu.id)가 있으면 id 일치로만 판정
 * 2) 예전 로컬 기록처럼 studentId가 없을 때만 이름으로 폴백하되, 동명이인이 있으면 오매칭을 피한다
 */
export function matchesStudentRecord(rec, stu, allStudents = []) {
  if (!rec || !stu) return false;
  const rId = rec.studentId || rec.cloudStudentId || '';
  const sId = stu.id || stu.cloudId || '';
  if (rId && sId) return String(rId) === String(sId);
  if (rId && !sId) return false;
  if (rec.studentName !== stu.name) return false;
  if (sId && Array.isArray(allStudents) && allStudents.filter((x) => x && x.name === stu.name).length > 1) {
    // 동명이인이 있는 경우 첫 번째 동명이인에게만 레거시 무ID 기록을 귀속해 중복 집계를 막는다
    const firstSame = allStudents.find((x) => x && x.name === stu.name);
    return !firstSame || (firstSame.id || firstSame.cloudId || '') === sId;
  }
  return true;
}

export function studentFilterKey(stu, allStudents = []) {
  if (!stu) return '전체';
  const sId = stu.id || stu.cloudId || '';
  const hasDupName = Array.isArray(allStudents) && allStudents.filter((x) => x && x.name === stu.name).length > 1;
  return (sId && hasDupName) ? `id:${sId}` : stu.name;
}

export function resolveFilteredStudent(filterVal, students = []) {
  if (!filterVal || filterVal === '전체') return null;
  if (String(filterVal).startsWith('id:')) {
    const targetId = String(filterVal).slice(3);
    return (students || []).find((s) => s && String(s.id || s.cloudId || '') === targetId) || null;
  }
  return (students || []).find((s) => s && s.name === filterVal) || null;
}

/** '모름(미암기)' 비율 vs '함정 보기 오선택(혼동)' 비율 정밀 진단 */
export function diagnoseWrongBehavior(results) {
  let totalItems = 0;
  let totalWrong = 0;
  let dontKnowCount = 0;
  let blankCount = 0;
  let mispickedCount = 0;
  let hesitantCount = 0;
  let latSum = 0;
  let latN = 0;

  (results || []).forEach((r) => {
    if (!r || !Array.isArray(r.details)) return;
    const sum = summarizeWrongAnswers(r.details);
    totalItems += r.details.length;
    totalWrong += sum.totalWrong;
    dontKnowCount += sum.dontKnowCount;
    blankCount += sum.blankCount;
    mispickedCount += sum.mispickedCount;
    r.details.forEach((d) => {
      if (d && d.hesitant) hesitantCount += 1;
      if (d && Number(d.latencySec) > 0) { latSum += Number(d.latencySec); latN += 1; }
    });
  });

  const unlearnedCount = dontKnowCount + blankCount;
  const unlearnedPct = totalWrong > 0 ? Math.round((unlearnedCount / totalWrong) * 100) : 0;
  const trapPct = totalWrong > 0 ? Math.max(0, 100 - unlearnedPct) : 0;
  const avgLatencySec = latN > 0 ? Math.round((latSum / latN) * 10) / 10 : null;

  let headline = '아직 제출한 시험이 없습니다.';
  let prescription = '시험을 제출하면 몰라서 틀린 문제와 헷갈려서 틀린 문제를 나누어 보여 드립니다.';
  if (totalItems > 0 && totalWrong === 0) {
    headline = hesitantCount > 0 ? `모두 맞혔지만 ${hesitantCount}문항은 8초 넘게 걸렸습니다.` : '틀린 문제 없이 모두 맞혔습니다.';
    prescription = hesitantCount > 0
      ? '늦게 답한 단어만 모아 한 번 더 시험을 보내면 푸는 속도가 빨라집니다.'
      : '다음 범위로 넘어가거나 예문 빈칸처럼 더 어려운 유형을 보내 보세요.';
  } else if (totalWrong > 0) {
    if (unlearnedPct >= 50) {
      headline = `틀린 문제의 ${unlearnedPct}%는 모름을 고르거나 답을 비운 문제입니다.`;
      prescription = '뜻을 익히는 것이 먼저입니다. 모름을 고른 단어로 뜻 고르기 시험을 보내 보세요.';
    } else {
      headline = `틀린 문제의 ${trapPct}%는 비슷한 보기를 잘못 고른 문제입니다.`;
      prescription = '뜻은 대략 알지만 철자, 품사, 전치사가 비슷한 보기에서 헷갈립니다. 예문 빈칸 시험이 도움이 됩니다.';
    }
  }

  return {
    totalItems,
    totalWrong,
    dontKnowCount,
    blankCount,
    mispickedCount,
    unlearnedPct,
    trapPct,
    hesitantCount,
    avgLatencySec,
    headline,
    prescription
  };
}

/** 최근 성적 추이 계산 (results는 최신순 배열 가정) */
export function computeScoreTrend(results) {
  const list = (results || []).filter((r) => r && Number.isFinite(Number(r.score)));
  if (!list.length) {
    return { count: 0, recentAvg: null, prevAvg: null, delta: null, passRatePct: null, trendLabel: '기록 없음', tone: 'neutral' };
  }
  const recentSlice = list.slice(0, Math.min(3, list.length));
  const prevSlice = list.slice(recentSlice.length, recentSlice.length + 3);
  const recentAvg = Math.round(recentSlice.reduce((a, r) => a + Number(r.score), 0) / recentSlice.length);
  const prevAvg = prevSlice.length ? Math.round(prevSlice.reduce((a, r) => a + Number(r.score), 0) / prevSlice.length) : null;
  const delta = prevAvg !== null ? recentAvg - prevAvg : null;
  const passCount = list.filter((r) => r.passed).length;
  const passRatePct = Math.round((passCount / list.length) * 100);

  let trendLabel = `최근 평균 ${recentAvg}점`;
  let tone = 'neutral';
  if (delta !== null) {
    if (delta >= 4) { trendLabel = `이전보다 ${delta}점 올랐습니다`; tone = 'up'; }
    else if (delta <= -4) { trendLabel = `이전보다 ${-delta}점 내렸습니다`; tone = 'down'; }
    else { trendLabel = '이전과 비슷합니다'; tone = 'neutral'; }
  }
  return { count: list.length, recentAvg, prevAvg, delta, passRatePct, trendLabel, tone };
}

const avgScore = (arr) => (arr.length ? Math.round(arr.reduce((a, r) => a + (Number(r.score) || 0), 0) / arr.length) : null);

/** 학생별 요약 (results는 최신순, 동명이인/이름 변경 안전 매칭 적용) */
export function studentSummaries(results, assignments, students) {
  const allStudents = students || [];
  return allStudents.map((s) => {
    const rs = (results || []).filter((r) => matchesStudentRecord(r, s, allStudents));
    const asgs = (assignments || []).filter((a) => matchesStudentRecord(a, s, allStudents));
    const gram = rs.filter(isGrammarResult);
    const vocab = rs.filter((r) => !isGrammarResult(r));
    const gAcc = grammarAccuracyByUnit(gram);
    const behavior = diagnoseWrongBehavior(rs);
    const trend = computeScoreTrend(rs);
    return {
      id: s.id || s.cloudId || '',
      filterKey: studentFilterKey(s, allStudents),
      name: s.name,
      target: s.target || '',
      memo: s.memo || '',
      count: rs.length,
      vocabAvg: avgScore(vocab),
      grammarAvg: avgScore(gram),
      latest: rs[0] || null,
      pending: asgs.filter((a) => a.status === 'pending').length,
      gAcc,
      weak: weakestGrammarUnits(gAcc, 3),
      behavior,
      trend
    };
  });
}

// ----- 화면 -----------------------------------------------------------------------
function reportPct(c, n) {
  return n ? Math.round((c / n) * 100) : 0;
}

/** 숫자는 상자로 늘어놓지 않고 문장으로 말한다. */
function reportSummaryHtml(scopeResults, scopeAssign) {
  if (!scopeAssign.length && !scopeResults.length) return { title: '아직 보낸 시험이 없습니다', text: '단어장이나 문법에서 시험을 만들어 보내면 결과가 여기에 모입니다.' };
  const va = avgScore(scopeResults.filter((r) => !isGrammarResult(r)));
  const ga = avgScore(scopeResults.filter(isGrammarResult));
  const pending = scopeAssign.filter((a) => a.status === 'pending').length;
  const avg = [va == null ? '' : `단어 시험 평균은 ${va}점`, ga == null ? '' : `문법 시험 평균은 ${ga}점`].filter(Boolean).join(', ');
  return {
    title: pending ? `아직 보지 않은 시험이 ${pending}개 있습니다` : (scopeResults.length ? '보낸 시험을 모두 보았습니다' : '제출된 결과가 없습니다'),
    text: `시험 ${scopeAssign.length}개를 보냈고 결과 ${scopeResults.length}개를 받았습니다.${avg ? ` ${avg}입니다.` : ''}`
  };
}

function renderRosterTable(rows, sum) {
  return `
    <section class="u-card u-stack">
      <div><h2 class="u-title">${sum.title}</h2><p class="u-text">${sum.text}</p></div>
      ${rows.length ? `<div class="u-list">
        ${rows.map((s) => {
          const avg = [s.vocabAvg == null ? '' : `단어 ${s.vocabAvg}점`, s.grammarAvg == null ? '' : `문법 ${s.grammarAvg}점`].filter(Boolean).join(', ');
          const more = [
            s.pending ? `안 본 시험 ${s.pending}개` : '',
            s.trend && s.trend.delta !== null ? s.trend.trendLabel : '',
            s.weak.length ? `약한 문법은 ${s.weak.slice(0, 2).map((w) => `${GRAMMAR_UNIT_MAP[w.unitId].title}(${reportPct(w.c, w.n)}%)`).join(', ')}` : ''
          ].filter(Boolean).map((t) => esc(t)).join('. ');
          return `
          <button type="button" data-report-stu="${esc(s.filterKey || s.name)}">
            <span class="grow"><b class="u-sub">${esc(s.name)}</b><span class="u-note">${more || esc(s.target || '아직 특별한 점이 없습니다')}</span></span>
            <span class="u-text vb-rp-avg">${avg || '결과 없음'}</span>
            <i data-lucide="chevron-right" class="w-5 h-5 shrink-0 text-slate-500"></i>
          </button>`;
        }).join('')}
      </div>` : ''}
    </section>
  `;
}

/** 근거가 충분한 유형(minN문항 이상)을 먼저, 그 안에서는 (c+1)/(n+2)가 낮은 순 */
export function sortUnitsByWeakness(acc, minN = 3) {
  const sm = (x) => (x.c + 1) / (x.n + 2);
  return Object.keys(acc || {}).map((u) => ({ unitId: u, ...acc[u] })).filter((x) => x.n > 0)
    .sort((a, b) => (a.n < minN) - (b.n < minN) || sm(a) - sm(b) || b.n - a.n);
}

function renderStudentReportPanel(s, scopeResults, sum) {
  const units = sortUnitsByWeakness(s.gAcc);
  const words = frequentWrongWords(scopeResults, 10);
  const dkWords = frequentDontKnowWords(scopeResults, 15);
  const hesitantIds = collectHesitantWordIds(scopeResults, 12);
  const mixIds = [...new Set([...words.map((w) => w.wordId).filter(Boolean), ...hesitantIds])].slice(0, 20);
  const beh = s.behavior || diagnoseWrongBehavior(scopeResults);
  const tr = s.trend || computeScoreTrend(scopeResults);
  const weakIds = s.weak.map((w) => w.unitId);
  const stu = esc(s.name);
  const wordsAttr = (ids, label, mode) => `data-assign-words="${esc(ids.filter(Boolean).join(','))}" data-assign-label="${label}" data-assign-mode="${mode}" data-assign-student="${stu}"`;
  // 이 학생에게 가장 필요한 시험 하나만 진한 버튼으로 두고, 나머지는 메뉴에 둔다.
  const acts = [];
  const dkAct = dkWords.length ? { label: '모름을 고른 단어로 시험', attr: wordsAttr(dkWords.map((w) => w.wordId), '모른다고 답한 단어 시험', 'meaning') } : null;
  const wrongAct = words.length ? { label: '자주 틀린 단어로 시험', attr: wordsAttr(words.map((w) => w.wordId), '자주 틀린 단어 시험', 'collocation') } : null;
  if (dkAct && beh.unlearnedPct >= 50) acts.push(dkAct, wrongAct); else acts.push(wrongAct, dkAct);
  acts.push({ label: weakIds.length ? '약한 문법으로 시험' : '문법 시험 보내기', attr: `data-assign-units="${esc(weakIds.join(','))}" data-assign-student="${stu}"` });
  if (hesitantIds.length && mixIds.length) acts.push({ label: '틀리거나 늦게 답한 단어로 시험', attr: wordsAttr(mixIds, '틀리거나 늦게 답한 단어 시험', 'collocation') });
  const [first, ...others] = acts.filter(Boolean);
  const unanswered = beh.dontKnowCount + beh.blankCount;
  return `
    <section class="u-card u-stack">
      <div>
        <h2 class="u-title">${stu}</h2>
        ${s.target || s.memo ? `<p class="u-note">${esc([s.target, s.memo].filter(Boolean).join(', '))}</p>` : ''}
      </div>
      <p class="u-text">${sum.title}. ${sum.text}</p>
      ${scopeResults.length ? `
      <div><p class="u-sub">${esc(beh.headline)}</p><p class="u-text">${esc(beh.prescription)}</p></div>
      <dl>
        <div class="u-pair"><dt>최근 점수</dt><dd class="${tr.tone === 'up' ? 'u-ok' : (tr.tone === 'down' ? 'u-no' : '')}">${esc(tr.trendLabel)}</dd></div>
        <div class="u-pair"><dt>합격한 시험</dt><dd>${tr.count}개 중 ${scopeResults.filter((r) => r.passed).length}개</dd></div>
        ${beh.totalWrong ? `<div class="u-pair"><dt>틀린 문제</dt><dd>${beh.totalWrong}개 중 모름 ${unanswered}개</dd></div>` : ''}
        ${beh.avgLatencySec !== null ? `<div class="u-pair"><dt>한 문제에 걸린 시간</dt><dd>평균 ${beh.avgLatencySec}초</dd></div>` : ''}
      </dl>` : ''}
      <div class="u-inline">
        <button type="button" class="u-btn main grow" ${first.attr}>${first.label}</button>
        ${others.length ? `<details class="u-menu"><summary class="u-btn" aria-label="다른 시험 보내기" title="다른 시험 보내기"><i data-lucide="ellipsis"></i></summary><div>${others.map((a) => `<button type="button" ${a.attr}>${a.label}</button>`).join('')}</div></details>` : ''}
      </div>
    </section>
    ${words.length ? `
    <section class="u-card">
      <h3 class="u-sub">자주 틀린 단어</h3>
      <ul class="vb-rp-wl">${words.map((w) => `<li><b class="u-en">${esc(w.word)}</b><span class="u-note">${w.n}번 틀림${w.dontKnow ? `, 모름 ${w.dontKnow}번` : ''}</span></li>`).join('')}</ul>
    </section>` : ''}
    ${units.length ? `
    <section class="u-card u-stack">
      <h3 class="u-sub">문법 단원별 정답률</h3>
      <div class="vb-g-byunit">${units.slice(0, 8).map((u) => {
        const unit = GRAMMAR_UNIT_MAP[u.unitId];
        const pct = reportPct(u.c, u.n);
        return `<div class="vb-g-urow static${u.n < 3 ? ' thin' : ''}"><span class="n">${esc(unit.code.slice(-2))}</span><span class="t">${esc(unit.title)}</span><span class="vb-g-bar ${pct >= 85 ? 'good' : (pct < 60 ? 'bad' : '')}"><i style="width:${pct}%"></i></span><span class="s">${u.n}문항 중 ${u.c}</span></div>`;
      }).join('')}</div>
      ${units.some((u) => u.n < 3) ? '<p class="u-note">흐린 줄은 푼 문항이 적어 참고만 하세요.</p>' : ''}
    </section>` : ''}
  `;
}

function reportFilterRecords(list) {
  const f = state.reportStudentFilter || '전체';
  if (f === '전체') return list || [];
  const stu = resolveFilteredStudent(f, state.students || []);
  if (stu) return (list || []).filter((r) => matchesStudentRecord(r, stu, state.students || []));
  return (list || []).filter((r) => r && r.studentName === f);
}

function renderTutorInsights() {
  const filter = state.reportStudentFilter || '전체';
  const scopeResults = reportFilterRecords(state.results);
  const scopeAssign = reportFilterRecords(state.assignments);
  const rows = studentSummaries(state.results, state.assignments, state.students);
  const one = filter === '전체' ? null : rows.find((r) => r.filterKey === filter || r.name === filter);
  const sum = reportSummaryHtml(scopeResults, scopeAssign);
  return one ? renderStudentReportPanel(one, scopeResults, sum) : renderRosterTable(rows, sum);
}

/** 단어 시험 오답 유형 (철자 · 문맥 결합 · 의미). 문법 시험은 제외한다. */
function renderVocabErrorCard(scopeResults) {
  const vocab = scopeResults.filter((r) => !isGrammarResult(r));
  if (!vocab.length) return '';
  const diag = diagnoseErrorPatterns(vocab);
  const m = diag.metrics;
  const row = (label, pct) => `<div class="vb-rp-kind"><span>${label}</span><b>${pct}%</b><div class="u-progress"><i style="width:${pct}%"></i></div></div>`;
  return `
    <section class="u-card u-stack">
      <div><h2 class="u-sub">단어를 틀리는 까닭</h2><p class="u-text">${esc(diag.headline)}</p></div>
      ${m.totalWrong ? `<div class="u-stack">${row('뜻이 바로 떠오르지 않음', m.semanticPct)}${row('예문 속 쓰임과 전치사', m.contextPct)}${row('철자 한두 글자', m.orthoPct)}</div>` : ''}
      <p class="u-text">${esc(diag.prescription)}</p>
      ${diag.weakWordIds.length ? '<div><button id="btn-ai-prescribe-test" type="button" class="u-btn">틀린 단어와 헷갈리는 단어로 시험</button></div>' : ''}
    </section>
  `;
}

const REPORT_PAGE = 12;
function reportScopedResults() {
  return reportFilterRecords(state.results);
}
function reportVisibleResults() {
  const all = reportScopedResults();
  return state.reportShowAll ? all : all.slice(0, REPORT_PAGE);
}
function reportMoreButton() {
  const n = reportScopedResults().length - REPORT_PAGE;
  return !state.reportShowAll && n > 0 ? `<button type="button" class="u-btn vb-rp-more" data-report-more>이전 결과 ${n}개 더 보기</button>` : '';
}

/** 결과 한 줄의 오답 요약. 단어 시험은 단어로, 문법 시험은 단원으로 묶어 말한다. */
function renderResultWrongBlock(r) {
  const { wrong } = summarizeWrongAnswers(r && r.details);
  if (!wrong.length) return '<p class="u-text u-ok">모두 맞혔습니다.</p>';
  const isDk = (d) => vbIsDontKnow(String(d.userAns || '').trim());
  let label = '틀린 단어';
  let items;
  if (isGrammarResult(r)) {
    label = '틀린 단원';
    const cnt = {};
    wrong.forEach((d) => {
      const it = getGrammarItem(d.wordId);
      if (!it) return;
      const x = cnt[it.unit.id] || (cnt[it.unit.id] = { n: 0, dk: 0 });
      x.n += 1;
      if (isDk(d)) x.dk += 1;
    });
    items = Object.keys(cnt).sort((a, b) => cnt[b].n - cnt[a].n).map((u) => `${esc(GRAMMAR_UNIT_MAP[u].title)} ${cnt[u].n}개${cnt[u].dk ? `(모름 ${cnt[u].dk})` : ''}`);
  } else {
    items = wrong.map((d) => `${esc(d.word)}${isDk(d) ? '(모름)' : ''}`);
  }
  return `
    <p class="u-text"><span class="u-note">${label}</span> ${items.join(', ')}</p>
    <div><button type="button" data-retest-result="${esc(r.id)}" class="u-btn">틀린 ${wrong.length}문제로 다시 시험</button></div>`;
}

/** '2026-12-24 19:04' 을 '12월 24일 19:04' 로 */
function reportWhen(v) {
  const m = /^\d{4}-(\d{2})-(\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || ''));
  return m ? `${Number(m[1])}월 ${Number(m[2])}일${m[3] ? ` ${m[3]}` : ''}` : String(v || '');
}

/** 채점 결과 한 건 */
function renderResultRow(r) {
  const notes = [
    r.tabLeaveCount > 0 ? `시험 중 다른 화면을 ${r.tabLeaveCount}번 보았습니다.` : '',
    r.hesitantWordIds && r.hesitantWordIds.length ? `${r.hesitantWordIds.length}문제는 맞혔지만 오래 걸렸습니다.` : ''
  ].filter(Boolean).join(' ');
  return `
    <article class="vb-rp-res">
      <div class="u-between">
        <div class="min-w-0"><h3 class="u-sub">${esc(r.title)}</h3><p class="u-note">${esc(r.studentName)}, ${esc(reportWhen(r.submittedAt))}</p></div>
        <p class="vb-rp-score"><b class="${r.passed ? 'u-ok' : 'u-no'}">${Number(r.score) || 0}점</b><span class="u-note">${r.passed ? '합격' : '불합격'}, ${r.total}개 중 ${r.correctCount}개</span></p>
      </div>
      ${notes ? `<p class="u-note">${notes}</p>` : ''}
      ${renderResultWrongBlock(r)}
    </article>`;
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
      if (!ids.length) { showToast('단어장에 없는 단어라 시험을 만들 수 없습니다.', 'error'); return; }
      state.selectedWordIds = ids;
      const stu = btn.getAttribute('data-assign-student');
      if (stu) state.activeStudentName = stu;
      const labelPrefix = btn.getAttribute('data-assign-label') || '자주 틀린 단어 시험';
      const prefMode = btn.getAttribute('data-assign-mode') || '';
      const t = document.getElementById('af-title');
      if (t) t.value = `${labelPrefix} (${ids.length}개)`;
      const mSel = document.getElementById('af-mode');
      if (mSel && prefMode) mSel.value = prefMode;
      openAssignModal();
    });
  });
}

// ----- 토익 Part 5 어휘 시험지 인쇄 (빈칸 4지선다 문제지 + 정답·해설지, 시드 고정으로 문제지/해설지 보기 순서 100% 일치) -----
export function buildVocabPart5PrintItems(wordsList, pool, seed = 'vb-print') {
  const rand = grammarSeedRandom(String(seed || 'vb-print'));
  const basePool = Array.isArray(pool) && pool.length >= 4 ? pool : (wordsList || []);
  return (wordsList || []).filter(Boolean).map((w, idx) => {
    const confs = vbFindSmartConfusables(w, basePool, 4).map((x) => x.wordObj);
    const cloze = vbBuildClozeItem(w, basePool, { confusables: confs, random: rand });
    if (cloze && w.exampleEn) {
      return {
        num: 101 + idx,
        kind: 'cloze',
        prompt: vbMaskSentenceCloze(w.exampleEn, w.word, w.pos, w.ipa),
        options: cloze.options,
        answer: cloze.answer,
        headword: w.word,
        pos: w.pos || '',
        meaning: w.meaning || '',
        exampleKo: w.exampleKo || '',
        preps: Array.isArray(w.prepositions) ? w.prepositions.slice(0, 2).join(' · ') : ''
      };
    }
    // 예문이 없는 사용자 추가 단어는 같은 품사 뜻 4지선다로 안전하게 폴백
    const wKind = vbPosKind(w.pos);
    const cands = basePool.filter((c) => c && c.id !== w.id && c.meaning && !vbInterchangeable(w, c));
    const samePos = cands.filter((c) => vbPosKind(c.pos) === wKind);
    const src = samePos.length >= 3 ? samePos : cands;
    const picked = [];
    const used = new Set([w.meaning]);
    let tries = 0;
    while (picked.length < 3 && tries < 80 && src.length > 0) {
      tries += 1;
      const c = src[Math.floor(rand() * src.length)];
      if (c && c.meaning && !used.has(c.meaning)) {
        used.add(c.meaning);
        picked.push(c.meaning);
      }
    }
    while (picked.length < 3) picked.push(`오답 보기 ${picked.length + 1}`);
    const options = [w.meaning, ...picked];
    for (let i = options.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    return {
      num: 101 + idx,
      kind: 'meaning',
      prompt: `다음 중 '${w.word}'${w.pos ? ` (${w.pos})` : ''}의 가장 알맞은 뜻은?`,
      options,
      answer: w.meaning,
      headword: w.word,
      pos: w.pos || '',
      meaning: w.meaning || '',
      exampleKo: w.exampleKo || '',
      preps: Array.isArray(w.prepositions) ? w.prepositions.slice(0, 2).join(' · ') : ''
    };
  });
}

export function buildVocabPart5PrintSheetHtml({
  title = '토익 Part 5 어휘 실전 시험지',
  studentName = '',
  wordsList = [],
  pool = [],
  format = 'part5',
  dateLabel = '',
  seed = ''
} = {}) {
  const escFn = typeof esc === 'function'
    ? esc
    : (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const withAnswers = format === 'part5_answer';
  const stableSeed = seed || `${title}|${(wordsList || []).map((w) => w && (w.id || w.word)).join(',')}`;
  const items = buildVocabPart5PrintItems(wordsList, pool, stableSeed);
  const L = ['A', 'B', 'C', 'D'];
  const qs = items.map((it) => `
    <li class="vb-pr-q">
      <p><b>${it.num}.</b> ${escFn(it.prompt)}</p>
      <ol class="vb-pr-opts">${it.options.map((o, j) => `<li class="${withAnswers && o === it.answer ? 'ans' : ''}">(${L[j] || j + 1}) ${escFn(o)}</li>`).join('')}</ol>
    </li>
  `).join('');
  const key = items.map((it) => {
    const j = it.options.indexOf(it.answer);
    // 정답이 곧 표제어인 빈칸 문제에서 'comply comply'처럼 단어가 두 번 찍히지 않게 한다.
    const head = it.headword && String(it.headword).toLowerCase() !== String(it.answer).toLowerCase() ? it.headword : '';
    const meta = [head, it.pos, it.meaning].filter(Boolean).join(' · ');
    const sub = [it.exampleKo ? `해석: ${it.exampleKo}` : '', it.preps ? `함께 쓰는 표현: ${it.preps}` : ''].filter(Boolean).join(' / ');
    return `<li><b>${it.num}. (${L[j] || '-'})</b> ${escFn(it.answer)}<span>${escFn(meta)}</span>${sub ? `<em>${escFn(sub)}</em>` : ''}</li>`;
  }).join('');
  const dStr = dateLabel || (typeof nowLabel === 'function' ? nowLabel().slice(0, 10) : '');
  const limitMin = Math.max(3, Math.ceil(items.length * 0.4));
  return `
    <div class="vb-pr">
      <div class="vb-pr-head">
        <div><p>VocaBridge 토익 Part 5 실전 어휘</p><h3>${escFn(title)}${withAnswers ? ' (정답 · 해설지)' : ''}</h3></div>
        <div class="vb-pr-meta"><p>이름: <b>${escFn(studentName || '________________')}</b></p><p>날짜: ${escFn(dStr)} · 점수: ____ / ${items.length}</p><p>권장 풀이 시간 ${limitMin}분</p></div>
      </div>
      <p class="vb-pr-guide">각 문장의 빈칸(또는 질문)에 가장 알맞은 것을 (A)~(D) 중에서 고르세요.</p>
      <ol class="vb-pr-list">${qs}</ol>
      ${withAnswers ? `<div class="vb-pr-key"><h4>정답 및 어휘 해설</h4><ol>${key}</ol></div>` : ''}
    </div>
  `;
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
  words: {
    title: '단어 시험지',
    opts: [
      ['part5', 'Part 5 빈칸 문제지'],
      ['part5_answer', 'Part 5 정답과 해설'],
      ['en2ko', '영어 보고 뜻 쓰기'],
      ['ko2en', '뜻 보고 영어 쓰기'],
      ['answer', '단어 정답지']
    ]
  },
  grammar: { title: '문법 시험지', opts: [['en2ko', '문제지'], ['answer', '정답과 해설']] }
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

/**
 * 인쇄 시트 한 벌을 미리보기와 인쇄 영역에 함께 넣고 인쇄 모드로 표시한다.
 * - 두 곳에 같은 HTML을 넣지만 실제로 출력되는 것은 @media print 에서
 *   body.vb-printing #print-sheet-area 하나뿐이다(미리보기는 화면 전용).
 * - 모달을 닫으면 closePrintModal 이 body.vb-printing 을 떼어 낸다.
 */
export function vbShowPrintSheet(html) {
  const preview = document.getElementById('print-preview-body');
  const sheet = document.getElementById('print-sheet-area');
  if (preview) preview.innerHTML = html;
  if (sheet) sheet.innerHTML = html;
  document.body.classList.add('vb-printing');
}

function openGrammarPrintModal(a) {
  if (!a || !(a.grammarKeys || []).length) { showToast('인쇄할 문항이 없어요.', 'error'); return; }
  currentPrintContext = { title: a.title, studentName: a.studentName, wordsList: [], grammar: a };
  setPrintModalMode('grammar');
  const sel = document.getElementById('print-format-select');
  const html = buildGrammarPrintSheetHtml(a, sel ? sel.value : 'en2ko');
  vbShowPrintSheet(html);
  const modal = document.getElementById('print-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}
