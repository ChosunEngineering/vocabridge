// VocaBridge V8.1 Shared Module: 단어 미리보기 창 + 뒤로가기(back) 처리 (both apps)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) after
// report-ui. It uses the app globals state, esc, render, speakText,
// highlightWordInSentence, findFamilyWords, findConfusables, stopAutoPlay, showToast.
//
// 1) 단어 학습 화면의 "관련 단어 / 헷갈리기 쉬운 단어"를 누르면 화면을 바꾸지 않고
//    떠 있는 창(모바일: 아래에서 올라오는 시트, 넓은 화면: 가운데 카드)으로 보여 준다.
//    창 안에서 다른 단어를 누르면 창 위에 쌓이고, 뒤로가기·Esc·바깥 클릭은 한 겹씩 닫는다.
// 2) 브라우저/안드로이드 뒤로가기: history에 "가드" 한 칸을 넣어 두고 popstate에서
//      열린 창이 있으면 → 그 창만 닫는다
//      없으면 → "이전 화면 / 앱 종료 / 계속하기"를 묻는 안내창을 띄운다
// ---------------------------------------------------------------------------

const vbNav = {
  stack: [],          // 지나온 화면 [{ key, role, tab, label }]
  cur: null,
  restoring: false,
  armed: false,       // popstate 리스너 등록 여부
  atGuard: false,     // 현재 history 위치가 가드 칸인지
  exiting: false,
  exitHint: false,    // "한 번 더 누르면 종료" 상태
  peek: [],           // 미리보기 창 스택 [{ id, from, kind }]
  peekReturnFocus: null,
  dialogReturnFocus: null,
  peekCloseTimer: null,
  exitHintTimer: null,
  scroll: {},         // 화면별 마지막 스크롤 { key: { y, sig } }
  before: null,       // render 직전의 화면·스크롤
  lastSig: '',
  tabTap: false,      // 탭을 눌러 이동하는 중 (떠날 때 위치로 복귀)
  studyFit: null      // 단어 카드 맞춤 기준 { key, max }
};

const VB_NAV_STACK_MAX = 20;

export function vbNavScreenKey(s) {
  const role = s.role === 'tutor' ? 'tutor' : 'student';
  return `${role}:${role === 'tutor' ? s.tutorTab : s.studentTab}`;
}

/** 화면 이력에 새 화면을 넣는다 (같은 화면이 이미 있으면 그 뒤 기록은 버린다) */
export function vbNavPushScreen(stack, entry, max = VB_NAV_STACK_MAX) {
  const out = stack.filter((x) => x.key !== entry.key);
  out.push(entry);
  return out.length > max ? out.slice(out.length - max) : out;
}

/** 이 화면에서 돌아갈 수 있는 이전 화면 (같은 역할만) */
export function vbNavPrevScreen(stack, cur) {
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    if (!cur || (stack[i].role === cur.role && stack[i].key !== cur.key)) return stack[i];
  }
  return null;
}

/** render() 끝에서 호출: 화면이 바뀌었으면 이력에 남긴다 */
function vbNavTrackScreen() {
  const key = vbNavScreenKey(state);
  const role = state.role === 'tutor' ? 'tutor' : 'student';
  const tab = role === 'tutor' ? state.tutorTab : state.studentTab;
  const titleEl = document.getElementById('page-context-title');
  const label = (titleEl && titleEl.textContent.trim()) || '';
  if (!vbNav.cur) { vbNav.cur = { key, role, tab, label }; return; }
  if (vbNav.cur.key === key) { if (label) vbNav.cur.label = label; return; }
  if (!vbNav.restoring) vbNav.stack = vbNavPushScreen(vbNav.stack, vbNav.cur);
  vbNav.restoring = false;
  vbNav.stack = vbNav.stack.filter((x) => x.key !== key);
  vbNav.cur = { key, role, tab, label };
  if (vbNav.exitHint) { vbNav.exitHint = false; if (vbNav.exitHintTimer) { clearTimeout(vbNav.exitHintTimer); vbNav.exitHintTimer = null; } }
  if (vbNav.peek.length) vbPeekClose(true);
}

// ---------------------------------------------------------------- 스크롤 위치
// render()는 화면을 통째로 다시 그리므로 위치를 직접 챙긴다.
//  - 같은 화면을 다시 그릴 때(동기화·별표·미니 퀴즈 등): 보던 자리 그대로
//  - 탭이나 "이전 화면으로" 돌아올 때: 떠날 때 보던 자리로
//  - 그 밖의 새 화면, 시험·문법의 다음 문항: 맨 위부터

/** 같은 탭 안에서도 내용이 통째로 바뀌었는지 구분하는 표시 */
function vbNavScrollSig(s) {
  const tab = s.role === 'tutor' ? s.tutorTab : s.studentTab;
  if (tab === 'exam') {
    const ex = s.activeExam;
    return ex ? `exam:${ex.assignmentId}:${ex.finished ? 'done' : ex.currentIdx}` : 'exam:none';
  }
  if (tab === 'grammar') {
    const ss = s.grammarSession;
    if (ss) return `grammar:${ss.startedAt}:${ss.finishedAt ? 'done' : ss.pos}`;
    return `grammar:${s.grammarView || ''}:${s.grammarView === 'home' ? '' : s.activeGrammarId || ''}`;
  }
  if (tab === 'study' && s.role !== 'tutor' && typeof vbWordSig === 'function') return `study:${vbWordSig()}`;
  if (tab === 'listen' && typeof vbLcSig === 'function') return `listen:${vbLcSig()}`;
  return tab || '';
}

const VB_KEEP_SCROLL = '.vb-study-answer, .vb-study-tabs';

/** render() 시작에서 호출: 지금 위치를 적어 둔다 */
function vbNavScrollBefore() {
  const main = document.getElementById('app-main');
  vbNav.before = {
    key: vbNav.cur ? vbNav.cur.key : '',
    sig: vbNav.lastSig,
    y: window.scrollY || 0,
    back: vbNav.restoring || vbNav.tabTap,
    inner: main ? Array.from(main.querySelectorAll(VB_KEEP_SCROLL)).map((el) => [el.className, el.scrollTop, el.scrollLeft]) : [],
    open: main ? Array.from(main.querySelectorAll('details[open] > summary')).map((el) => el.textContent) : []
  };
}

/** render() 끝에서 호출. fit 은 단어 카드를 화면에 맞추고, 카드를 새로 맞췄으면 true 를 돌려준다. */
function vbNavScrollAfter(fit) {
  const b = vbNav.before;
  const key = vbNav.cur ? vbNav.cur.key : '';
  const sig = vbNavScrollSig(state);
  vbNav.before = null;
  vbNav.lastSig = sig;
  if (!b || !b.key) { fit(); return; }
  if (b.key !== key) {
    vbNav.scroll[b.key] = { y: b.y, sig: b.sig };
    vbNav.studyFit = null;
    const saved = vbNav.scroll[key];
    window.scrollTo(0, b.back && saved && saved.sig === sig ? saved.y : 0);
    fit();
    return;
  }
  if (b.sig !== sig) {
    // 같은 탭 안의 화면 이동 (단어장 → 주제 → 카드). 뒤로 올 때만 보던 자리로 돌린다.
    vbNav.scroll[b.sig] = { y: b.y };
    const was = vbNav.viewBack && vbNav.scroll[sig];
    vbNav.viewBack = false;
    window.scrollTo(0, was ? was.y : 0);
    fit();
    return;
  }
  const main = document.getElementById('app-main');
  if (main && b.open.length) {
    main.querySelectorAll('details:not([open]) > summary').forEach((el) => { if (b.open.includes(el.textContent)) el.parentElement.open = true; });
  }
  if (fit()) return; // 다음 단어 등으로 카드가 바뀌었다
  if (main) {
    main.querySelectorAll(VB_KEEP_SCROLL).forEach((el, i) => {
      const was = b.inner[i];
      if (was && was[0] === el.className) { el.scrollTop = was[1]; el.scrollLeft = was[2]; }
    });
  }
  if (Math.abs((window.scrollY || 0) - b.y) > 1) window.scrollTo(0, b.y);
}

/** 탭을 누르면 그 탭에서 보던 자리로, 이미 보고 있는 탭을 다시 누르면 맨 위로 */
function vbNavOnTabTap(e) {
  const btn = e.target && e.target.closest ? e.target.closest('[data-nav-tab]') : null;
  if (!btn) return;
  const cur = state.role === 'tutor' ? state.tutorTab : state.studentTab;
  const again = btn.getAttribute('data-nav-tab') === cur;
  vbNav.tabTap = true;
  if (btn.getAttribute('data-nav-tab') === 'study' && state.role !== 'tutor' && typeof vbWordOnTab === 'function') vbWordOnTab(again);
  if (btn.getAttribute('data-nav-tab') === 'listen' && typeof vbLcOnTab === 'function') vbLcOnTab(again);
  setTimeout(() => {
    vbNav.tabTap = false;
    if (again) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, 0);
}

// ---------------------------------------------------------------- history 가드
function vbNavArm() {
  if (vbNav.atGuard || vbNav.exiting) return;
  try {
    if (!history.state || history.state.vbNav !== 'base') history.replaceState(Object.assign({}, history.state || {}, { vbNav: 'base' }), '');
    history.pushState({ vbNav: 'guard' }, '');
    vbNav.atGuard = true;
  } catch (err) { /* sandboxed iframe 등: 뒤로가기 처리 없이 동작 */ }
}

function vbNavInit() {
  if (vbNav.armed || typeof window === 'undefined' || !window.history || typeof history.pushState !== 'function') return;
  vbNav.armed = true;
  // 뒤로가기로 창만 닫을 때 브라우저가 예전 스크롤 위치로 되돌리지 않게 한다. (위치는 위에서 직접 관리)
  try { history.scrollRestoration = 'manual'; } catch (err) { /* 미지원 브라우저 */ }
  window.addEventListener('click', vbNavOnTabTap, true);
  // Chrome은 사용자 조작 없이 넣은 history 칸을 뒤로가기에서 건너뛸 수 있어서, 첫 조작 때 가드를 건다.
  const armOnUse = () => {
    if (vbNav.exitHint) return;
    vbNavArm();
  };
  window.addEventListener('pointerdown', armOnUse, true);
  window.addEventListener('keydown', armOnUse, true);
  window.addEventListener('popstate', vbNavOnPop);
  window.addEventListener('keydown', vbNavOnKey, true);
  document.addEventListener('click', vbNavOnClick);
  vbApplyViewportProfile(false);
  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => vbApplyViewportProfile(true), 120);
  };
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
}

function vbNavOnPop(e) {
  if (vbNav.exiting) return;
  const st = e && e.state;
  if (st && st.vbNav === 'guard') { vbNav.atGuard = true; return; } // 앞으로 가기로 가드에 다시 들어옴
  vbNav.atGuard = false;
  if (vbNav.exitHint) return; // base 칸에 머문다 → 다음 뒤로가기는 브라우저가 처리(앱 종료)
  vbNavArm();
  if (vbNavCloseTop()) return;
  vbNavOpenExitDialog();
}

/** 가장 위에 열린 창 하나를 닫는다. 닫았으면 true */
function vbNavCloseTop() {
  if (document.getElementById('vb-exit')) { vbNavCloseExitDialog(); return true; }
  if (vbNav.peek.length) { vbPeekBack(); return true; }
  const gm = Array.from(document.querySelectorAll('.vb-g-modal')).pop();
  if (gm) {
    const btn = gm.querySelector('[data-g-close],[id$="-close"],[aria-label="닫기"]');
    if (btn) btn.click(); else gm.remove();
    return true;
  }
  const open = Array.from(document.querySelectorAll('div.fixed[id$="-modal"]')).filter((m) => {
    if (m.classList.contains('hidden')) return false;
    return m.classList.contains('flex') || getComputedStyle(m).display !== 'none';
  });
  const top = open.pop();
  if (top) {
    const btn = top.querySelector('[id^="close-"],[id$="-cancel-btn"],[id^="cancel-"]');
    if (btn) btn.click();
    else { top.classList.add('hidden'); top.classList.remove('flex'); }
    return true;
  }
  if (typeof vbWordBack === 'function' && vbWordBack()) return true;
  if (typeof vbLcBack === 'function' && vbLcBack()) return true;
  return false;
}

function vbNavOnKey(e) {
  const layer = document.getElementById('vb-exit') || (vbNav.peek.length ? document.getElementById('vb-peek') : null) || Array.from(document.querySelectorAll('.vb-g-modal')).pop() || null;
  if (!layer) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    vbNavCloseTop();
    return;
  }
  if (e.key === 'Tab') { vbNavTrapFocus(layer, e); return; }
  // 창이 떠 있는 동안 학습 화면 단축키(Space, 1~4, 화살표)가 뒤에서 실행되지 않게 막는다
  e.stopPropagation();
}

function vbNavTrapFocus(layer, e) {
  const items = Array.from(layer.querySelectorAll('button:not([disabled]),[href],input,[tabindex]:not([tabindex="-1"])')).filter((x) => x.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  e.stopPropagation();
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function vbNavOnClick(e) {
  const t = e.target && e.target.closest ? e.target : null;
  if (!t) return;
  const peekBtn = t.closest('[data-peek-word]');
  if (peekBtn) {
    e.preventDefault();
    vbPeekOpen(peekBtn.getAttribute('data-peek-word'), {
      from: peekBtn.getAttribute('data-peek-from') || '',
      kind: peekBtn.getAttribute('data-peek-kind') || 'family'
    });
    return;
  }
  const speakBtn = t.closest('[data-peek-speak]');
  if (speakBtn) { if (typeof speakText === 'function') speakText(speakBtn.getAttribute('data-peek-speak'), 'en-US', 0.9); return; }
  if (t.closest('[data-peek-close]')) { vbPeekClose(); return; }
  if (t.closest('[data-peek-back]')) { vbPeekBack(); return; }
  const studyBtn = t.closest('[data-peek-study]');
  if (studyBtn) { vbPeekStudy(studyBtn.getAttribute('data-peek-study')); return; }
  const exitAct = t.closest('[data-exit-act]');
  if (exitAct) { vbNavExitAction(exitAct.getAttribute('data-exit-act')); return; }
  const cueBtn = t.closest('[data-study-cue]');
  if (cueBtn) {
    state.studyCueMode = cueBtn.getAttribute('data-study-cue') || 'word';
    state.studyRecall = true;
    state.studyRevealedId = null;
    if (typeof saveState === 'function') saveState();
    if (typeof render === 'function') render();
    return;
  }
  const qBtn = t.closest('[data-study-queue]');
  if (qBtn) {
    vbApplyStudyQueuePreset(qBtn.getAttribute('data-study-queue') || 'all');
    return;
  }
  const miniBtn = t.closest('[data-mini-cloze-pick]');
  if (miniBtn) {
    const wid = miniBtn.getAttribute('data-mini-word') || '';
    const pick = miniBtn.getAttribute('data-mini-cloze-pick') || '';
    const ans = miniBtn.getAttribute('data-mini-ans') || '';
    if (!state.studyMiniQuiz) state.studyMiniQuiz = {};
    state.studyMiniQuiz[wid] = pick;
    if (pick && pick !== ans && Array.isArray(state.starredIds) && wid && !state.starredIds.includes(wid)) {
      state.starredIds.push(wid);
      if (typeof saveState === 'function') saveState();
    }
    if (typeof render === 'function') render();
    return;
  }
  if (t.id === 'vb-peek' || t.id === 'vb-exit') { vbNavCloseTop(); }
}

// ---------------------------------------------------------------- 단어 미리보기 창
function vbPeekWord(id) {
  return (state.words || []).find((w) => w && w.id === id) || null;
}

function vbPeekOpen(id, opts = {}) {
  const w = vbPeekWord(id);
  if (!w) return;
  if (state.autoPlayActive && typeof stopAutoPlay === 'function') stopAutoPlay();
  const top = vbNav.peek[vbNav.peek.length - 1];
  if (top && top.id === id) return;
  if (!vbNav.peek.length) vbNav.peekReturnFocus = document.activeElement;
  if (vbNav.exitHint) { vbNav.exitHint = false; if (vbNav.exitHintTimer) { clearTimeout(vbNav.exitHintTimer); vbNav.exitHintTimer = null; } }
  vbNav.peek.push({ id, from: opts.from || '', kind: opts.kind || 'family' });
  vbNavArm();
  vbPeekRender(true);
}

function vbPeekBack() {
  vbNav.peek.pop();
  if (!vbNav.peek.length) { vbPeekClose(); return; }
  vbPeekRender(false);
}

function vbPeekClose(silent) {
  vbNav.peek = [];
  if (vbNav.peekCloseTimer) { clearTimeout(vbNav.peekCloseTimer); vbNav.peekCloseTimer = null; }
  const el = document.getElementById('vb-peek');
  if (el) {
    if (silent) el.remove();
    else {
      el.classList.remove('on');
      vbNav.peekCloseTimer = setTimeout(() => {
        vbNav.peekCloseTimer = null;
        if (!vbNav.peek.length && el.parentNode) el.remove();
      }, 200);
    }
  }
  if (!document.getElementById('vb-exit')) document.documentElement.classList.remove('vb-layer-open');
  const back = vbNav.peekReturnFocus;
  vbNav.peekReturnFocus = null;
  if (!silent && back && document.contains(back) && typeof back.focus === 'function') back.focus({ preventScroll: true });
}

/** "이 단어 학습하기": 지금 학습 덱을 유지한 채 바로 다음 칸에 끼워 넣는다 */
function vbPeekStudy(id) {
  vbPeekClose(true);
  if (state.role !== 'tutor' && typeof vbWordOpenOld === 'function') vbWordOpenOld();
  if (typeof stopAutoPlay === 'function') stopAutoPlay();
  if (!Array.isArray(state.studyListIds)) state.studyListIds = [];
  const idx = state.studyListIds.indexOf(id);
  if (idx >= 0) state.studyIndex = idx;
  else {
    const at = Math.min(Math.max(0, (state.studyIndex || 0) + 1), state.studyListIds.length);
    state.studyListIds.splice(at, 0, id);
    state.studyIndex = at;
  }
  if (state.role === 'tutor') state.tutorTab = 'study';
  else state.studentTab = 'study';
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const VB_PEEK_KIND = { conf: '헷갈리기 쉬운 단어', family: '같은 어원 · 관련 단어' };

/** 단어 창과 단어 카드가 함께 쓰는 관련 단어 묶음. 한 단어는 한 칸에만 한 번 나온다. */
function vbWordLinks(w, limit = 4) {
  const pool = state.words || [];
  const usage = vbSplitUsage(w);
  const pairs = typeof vbNetConfuseOf === 'function' ? vbNetConfuseOf(w) : []; // 손으로 정리한 헷갈리는 짝이 먼저
  const taken = pairs.map((x) => vbWordKey(x.word));
  // 다 보여 주지 못한 파생어가 '헷갈리기 쉬운 단어' 칸에 들어가지 않게 넉넉히 찾아 두고 앞의 것만 보여 준다
  const kin = typeof findFamilyWords === 'function' ? findFamilyWords(w, 16, taken) : [];
  const smart = vbFindSmartConfusables(w, pool, limit + kin.length).map((x) => x.wordObj);
  const confs = vbUniqueWords(pairs.concat(smart), [vbWordKey(w.word), ...kin.map((x) => vbWordKey(x.word))]).slice(0, limit);
  return { ...usage, family: kin.slice(0, limit), confs };
}

function vbPeekHtml() {
  const entry = vbNav.peek[vbNav.peek.length - 1];
  const w = vbPeekWord(entry.id);
  if (!w) return '';
  const from = entry.from ? vbPeekWord(entry.from) : null;
  const { exprs, same, notes, family, confs } = vbWordLinks(w);
  const ex = w.exampleEn
    ? (typeof highlightWordInSentence === 'function' ? highlightWordInSentence(w.exampleEn, w.word) : esc(w.exampleEn))
    : '';
  const depth = vbNav.peek.length;
  const chip = (x, kind) => `<button type="button" class="vb-peek-chip" data-peek-word="${esc(x.id)}" data-peek-from="${esc(w.id)}" data-peek-kind="${kind}"><strong>${esc(x.word)}</strong><span>${esc(x.meaning || '')}</span></button>`;
  return `
    <div class="vb-peek-card" role="dialog" aria-modal="true" aria-labelledby="vb-peek-word">
      <div class="vb-peek-grab" aria-hidden="true"></div>
      <div class="vb-peek-head">
        ${depth > 1
          ? `<button type="button" class="vb-peek-icon" data-peek-back aria-label="이전 단어로"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>`
          : ''}
        <p class="vb-peek-kind">${esc(VB_PEEK_KIND[entry.kind] || VB_PEEK_KIND.family)}${depth > 1 ? ` · ${depth}단계` : ''}</p>
        <button type="button" class="vb-peek-icon" data-peek-close aria-label="닫기"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="vb-peek-body">
        <div class="vb-peek-title">
          <div>
            <h2 id="vb-peek-word">${esc(w.word)}</h2>
            <p class="vb-peek-ipa">${esc(w.ipa || '')}${w.pos ? `<span>${esc(w.pos)}</span>` : ''}</p>
          </div>
          <button type="button" class="vb-peek-speak" data-peek-speak="${esc(w.word)}" aria-label="${esc(w.word)} 발음 듣기"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7"/><path d="M19 5a10 10 0 010 14"/></svg></button>
        </div>
        <p class="vb-peek-meaning">${esc(w.meaning || '')}</p>
        ${from && entry.kind === 'conf' ? `
          <div class="vb-peek-compare">
            <div><strong>${esc(from.word)}</strong><span>${esc(from.meaning || '')}</span></div>
            <em>vs</em>
            <div class="on"><strong>${esc(w.word)}</strong><span>${esc(w.meaning || '')}</span></div>
          </div>` : ''}
        ${ex ? `
          <div class="vb-peek-ex">
            <p class="vb-peek-ex-en">${ex}</p>
            ${w.exampleKo ? `<p class="vb-peek-ex-ko">${esc(w.exampleKo)}</p>` : ''}
            ${(w.moreExamples || []).map(([en, ko]) => `<p class="vb-peek-ex-en mt-2">${typeof highlightWordInSentence === 'function' ? highlightWordInSentence(en, w.word) : esc(en)}</p>${ko ? `<p class="vb-peek-ex-ko">${esc(ko)}</p>` : ''}`).join('')}
          </div>` : ''}
        ${exprs.length ? `
          <section><h3>함께 쓰는 표현</h3><div class="vb-peek-tags">${exprs.slice(0, 4).map((p) => `<span>${esc(p)}</span>`).join('')}</div></section>` : ''}
        ${same.length ? `<section><h3>비슷한 말</h3><div class="vb-peek-tags">${same.map((p) => `<span>${esc(p)}</span>`).join('')}</div></section>` : ''}
        ${w.grammar || notes.length ? `<section><h3>출제 포인트</h3><p class="vb-peek-text">${[w.grammar, ...notes].filter(Boolean).map(esc).join('<br>')}</p></section>` : ''}
        ${confs.length ? `<section><h3>헷갈리기 쉬운 단어</h3><div class="vb-peek-chips">${confs.map((x) => chip(x, 'conf')).join('')}</div></section>` : ''}
        ${family.length ? `<section><h3>관련 단어</h3><div class="vb-peek-chips">${family.map((x) => chip(x, 'family')).join('')}</div></section>` : ''}
      </div>
      <div class="vb-peek-foot">
        <button type="button" class="vb-peek-btn" data-peek-close>닫기</button>
        <button type="button" class="vb-peek-btn vb-peek-btn-main" data-peek-study="${esc(w.id)}">이 단어 학습하기</button>
      </div>
    </div>`;
}

function vbPeekRender(isOpen) {
  if (vbNav.peekCloseTimer) { clearTimeout(vbNav.peekCloseTimer); vbNav.peekCloseTimer = null; }
  let el = document.getElementById('vb-peek');
  const fresh = !el;
  if (fresh) {
    el = document.createElement('div');
    el.id = 'vb-peek';
    el.className = 'vb-layer';
    document.body.appendChild(el);
  }
  el.innerHTML = vbPeekHtml();
  document.documentElement.classList.add('vb-layer-open');
  const body = el.querySelector('.vb-peek-body');
  if (body) body.scrollTop = 0;
  if (fresh) requestAnimationFrame(() => el.classList.add('on'));
  else el.classList.add('on');
  const focusEl = el.querySelector(isOpen && vbNav.peek.length > 1 ? '[data-peek-back]' : '[data-peek-close]');
  if (focusEl) focusEl.focus({ preventScroll: true });
  vbPeekBindSwipe(el);
}

function vbPeekBindSwipe(layerEl) {
  const card = layerEl.querySelector('.vb-peek-card');
  const handle = layerEl.querySelector('.vb-peek-head');
  const grab = layerEl.querySelector('.vb-peek-grab');
  if (!card) return;
  let startY = 0;
  let deltaY = 0;
  let dragging = false;
  const onStart = (ev) => {
    if (!ev.touches || ev.touches.length !== 1) return;
    startY = ev.touches[0].clientY;
    deltaY = 0;
    dragging = true;
    card.style.transition = 'none';
  };
  const onMove = (ev) => {
    if (!dragging || !ev.touches || ev.touches.length !== 1) return;
    deltaY = Math.max(0, ev.touches[0].clientY - startY);
    if (deltaY > 4) card.style.transform = `translateY(${Math.min(deltaY, 240)}px)`;
  };
  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    card.style.transition = '';
    if (deltaY >= 64) {
      card.style.transform = '';
      vbPeekBack();
    } else {
      card.style.transform = '';
    }
  };
  [grab, handle].forEach((zone) => {
    if (!zone) return;
    zone.addEventListener('touchstart', onStart, { passive: true });
    zone.addEventListener('touchmove', onMove, { passive: true });
    zone.addEventListener('touchend', onEnd, { passive: true });
  });
}

// ---------------------------------------------------------------- 뒤로가기 안내창
function vbNavOpenExitDialog() {
  if (document.getElementById('vb-exit')) return;
  const prev = vbNavPrevScreen(vbNav.stack, vbNav.cur);
  const inExam = state.role !== 'tutor' && state.studentTab === 'exam' && state.activeExam && !state.activeExam.finished;
  const inGrammarMock = typeof grammarMockTimer !== 'undefined' && Boolean(grammarMockTimer);
  const warnActive = inExam || inGrammarMock;
  const title = prev ? '어디로 돌아갈까요?' : '앱을 종료할까요?';
  const sub = inExam
    ? '시험을 보는 중이에요. 이전 화면으로 나가면 현재 답안이 자동 임시저장돼 나중에 이어 풀 수 있어요.'
    : inGrammarMock
      ? '문법 실전 모의고사를 푸는 중이에요. 화면을 나가면 진행 중인 모의고사가 중단돼요.'
      : (prev ? '이전 화면으로 돌아가거나 앱을 닫을 수 있어요.' : '학습 기록은 이 기기에 저장돼 있어요.');
  const el = document.createElement('div');
  el.id = 'vb-exit';
  el.className = 'vb-layer vb-exit';
  el.innerHTML = `
    <div class="vb-exit-card" role="alertdialog" aria-modal="true" aria-labelledby="vb-exit-title" aria-describedby="vb-exit-sub">
      <h2 id="vb-exit-title">${title}</h2>
      <p id="vb-exit-sub" class="${warnActive ? 'warn' : ''}">${sub}</p>
      <div class="vb-exit-list">
        ${prev ? `
        <button type="button" class="vb-exit-row" data-exit-act="screen">
          <span class="vb-exit-ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg></span>
          <span class="vb-exit-txt"><strong>이전 화면으로</strong><small>${esc(prev.label || '이전 화면')}</small></span>
        </button>` : ''}
        <button type="button" class="vb-exit-row danger" data-exit-act="app">
          <span class="vb-exit-ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v9"/><path d="M6.3 7.5a8 8 0 1011.4 0"/></svg></span>
          <span class="vb-exit-txt"><strong>앱 종료</strong><small>VocaBridge를 닫아요</small></span>
        </button>
      </div>
      <button type="button" class="vb-peek-btn vb-peek-btn-main vb-exit-stay" data-exit-act="stay">계속하기</button>
    </div>`;
  vbNav.dialogReturnFocus = document.activeElement;
  document.body.appendChild(el);
  document.documentElement.classList.add('vb-layer-open');
  requestAnimationFrame(() => el.classList.add('on'));
  const stay = el.querySelector('[data-exit-act="stay"]');
  if (stay) stay.focus({ preventScroll: true });
}

function vbNavCloseExitDialog() {
  const el = document.getElementById('vb-exit');
  if (!el) return;
  el.remove();
  if (!vbNav.peek.length) document.documentElement.classList.remove('vb-layer-open');
  const back = vbNav.dialogReturnFocus;
  vbNav.dialogReturnFocus = null;
  if (back && document.contains(back) && typeof back.focus === 'function') back.focus({ preventScroll: true });
}

function vbNavExitAction(act) {
  if (act === 'stay') { vbNavCloseExitDialog(); return; }
  if (act === 'screen') {
    vbNavCloseExitDialog();
    const prev = vbNavPrevScreen(vbNav.stack, vbNav.cur);
    if (!prev) return;
    vbNav.stack = vbNav.stack.filter((x) => x !== prev);
    vbNav.restoring = true;
    if (state.role !== 'tutor' && state.studentTab === 'exam' && state.activeExam && !state.activeExam.finished && typeof saveExamDraft === 'function') {
      saveExamDraft();
      if (typeof showToast === 'function') showToast('풀던 시험 답안을 임시저장했습니다.', 'info');
    }
    if (typeof stopExamTimer === 'function') stopExamTimer();
    if (typeof stopGrammarMockTimer === 'function') stopGrammarMockTimer();
    if (state.role !== 'tutor' && state.studentTab === 'exam') state.activeExam = null;
    if (prev.role === 'tutor') state.tutorTab = prev.tab;
    else state.studentTab = prev.tab;
    render();
    return;
  }
  if (act === 'app') {
    vbNavCloseExitDialog();
    vbNavExitApp();
  }
}

function vbNavExitApp() {
  vbNav.exiting = true;
  try { window.close(); } catch (err) { /* 스크립트로 연 창이 아니면 무시됨 */ }
  // 지금 위치: [..., base, guard] → 두 칸 뒤로 가면 앱 밖(이전 페이지)으로 나간다. 설치형(PWA)에서는 앱이 닫힌다.
  try { history.go(-2); } catch (err) { /* noop */ }
  setTimeout(() => {
    if (document.visibilityState === 'hidden') return;
    // 나갈 곳이 없는 첫 페이지(브라우저 새 탭 등) → base 칸에 머물고, 한 번 더 누르면 종료되게 둔다
    vbNav.exiting = false;
    vbNav.exitHint = true;
    if (vbNav.exitHintTimer) { clearTimeout(vbNav.exitHintTimer); vbNav.exitHintTimer = null; }
    try { if (vbNav.atGuard) { vbNav.atGuard = false; history.back(); } } catch (err) { /* noop */ }
    if (typeof showToast === 'function') showToast('한 번 더 뒤로 가기를 누르면 종료돼요.', 'info');
    vbNav.exitHintTimer = setTimeout(() => {
      vbNav.exitHintTimer = null;
      vbNav.exitHint = false;
      vbNavArm();
    }, 2500);
  }, 450);
}


// ---------------------------------------------------------------- 자동 사용환경 감지 & 폰 크기별 탭 배치
export function vbDetectViewportProfile(width, height, isCoarse) {
  const w = Number(width) || 1280;
  const h = Number(height) || 800;
  if (w >= 1280) return { env: 'desktop', compact: false, landscapePhone: false };
  if (w >= 1024) return { env: 'laptop', compact: false, landscapePhone: false };
  const landscapePhone = Boolean(h <= 500 && w < 1024 && (isCoarse || w > h));
  if (landscapePhone) return { env: 'phone-land', compact: true, landscapePhone: true };
  if (w >= 640) return { env: 'tablet', compact: false, landscapePhone: false };
  if (w >= 430) return { env: 'phone-lg', compact: false, landscapePhone: false };
  if (w >= 375) return { env: 'phone-sm', compact: false, landscapePhone: false };
  return { env: 'phone-xs', compact: true, landscapePhone: false };
}

/** 메뉴는 여기 한 곳에서만 정한다. 컴퓨터의 왼쪽 메뉴와 휴대폰의 아래쪽 메뉴가 이름·순서까지 같다.
 *  숫자는 학생이 받은 시험에만 붙인다. 화면 크기에 따라 메뉴가 달라지지 않는다. */
export function vbMenuItems(isTutor, pendingCount) {
  if (isTutor) {
    return [
      { id: 'bank', label: '단어장', icon: 'library', members: ['bank'] },
      { id: 'requests', label: '결과', icon: 'clipboard-check', members: ['requests'] },
      { id: 'students', label: '학생', icon: 'users', members: ['students'] },
      { id: 'study', label: '수업', icon: 'layers', members: ['study'] },
      { id: 'grammar', label: '문법', icon: 'book-marked', members: ['grammar'] }
    ];
  }
  return [
    { id: 'inbox', label: '오늘', icon: 'sun', count: pendingCount || 0, members: ['inbox', 'exam'] },
    { id: 'study', label: '단어', icon: 'layers', members: ['study'] },
    { id: 'listen', label: '듣기', icon: 'headphones', members: ['listen'] },
    { id: 'grammar', label: '문법', icon: 'book-marked', members: ['grammar'] },
    { id: 'wrong', label: '복습', icon: 'bookmark-check', members: ['wrong'] }
  ];
}

export function vbMenuTitle(isTutor, tab) {
  if (!isTutor && tab === 'exam') return '시험';
  const item = vbMenuItems(isTutor, 0).find((t) => t.members.includes(tab));
  return item ? item.label : 'VocaBridge';
}

function vbApplyViewportProfile(shouldRerender) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const prof = vbDetectViewportProfile(window.innerWidth, window.innerHeight, isCoarse);
  const rootEl = document.documentElement;
  const prevEnv = rootEl.getAttribute('data-vb-env');
  rootEl.setAttribute('data-vb-env', prof.env);
  vbNav.viewport = prof;
  if (shouldRerender && prevEnv !== prof.env) {
    if (typeof renderHeader === 'function') {
      renderHeader();
      if (typeof lucide !== 'undefined' && lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
    }
  }
  return prof;
}

// ---------------------------------------------------------------- v11.2 단어 학습창 학습효과 고도화 (능동 인출 3모드 · 품사 파생어 대조 · 발음/철자 혼동 · 실전 1문항 체크)
function vbApplyStudyQueuePreset(mode) {
  if (typeof stopAutoPlay === 'function') stopAutoPlay();
  const fsrs = typeof getFsrsMap === 'function' ? getFsrsMap() : {};
  const now = Date.now();
  let ids = [];
  if (mode === 'lowR') {
    const dueOrLearned = (state.words || [])
      .filter((w) => w && fsrs[w.id])
      .map((w) => ({ id: w.id, r: typeof calcRetrievability === 'function' ? (calcRetrievability(fsrs[w.id], now) ?? 50) : 50, dueAt: Number(fsrs[w.id].dueAt) || 0 }))
      .sort((a, b) => a.r - b.r || a.dueAt - b.dueAt);
    ids = dueOrLearned.map((x) => x.id);
    if (!ids.length) {
      if (typeof showToast === 'function') showToast('아직 학습 기록이 있는 단어가 없어 전체 단어로 시작합니다.', 'info');
      ids = (state.words || []).map((w) => w.id);
      mode = 'all';
    }
  } else if (mode === 'weak') {
    const set = new Set([...(state.starredIds || []), ...(state.fuzzyIds || [])]);
    (state.words || []).forEach((w) => {
      if (w && fsrs[w.id] && Number(fsrs[w.id].lapses) >= 2) set.add(w.id);
    });
    ids = (state.words || []).filter((w) => w && set.has(w.id)).map((w) => w.id);
    if (!ids.length) {
      if (typeof showToast === 'function') showToast('아직 오답·별표로 모인 단어가 없습니다.', 'info');
      return;
    }
  } else if (mode === 'unseen') {
    ids = (state.words || []).filter((w) => w && !fsrs[w.id] && !(state.masteredIds || []).includes(w.id)).map((w) => w.id);
    if (!ids.length) {
      if (typeof showToast === 'function') showToast('모든 단어를 한 번 이상 학습했습니다.', 'info');
      return;
    }
  } else {
    ids = (state.words || []).map((w) => w.id);
  }
  state.studyQueueMode = mode;
  state.studyListIds = ids;
  state.studyIndex = 0;
  state.studyRevealedId = null;
  if (typeof saveState === 'function') saveState();
  if (typeof render === 'function') render();
}

function vbRenderStudyCueBar() {
  const cue = state.studyCueMode || 'word';
  const qMode = state.studyQueueMode || 'all';
  const cues = [
    ['word', '영어 보고 뜻'],
    ['cloze', '예문 빈칸'],
    ['meaning', '뜻 보고 영어']
  ];
  const queues = [
    ['all', '전체 순서'],
    ['lowR', '잊기 쉬운 순서'],
    ['weak', '오답과 별표'],
    ['unseen', '새 단어만']
  ];
  return `
    <details class="vb-cue-bar u-fold max-w-5xl mx-auto">
      <summary>학습 방법<span>${esc((cues.find(([k]) => k === cue) || cues[0])[1])}, ${esc((queues.find(([k]) => k === qMode) || queues[0])[1])}</span></summary>
      <div class="u-stack">
        <div><p class="u-label">무엇을 보고 떠올릴까요</p>
          <div class="u-picks" role="group" aria-label="떠올리기 단서 선택">
            ${cues.map(([k, label]) => `<button type="button" data-study-cue="${k}" aria-pressed="${cue === k}" class="u-pick ${cue === k ? 'on' : ''}">${label}</button>`).join('')}
          </div></div>
        <div><p class="u-label">어떤 순서로 볼까요</p>
          <div class="u-picks" role="group" aria-label="학습 단어 정렬">
            ${queues.map(([k, label]) => `<button type="button" data-study-queue="${k}" aria-pressed="${qMode === k}" class="u-pick ${qMode === k ? 'on' : ''}">${label}</button>`).join('')}
          </div></div>
      </div>
    </details>
  `;
}

function vbRenderStudyMaskedHead(w, revealed) {
  const cue = state.studyCueMode || 'word';
  if (revealed || cue === 'word') return null;
  if (cue === 'meaning') {
    return `<p class="vb-masked-word" aria-label="철자 힌트">${esc(vbMaskWordHead(w.word))} <span class="text-xs font-sans font-bold text-slate-400">(${String(w.word || '').replace(/\s+/g, '').length}자)</span></p>`;
  }
  return `<p class="vb-masked-word" aria-label="예문 빈칸 추론 중">______</p>`;
}

function vbRenderStudyAnswerPrompt(w, revealed) {
  const cue = state.studyCueMode || 'word';
  if (revealed) return null;
  if (cue === 'meaning') {
    return `
      <div class="vb-study-answer vb-study-answer-hidden">
        <p class="vb-study-meaning">${esc(w.meaning)}</p>
        <p class="vb-study-prompt mt-1">이 뜻의 영어 단어를 떠올려 보세요</p>
      </div>
    `;
  }
  if (cue === 'cloze') {
    const maskedEn = w.exampleEn ? vbMaskSentenceCloze(w.exampleEn, w.word, w.pos, w.ipa) : '';
    return `
      <div class="vb-study-answer vb-study-answer-hidden">
        <p class="vb-study-prompt">빈칸에 들어갈 단어를 떠올려 보세요</p>
        ${maskedEn ? `<p class="vb-study-example-en">${esc(maskedEn)}</p>` : `<p class="vb-study-meaning">${esc(w.meaning)}</p>`}
        ${w.exampleKo ? `<p class="vb-study-example-ko mt-1">${esc(w.exampleKo)}</p>` : ''}
      </div>
    `;
  }
  return null;
}

function vbRenderStudyEnhancedDetails(w, revealed, grammarUnit, note) {
  if (!revealed) {
    return `
      <div class="vb-study-card vb-study-details vb-study-details-locked">
        <p>뜻을 확인하면 쓰임, 파생어, 헷갈리는 단어가 여기에 열립니다.</p>
        ${note ? `<p class="vb-study-note-preview"><strong>내 메모</strong> ${esc(note)}</p>` : ''}
      </div>
    `;
  }
  const pool = state.words || [];
  const fsrsCard = typeof getFsrsMap === 'function' ? getFsrsMap()[w.id] : null;
  const famGroup = vbGroupWordFamilyByPos(w, pool, 8);
  const ety = vbAnalyzeEtymology(w.word);
  const confHits = vbFindSmartConfusables(w, pool, 4);
  const coach = vbBuildToeicStudyNarrative(w, famGroup, fsrsCard, Date.now());
  // 위쪽 연결망(파생어·전치사·관용표현·비슷한 말)이 열려 있으면 아래 칸에서는 거기 없는 것만 보여 준다
  const unlocked = state.role === 'tutor' || typeof vbWordUnlocked !== 'function' || vbWordUnlocked(w);
  const shown = unlocked && typeof vbNetShown === 'function' ? vbNetShown(w) : null;
  const usage = vbSplitUsage(w);
  const exprs = usage.exprs.filter((p) => !shown || !shown.cores.has(vbPhraseCore(p)));
  const famKeys = new Set(famGroup.all.map((x) => vbWordKey(x.word)));
  const alike = [...(w.synonyms || []), ...usage.same].map((s) => {
    const m = String(s).match(/^(.+?)\s+(?:n|v|adj|adv)\.\s*(.*)$/); // 'dedication n. 헌신' 은 비슷한 말이 아니라 파생어
    return m ? { label: '파생어', word: m[1], text: `${m[1]} ${m[2]}`.trim() } : { label: /^반의어/.test(s) ? '' : '비슷한 말', word: String(s).replace(/\s*\(.*$/, ''), text: s };
  }).filter((x) => !(shown && (shown.words.has(vbWordKey(x.word)) || x.label === '비슷한 말')) && !(x.label === '파생어' && (!unlocked || famKeys.has(vbWordKey(x.word)))));
  const confShown = confHits.filter((x) => !shown || !shown.words.has(vbWordKey(x.wordObj.word)));

  const seedRand = typeof grammarSeedRandom === 'function' ? grammarSeedRandom(`study:${w.id}`) : Math.random;
  const miniCloze = vbBuildClozeItem(w, pool, { confusables: confHits.map((x) => x.wordObj), random: seedRand });
  const pickedMini = (state.studyMiniQuiz && state.studyMiniQuiz[w.id]) || '';

  const posBuckets = [
    ['명사', famGroup.n],
    ['동사', famGroup.v],
    ['형용사', famGroup.adj],
    ['부사', famGroup.adv]
  ].filter(([, arr]) => arr && arr.length > 0);

  return `
    <div class="vb-study-card vb-study-details">
      ${typeof vbWordNetSection === 'function' ? vbWordNetSection(w) : ''}
      <section>
        <h3>문장에서의 자리</h3>
        <div class="vb-pos-coach">
          <b class="hd">${esc(coach.posTitle)}</b>
          <p>${esc(coach.slotTip)}</p>
          ${(shown && shown.note === w.grammar ? [] : [w.grammar]).concat(usage.notes).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('')}
          ${coach.uncountableTip ? `<div class="vb-pos-warn">${esc(coach.uncountableTip)}</div>` : ''}
          ${coach.chunk ? `<div class="vb-chunk-box"><span>함께 외울 표현</span><strong>${esc(coach.chunk)}</strong></div>` : ''}
          ${grammarUnit ? `<button type="button" data-jump-grammar="${grammarUnit.id}" class="vb-study-link mt-1"><span>${grammarUnit.code} ${esc(grammarUnit.title)} 문법 단원 바로가기</span><i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></button>` : ''}
        </div>
        ${coach.memoryNote ? `<p class="vb-mem-note ${coach.isWeakCard ? 'weak' : ''} mt-2">${esc(coach.memoryNote)}</p>` : ''}
      </section>

      ${exprs.length > 0 ? `
      <section>
        <h3>함께 쓰는 표현</h3>
        <div class="flex flex-wrap gap-1.5">
          ${exprs.map((p) => `<span class="vb-study-chip">${esc(p)}</span>`).join('')}
        </div>
      </section>` : ''}

      <section>
        <h3>어원과 파생어</h3>
        ${ety.parts.length > 0 ? `
          <div class="vb-study-morph">
            ${ety.parts.map((pt) => `<div class="${pt.main ? 'main' : ''}"><strong>${esc(pt.text)}</strong><span>${esc(pt.role)} · ${esc(pt.mean)}</span></div>`).join('<em>+</em>')}
          </div>
          ${ety.summary ? `<p class="vb-study-body mt-1.5">${esc(ety.summary)}</p>` : ''}
        ` : ''}
        ${posBuckets.length > 0 && unlocked && !shown ? `
          <div class="vb-fam-table">
            ${posBuckets.map(([posName, list]) => `
              <div class="vb-fam-cell">
                <span class="pos">${posName}</span>
                <div class="items">
                  ${list.map((fw) => `<button type="button" data-peek-word="${fw.id}" data-peek-from="${w.id}" data-peek-kind="family" class="vb-study-chip vb-study-chip-btn">${esc(fw.word)}</button>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}
        ${alike.length > 0 ? `
          <div class="flex flex-wrap gap-1.5 mt-2">
            ${alike.slice(0, 4).map((x) => `<span class="vb-study-chip vb-study-chip-quiet">${esc(`${x.label} ${x.text}`.trim())}</span>`).join('')}
          </div>
        ` : ''}
      </section>

      <section>
        <h3>헷갈리기 쉬운 단어</h3>
        ${confShown.length > 0 ? `
          <div class="vb-study-conf">
            ${confShown.map(({ wordObj: cw, reason }) => `<button type="button" data-peek-word="${cw.id}" data-peek-from="${w.id}" data-peek-kind="conf"><strong>${esc(cw.word)}<i class="vb-conf-tag">${esc(reason)}</i></strong><span>${esc(cw.meaning)}</span></button>`).join('')}
          </div>
        ` : '<p class="vb-study-body vb-study-muted">비슷하게 생긴 단어가 없습니다.</p>'}
      </section>

      ${miniCloze ? `
      <section>
        <h3>빈칸으로 확인</h3>
        <div class="vb-mini-quiz">
          <p class="vb-mini-q">${esc(vbMaskSentenceCloze(w.exampleEn, w.word, w.pos, w.ipa))}</p>
          <div class="vb-mini-opts">
            ${miniCloze.options.map((opt, idx) => {
              let cls = 'vb-mini-opt';
              if (pickedMini) {
                if (opt === miniCloze.answer) cls += ' ok';
                else if (opt === pickedMini) cls += ' bad';
              }
              return `<button type="button" class="${cls}" data-mini-word="${w.id}" data-mini-ans="${esc(miniCloze.answer)}" data-mini-cloze-pick="${esc(opt)}">(${['A', 'B', 'C', 'D'][idx] || idx + 1}) ${esc(opt)}</button>`;
            }).join('')}
            <button type="button" class="vb-mini-opt dk ${pickedMini === VB_DONT_KNOW ? 'bad' : ''}" data-mini-word="${w.id}" data-mini-ans="${esc(miniCloze.answer)}" data-mini-cloze-pick="${VB_DONT_KNOW}">${VB_DONT_KNOW}</button>
          </div>
          ${pickedMini ? `<p class="vb-mini-fb ${pickedMini === miniCloze.answer ? 'ok' : 'bad'}">${pickedMini === miniCloze.answer ? `정답입니다.` : (pickedMini === VB_DONT_KNOW ? `정답은 ${miniCloze.answer}입니다. 복습에 넣었습니다.` : `정답은 ${miniCloze.answer}입니다. 복습에 넣었습니다.`)}</p>` : ''}
        </div>
      </section>` : ''}

      <section>
        <h3>받아쓰기</h3>
        ${typeof renderDictationTrainer === 'function' ? renderDictationTrainer(w) : ''}
      </section>
      <section>
        <div class="vb-note-head"><h3>내 메모</h3><span id="study-note-saved" class="vb-note-saved" aria-live="polite">저장됨</span></div>
        <input id="study-word-note-input" data-note-word-id="${w.id}" type="text" value="${esc(note)}" placeholder="기억에 도움이 되는 말을 적어 두세요" class="vb-study-note" />
      </section>
    </div>
  `;
}
