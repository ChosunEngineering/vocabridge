// VocaBridge V8 Shared Module: 선생님 결과 분석 (학생별 현황 · 문법 유형별 정답률)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) after today-ui.
// 위쪽 함수는 순수 함수(테스트 대상), 아래 render/bind 함수는 앱 전역(state, esc …)을 쓴다.
// 근거가 되는 숫자는 학생의 시험 결과(채점된 답)와, 결과에 붙어 온 학습 리포트뿐이다.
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

  let headline = '아직 오답 행동 패턴을 분석할 시험 기록이 없습니다.';
  let prescription = '학생이 시험을 제출하면 기본 암기 부족(모름 선택)과 함정 보기 혼동을 나누어 맞춤 지도법을 제안합니다.';
  if (totalItems > 0 && totalWrong === 0) {
    headline = hesitantCount > 0 ? `전 문항 정답이나 ${hesitantCount}문항에서 풀이 망설임(8초 이상)이 감지됨` : '오답 없이 정확하고 빠르게 풀이했습니다.';
    prescription = hesitantCount > 0
      ? '정답은 맞혔지만 즉시 떠올리지 못한 단어가 있습니다. 망설인 단어 보강 시험으로 실전 Part 5 풀이 속도를 15초 이내로 줄여 주세요.'
      : '현재 난이도를 완전히 소화했습니다. 다음 단계 범위나 Part 5 예문 빈칸 실전 모드로 난이도를 높여 출제하세요.';
  } else if (totalWrong > 0) {
    if (unlearnedPct >= 50) {
      headline = `기본 뜻 미암기 비중 높음 (오답 중 '모름·미응답' ${unlearnedPct}% vs 함정 오선택 ${trapPct}%)`;
      prescription = '모르는 단어를 억지로 찍지 않고 정직하게 표시하고 있습니다. 예문 빈칸보다 먼저 [모름 단어만 보강 시험]으로 기본 뜻부터 10~15개씩 끊어 외우게 지도하세요.';
    } else {
      headline = `유사 보기 · 품사 함정 혼동 비중 높음 (함정 오선택 ${trapPct}% vs '모름' ${unlearnedPct}%)`;
      prescription = '단어의 대략적인 인상은 알지만 비슷한 철자·품사 파생어·짝꿍 전치사 함정에서 자주 틀립니다. 단어 학습창의 품사별 파생어 대조표와 [Part 5 예문 빈칸] 재시험이 효과적입니다.';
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
    if (delta >= 4) { trendLabel = `이전 대비 +${delta}점 상승`; tone = 'up'; }
    else if (delta <= -4) { trendLabel = `이전 대비 ${delta}점 하락 주의`; tone = 'down'; }
    else { trendLabel = `이전과 비슷 (${delta >= 0 ? `+${delta}` : delta}점)`; tone = 'neutral'; }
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
    const withReport = rs.find((r) => r.report);
    const report = withReport ? withReport.report : null;
    const gAcc = grammarAccuracyByUnit(gram, report);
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
      report,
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

function renderReportTiles(scopeResults, scopeAssign) {
  const gram = scopeResults.filter(isGrammarResult);
  const vocab = scopeResults.filter((r) => !isGrammarResult(r));
  const pending = scopeAssign.filter((a) => a.status === 'pending').length;
  const tile = (label, value, sub) => `<div class="vb-rp-tile"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;
  const va = avgScore(vocab);
  const ga = avgScore(gram);
  return `
    <section class="vb-rp-tiles">
      ${tile('보낸 시험', `${scopeAssign.length}`, pending ? `응시 대기 ${pending}` : (scopeAssign.length ? '모두 응시함' : '아직 없음'))}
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
        <div class="vb-rp-tr th"><span>학생</span><span>응시</span><span>단어 평균</span><span>문법 평균</span><span>대기</span><span>약한 문법 유형 · 성적 흐름</span></div>
        ${rows.map((s) => `
          <button type="button" class="vb-rp-tr" data-report-stu="${esc(s.filterKey || s.name)}">
            <span class="nm"><b>${esc(s.name)}</b>${s.target ? `<em>${esc(s.target)}</em>` : ''}</span>
            <span data-k="응시">${s.count}회</span>
            <span data-k="단어">${s.vocabAvg == null ? '-' : `${s.vocabAvg}점`}</span>
            <span data-k="문법">${s.grammarAvg == null ? '-' : `${s.grammarAvg}점`}</span>
            <span data-k="대기" class="${s.pending ? 'warn' : ''}">${s.pending}</span>
            <span class="wk">${s.trend && s.trend.delta !== null ? `<b class="vb-rp-trend ${s.trend.tone}">${esc(s.trend.trendLabel)}</b> · ` : ''}${s.weak.length ? s.weak.map((w) => `${esc(GRAMMAR_UNIT_MAP[w.unitId].code.slice(-2))} ${esc(GRAMMAR_UNIT_MAP[w.unitId].title)} ${reportPct(w.c, w.n)}%`).join(' · ') : '<i>문법 근거 수집 중</i>'}</span>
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
  const dkWords = frequentDontKnowWords(scopeResults, 15);
  const hesitantIds = collectHesitantWordIds(scopeResults, 12);
  const mixIds = [...new Set([...words.map((w) => w.wordId).filter(Boolean), ...hesitantIds])].slice(0, 20);
  const beh = s.behavior || diagnoseWrongBehavior(scopeResults);
  const tr = s.trend || computeScoreTrend(scopeResults);
  const rep = s.report;
  const recent = scopeResults.slice(0, 10);
  const weakIds = s.weak.map((w) => w.unitId);
  return `
    <section class="vb-rp-card">
      <div class="vb-rp-head row">
        <div>
          <button type="button" class="vb-rp-back" data-report-stu="전체">전체 학생</button>
          <h3>${esc(s.name)} 리포트</h3>
          <p>${esc([s.target, s.memo].filter(Boolean).join(' · ') || '학생 관리에서 목표 점수와 메모를 적어 두면 여기에 함께 표시됩니다.')}</p>
        </div>
        <div class="vb-rp-actions">
          <button type="button" class="vb-g-btn${weakIds.length ? ' primary' : ''}" data-assign-units="${esc(weakIds.join(','))}" data-assign-student="${esc(s.name)}">${weakIds.length ? '약한 문법 유형으로 시험' : '문법 시험 보내기'}</button>
          ${words.length ? `<button type="button" class="vb-g-btn" data-assign-words="${esc(words.map((w) => w.wordId).filter(Boolean).join(','))}" data-assign-label="[보강] 자주 틀린 단어" data-assign-mode="collocation" data-assign-student="${esc(s.name)}">자주 틀린 단어로 시험</button>` : ''}
          ${dkWords.length ? `<button type="button" class="vb-g-btn" data-assign-words="${esc(dkWords.map((w) => w.wordId).filter(Boolean).join(','))}" data-assign-label="[기초 보강] 모름 선택 단어" data-assign-mode="meaning" data-assign-student="${esc(s.name)}">'모름' 단어만 보강 시험 (${dkWords.length})</button>` : ''}
          ${hesitantIds.length && mixIds.length ? `<button type="button" class="vb-g-btn" data-assign-words="${esc(mixIds.join(','))}" data-assign-label="[속도·약점 보강] 망설인 단어+오답" data-assign-mode="collocation" data-assign-student="${esc(s.name)}">망설인 단어+오답 시험</button>` : ''}
        </div>
      </div>

      <div class="vb-rp-diag-box">
        <div class="vb-rp-diag-metrics">
          <div><span>성적 추이</span><b class="vb-rp-trend ${tr.tone}">${esc(tr.trendLabel)}</b><small>${tr.passRatePct !== null ? `통과율 ${tr.passRatePct}% (${tr.count}회)` : '제출 대기'}</small></div>
          <div><span>모름 · 미응답 비중</span><b>${beh.totalWrong ? `${beh.unlearnedPct}%` : '-'}</b><small>기본 암기 부족 ${beh.dontKnowCount + beh.blankCount}건</small></div>
          <div><span>함정 오선택 비중</span><b>${beh.totalWrong ? `${beh.trapPct}%` : '-'}</b><small>유사 보기 혼동 ${beh.mispickedCount}건</small></div>
          <div><span>평균 풀이 속도</span><b>${beh.avgLatencySec !== null ? `${beh.avgLatencySec}초` : '-'}</b><small>망설인 정답 ${beh.hesitantCount}건</small></div>
        </div>
        <p class="vb-rp-diag-rx"><b>맞춤 지도 처방:</b> ${esc(beh.headline)} — ${esc(beh.prescription)}</p>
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
  return reportFilterRecords(state.results);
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
      const labelPrefix = btn.getAttribute('data-assign-label') || '[보강] 자주 틀린 단어';
      const prefMode = btn.getAttribute('data-assign-mode') || '';
      const t = document.getElementById('af-title');
      if (t) t.value = `${labelPrefix} ${ids.length}개`;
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
    const sub = [it.exampleKo ? `해석: ${it.exampleKo}` : '', it.preps ? `짝꿍 표현: ${it.preps}` : ''].filter(Boolean).join(' / ');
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
    title: 'A4 토익 어휘 시험지 미리보기',
    opts: [
      ['part5', '토익 Part 5 빈칸 4지선다 문제지'],
      ['part5_answer', '토익 Part 5 정답 · 해설지'],
      ['en2ko', '단어 확인용 (영단어 → 뜻 쓰기)'],
      ['ko2en', '단어 확인용 (뜻 → 영단어 쓰기)'],
      ['answer', '단어 확인용 정답지']
    ]
  },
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
