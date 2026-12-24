// VocaBridge 시험 디자인 "부드러운 화면" (학생 앱 · 로그인 화면)
// ---------------------------------------------------------------------------
// 기본은 꺼져 있다. 주소에 ?look=soft 를 붙이면 켜지고 이 기기에 기억되며, ?look=basic 으로 끈다.
// 켜짐 표시는 <head> 의 짧은 스크립트가 <html class="vb-soft"> 로 남긴다 (화면이 바뀌며 깜빡이지 않게).
// 화면을 새로 만들지 않고 기존 버튼의 data 속성을 그대로 써서, 동작은 기본 화면과 같다.
// ---------------------------------------------------------------------------
import { buildTodayPlan } from './study-plan.mjs';

function vbSoftOn() {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('vb-soft');
}

/** 오늘 할 일 하나를 아치 하나로 그린다. 마친 일은 실선, 진행 중이면 한 만큼만 실선, 남은 일은 점선. */
function vbSoftBridge(rows) {
  const short = { exam: '시험', review: '복습', new: '새 단어', grammarReview: '문법 복습', grammar: '문법' };
  const list = rows.slice().sort((a, b) => Number(b.done) - Number(a.done));
  const pad = 14;
  const span = (360 - pad * 2) / list.length;
  const height = Math.min(62, span * 0.62);
  const base = height + 8;
  let arcs = '';
  let nodes = `<circle cx="${pad}" cy="${base}" r="7" class="on"></circle>`;
  let labels = '';
  list.forEach((r, i) => {
    const x = pad + span * i;
    const top = base - height * 1.3;
    const d = `M${x} ${base}C${x + span * 0.12} ${top} ${x + span * 0.88} ${top} ${x + span} ${base}`;
    const share = r.done ? 1 : Math.max(0, Math.min(1, Number(r.progress) || 0));
    if (share < 1) arcs += `<path d="${d}" class="rest"></path>`;
    if (share > 0) arcs += `<path d="${d}" class="walked" pathLength="100"${share < 1 ? ` stroke-dasharray="${Math.round(share * 100)} 200"` : ''}></path>`;
    nodes += `<circle cx="${x + span}" cy="${base}" r="7"${r.done ? ' class="on"' : ''}></circle>`;
    labels += `<text x="${x + span / 2}" y="${base + 26}" text-anchor="middle">${short[r.id] || ''}</text>`;
  });
  const doneCount = list.filter((r) => r.done).length;
  return `<svg class="vb-soft-bridge" role="img" aria-label="오늘 할 일 ${list.length}가지 중 ${doneCount}가지를 마쳤습니다" viewBox="0 0 360 ${Math.round(base + 34)}">${arcs}${nodes}${labels}</svg>`;
}

/** 첫 화면 문구: 지금 할 일 하나만 크게 말한다. */
function vbSoftHeadline(row, input) {
  if (!row) return { title: '오늘 할 학습을<br>모두 마쳤어요', button: '' };
  if (row.id === 'exam') return { title: `받은 시험이<br>${input.pendingExams.length}개 있어요`, button: '시험 보러 가기' };
  if (row.id === 'review') return { title: `잊기 직전인 단어<br>${input.dueWords}개가 있어요`, button: '복습 시작' };
  if (row.id === 'new') return { title: `새 단어 ${Number(row.arg) || 0}개를<br>익힐 차례예요`, button: '새 단어 시작' };
  if (row.id === 'grammarReview') return { title: `다시 볼 문법<br>${input.grammarDue}문항이 있어요`, button: '문법 복습 시작' };
  return { title: '문법을 이어서<br>연습할 차례예요', button: '문법 연습 시작' };
}

function vbSoftHome() {
  const input = todayPlanInput();
  const plan = buildTodayPlan(input);
  // 복습할 단어가 처음부터 없던 날은 '마친 일'로 세지 않는다.
  const rows = plan.rows.filter((r) => !(r.id === 'review' && r.done && !plan.log.reviews));
  const done = rows.filter((r) => r.done);
  const open = rows.filter((r) => !r.done && r.action);
  const first = open[0] || null;
  const head = vbSoftHeadline(first, input);
  const d = new Date();
  const dateLabel = `${d.getMonth() + 1}월 ${d.getDate()}일 ${['일', '월', '화', '수', '목', '금', '토'][d.getDay()]}요일`;
  const attrs = (r) => `data-today-action="${r.action}" data-today-arg="${esc(r.arg == null ? '' : String(r.arg))}"`;
  const rest = open.slice(1);
  // 개수는 제목이 이미 말하므로 마감만 남긴다.
  const detail = !first ? '' : (first.id === 'exam' ? first.detail.split(' · ').slice(1).join(' · ') : first.id === 'review' ? '잊기 전에 다시 보면 더 오래 기억나요' : first.detail);
  return `
    <section class="vb-soft-home" aria-labelledby="vb-soft-title">
      <div class="vb-soft-hero">
        <p class="vb-soft-date"><span>${dateLabel}</span><span>${done.length} / ${rows.length} 완료</span></p>
        <h2 id="vb-soft-title">${head.title}</h2>
        ${detail ? `<p class="vb-soft-detail${first.urgent ? ' urgent' : ''}">${esc(detail)}</p>` : ''}
        ${vbSoftBridge(rows)}
        ${first ? `<button type="button" class="vb-soft-main" ${attrs(first)}>${head.button}</button>` : ''}
      </div>
      ${rest.length ? `
      <div class="vb-soft-next">
        <h3>그다음</h3>
        ${rest.map((r) => `<button type="button" ${attrs(r)}><span><b>${esc(r.label)}</b><i>${esc(r.detail)}</i></span><em>시작</em></button>`).join('')}
      </div>` : ''}
      ${done.length ? `<p class="vb-soft-done">마친 일: ${done.map((r) => esc(r.label)).join(', ')}</p>` : ''}
    </section>
  `;
}

/** 시험 화면 아래에 두는 "기존 화면으로" 링크. 학습 기록은 그대로 남는다. */
function vbSoftFooter() {
  return '<p class="vb-soft-foot">새 디자인을 시험하는 화면입니다. <a href="?look=basic">기존 화면으로 보기</a></p>';
}
