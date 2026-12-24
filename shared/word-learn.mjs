// VocaBridge Shared Module: 학생 '단어' 탭의 학습 흐름 (10초 훑기 → 세 단계 떠올리기 → 넓히기)
// ---------------------------------------------------------------------------
// 학생 앱에만 들어간다. word-home 뒤에 놓이며 그 함수(vbWord, vbNetOf …)를 쓴다.
//  0 훑기      영어와 뜻을 10초만 보고 넘긴다. 한 단어에 머물지 않는다.
//  1 뜻        영어만 보고 뜻을 떠올린다.
//  2 영어      뜻만 보고 영어를 떠올린다.
//  3 말하기    뜻만 보고 영어를 소리 내어 말한다.
//  넓히기      세 단계를 마친 단어만: 파생어·전치사 → 관용표현.
// 막힌 단어는 5초 다시 보고 다른 단어를 지나 한 번 더 나온다. 또 막히면 이번 학습에서 빼서 '정복할 단어'에 모은다.
// 10개가 모이면 정복 학습이 열린다. 언제나 학생이 원할 때만 한다.
// 설계 근거: Karpicke & Roediger 2008 (다시 읽기보다 꺼내기, 한 쌍 5초 제시),
//            Barcroft 2004 (처음 배울 때 문장 쓰기는 방해, 짧게 여러 번이 유리), Nakata 2017 (회상 반복)
// ---------------------------------------------------------------------------

import { vbNetKey, vbNetOf } from './word-home.mjs';

export const VB_GLANCE_MS = 10000;
export const VB_AGAIN_MS = 5000;
export const VB_HARD_OPEN = 10;
export const VB_LEARN_STEPS = ['훑기', '뜻', '영어', '말하기'];

const vbShuffle = (list, rand) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** 묶음들로 학습 한 회를 만든다. stepOf(bundle) = 이미 마친 단계 수(0~3) */
export function vbLearnStart(bundles, stepOf, rand = Math.random) {
  const run = { items: bundles.map((b) => ({ b, w: b.lead, step: Math.max(0, Math.min(3, stepOf(b))), miss: 0, total: 0, aside: false })), phase: -1, q: [], size: 0, passed: 0, last: -1, meets: 0 };
  vbLearnNext(run, rand);
  return run;
}

/** 남은 단어가 있는 다음 단계로. phase 4 = 끝 */
export function vbLearnNext(run, rand = Math.random) {
  while (run.phase < 4) {
    run.phase += 1;
    if (run.phase === 4) break;
    const q = run.items.map((x, i) => i).filter((i) => !run.items[i].aside && run.items[i].step === run.phase);
    if (!q.length) continue;
    run.q = run.phase ? vbShuffle(q, rand) : q;
    // 방금 본 단어가 다음 단계 첫 문제로 바로 나오지 않게
    if (run.q.length > 1 && run.q[0] === run.last) run.q.push(run.q.shift());
    run.size = q.length;
    run.passed = 0;
    return run;
  }
  run.q = [];
  return run;
}

/** 지금 단어를 떠올렸는지(ok). 처리한 단어를 돌려준다. */
export function vbLearnAnswer(run, ok, rand = Math.random) {
  const i = run.q.shift();
  const it = run.items[i];
  run.last = i;
  run.meets += 1;
  if (ok) { it.step = run.phase + 1; it.miss = 0; run.passed += 1; } else {
    it.miss += 1;
    it.total += 1;
    if (it.miss >= 2) { it.aside = true; run.passed += 1; } else run.q.push(i);
  }
  if (!run.q.length) vbLearnNext(run, rand);
  return it;
}

/** 음성 인식으로 견줄 수 있는 말인지 ('prompt + 명사', 'A / B' 같은 표기는 제외) */
export function vbSayable(text) {
  return /^[a-z][a-z' -]*$/i.test(String(text || '').trim());
}

/** 넓히기 순서: 모든 단어의 파생어·전치사를 먼저, 그다음 관용표현 */
export function vbGrowCards(ix, bundles) {
  const form = [];
  const expr = [];
  bundles.forEach((b) => {
    const n = vbNetOf(ix, b.lead);
    if (n.family.length || n.preps.length) form.push({ b, part: 'form', count: n.family.length + n.preps.length });
    if (n.exprs.length) expr.push({ b, part: 'expr', count: Math.min(16, n.exprs.length) });
  });
  return [...form, ...expr];
}

// ---------------------------------------------------------------- 기록
const vbStepMap = () => {
  if (!state.wordSteps || typeof state.wordSteps !== 'object') state.wordSteps = {};
  return state.wordSteps;
};

/** 단어(가족 묶음)가 몇 단계까지 왔는지. 예전부터 복습하던 단어는 마친 것으로 본다. */
function vbWordStep(ix, word) {
  const k = vbNetKey(word.word);
  const keys = ix.famOf.has(k) ? ix.net.families[ix.famOf.get(k)] : [k];
  const ids = keys.flatMap((t) => (ix.byKey.get(t) || []).map((w) => w.id));
  const steps = ids.map((id) => vbStepMap()[id]).filter((n) => Number.isFinite(n));
  if (steps.length) return Math.max(...steps);
  const map = getFsrsMap();
  return ids.some((id) => map[id]) ? 4 : 0;
}

const vbHardMap = () => {
  if (!state.wordHard || typeof state.wordHard !== 'object') state.wordHard = {};
  return state.wordHard;
};

/** 두 번 막혀 따로 모아 둔 단어. wordHard[id] = { at: 모은 때, won: 정복한 때(0이면 아직) } */
function vbHardWords(ix) {
  const map = vbHardMap();
  return Object.keys(map).filter((id) => !map[id].won && ix.byId.has(id)).sort((a, b) => map[a].at - map[b].at)
    .map((id) => ({ key: ix.groupKey(ix.byId.get(id).word), lead: ix.byId.get(id), items: ix.byKey.get(vbNetKey(ix.byId.get(id).word)) || [ix.byId.get(id)] }));
}
const vbHardWon = () => Object.values(vbHardMap()).filter((x) => x && x.won).length;

function vbLearnSave(it) {
  const id = it.w.id;
  const steps = vbStepMap();
  steps[id] = Math.max(steps[id] || 0, it.step);
  const hard = vbHardMap();
  const card = getFsrsMap()[id];
  if (it.aside) {
    if (!hard[id] || hard[id].won) { hard[id] = { at: Date.now(), won: 0 }; logStudyRating(!card, 1); }
    // 처음 배우던 단어는 복습에 넣지 않고 모아 두기만 한다. 이미 복습하던 단어만 간격을 당긴다.
    if (card) updateFsrsCard(id, 1);
  } else if (it.step === 4) {
    const wasHard = hard[id] && !hard[id].won;
    if (wasHard) hard[id] = { at: hard[id].at, won: Date.now() };
    // 아직 복습할 때가 안 된 단어를 한 번 더 맞힌 것은 간격을 건드리지 않는다
    if (!(card && card.dueAt > Date.now())) {
      if (!wasHard) logStudyRating(!card, 1);
      updateFsrsCard(id, it.total || wasHard ? 2 : 3);
    }
  }
  state.studyUndo = null;
  saveState();
}

// ---------------------------------------------------------------- 진행
const vbSound = {
  on: () => { try { return localStorage.getItem('vb_word_sound') !== 'off'; } catch (err) { return true; } },
  set: (v) => { try { localStorage.setItem('vb_word_sound', v ? 'on' : 'off'); } catch (err) { /* 저장 불가: 이번만 적용 */ } }
};

function vbLearnOpen(bundles, info, redo, conquer) {
  const ix = vbWordIndex();
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  vbUseStopListening();
  // 다시 외울 때는 훑기 없이 바로 떠올려 본다
  const run = vbLearnStart(bundles, (b) => { const n = vbWordStep(ix, b.lead); return conquer ? 0 : redo || n >= 4 ? 1 : n; });
  vbWord.run = { ...info, set: bundles };
  vbWord.learn = Object.assign(run, vbLearnFresh(), { flash: null, conquer: Boolean(conquer) });
  if (vbWord.mode === 'learn') { vbWord.tapped = true; state.studentTab = 'study'; render(); } else vbWordGo('learn');
}

const vbLearnFresh = () => ({ open: false, hint: false, heard: null, said: '', elapsed: 0, paused: false, spoke: false });

function vbLearnMove(ok) {
  const run = vbWord.learn;
  if (!run) return;
  if (run.flash) { run.flash = null; Object.assign(run, vbLearnFresh()); if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia(); vbLearnStopClock(); render(); return; }
  if (run.phase > 3 || !run.q.length) return;
  vbUseStopListening();
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  const phase = run.phase;
  const it = vbLearnAnswer(run, ok);
  if (ok || it.aside) vbLearnSave(it);
  Object.assign(run, vbLearnFresh());
  if (!ok && !it.aside) { run.flash = it; run.meets += 1; }
  if (phase === 0 && run.phase !== 0) vbLearnStopClock();
  render();
}

/** 뜻이나 영어를 연다. 영어가 드러나는 순간에는 소리도 들려준다. */
function vbLearnReveal() {
  const run = vbWord.learn;
  if (!run || run.phase < 1 || run.phase > 3 || run.open || run.flash) return;
  vbUseStopListening();
  run.open = true;
  const w = run.items[run.q[0]].w;
  render();
  if (run.phase > 1 && vbSound.on()) speakText(w.word, 'en-US', null, 'learn');
}

const vbGlanceMs = (run) => (run.flash ? VB_AGAIN_MS : VB_GLANCE_MS);

function vbLearnStopClock() {
  if (vbWord.clock) clearInterval(vbWord.clock);
  vbWord.clock = null;
}

/** render() 끝에서: 훑기 화면이면 시계를 돌리고 처음 한 번 읽어 준다. 다른 창이 덮였거나 화면이 꺼지면 멈춘다. */
function vbLearnAfter() {
  const run = vbWord.learn;
  const live = () => state.role !== 'tutor' && state.studentTab === 'study' && vbWord.mode === 'learn' && vbWord.learn && (vbWord.learn.phase === 0 || vbWord.learn.flash);
  if (!live()) { vbLearnStopClock(); return; }
  if (!run.spoke) { run.spoke = true; if (vbSound.on()) speakText((run.flash || run.items[run.q[0]]).w.word, 'en-US', null, 'learn'); }
  if (vbWord.clock) return;
  let at = Date.now();
  vbWord.clock = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(400, now - at);
    at = now;
    const r = vbWord.learn;
    if (!live()) { vbLearnStopClock(); return; }
    if (r.paused || document.hidden || vbNav.peek.length || document.getElementById('vb-exit') || document.querySelector('div.fixed.flex[id$="-modal"]:not(.hidden)')) return;
    r.elapsed += dt;
    const bar = document.getElementById('vb-wl-bar');
    if (bar) bar.style.width = `${Math.max(0, 100 - (r.elapsed / vbGlanceMs(r)) * 100)}%`;
    if (r.elapsed >= vbGlanceMs(r)) vbLearnMove(true);
  }, 100);
}

function vbLearnListen() {
  const run = vbWord.learn;
  if (!run || run.phase !== 3 || run.flash) return;
  vbListenFor(run, 'learn', run.items[run.q[0]].w.word);
}

/** 혼자 배우는 중인지. 이때는 메뉴와 시험 도착 알림을 치워 단어와 나만 남긴다. */
function vbFocusing() {
  return state.role !== 'tutor' && state.studentTab === 'study' && ['learn', 'grow', 'use'].includes(vbWord.mode) && Boolean(vbWordIndex());
}

// ---------------------------------------------------------------- 화면
const vbLearnHead = (run) => {
  const label = vbWord.run && vbWord.run.name ? vbWord.run.name : '단어장';
  return `<div class="vb-wc-top">${vbBackBtn(label)}<span>${run.phase < 4 ? `${Math.min(run.size, run.passed + (run.flash ? 0 : 1)) || 1} / ${run.size}` : ''}</span></div>
    <ol class="vb-wl-steps" aria-label="학습 단계">${VB_LEARN_STEPS.map((s, i) => `<li class="${i < run.phase ? 'done' : i === run.phase ? 'on' : ''}" ${i === run.phase ? 'aria-current="step"' : ''}><i><i style="width:${i < run.phase ? 100 : i === run.phase && run.size ? Math.round((run.passed / run.size) * 100) : 0}%"></i></i>${s}</li>`).join('')}</ol>`;
};

const vbSpeakBtn = (t) => `<button type="button" class="vb-wl-speak" data-speak-word="${esc(t)}" data-speak-lang="en-US" aria-label="${esc(t)} 발음 듣기"><i data-lucide="volume-2" class="w-5 h-5"></i></button>`;
const vbWordH2 = (t, cls) => `<h2 class="${t.length > 22 ? 'long' : ''} ${cls || ''}" lang="en">${esc(t)}</h2>`;
const vbDock = (a, b) => `<div class="vb-wc-dock"><div class="vb-wl-dock">${a}${b || ''}</div></div>`;
const vbAct = (act, label, main, extra) => `<button type="button" class="${main ? 'vb-wh-main' : 'vb-wh-second'}" data-wh="${act}" ${extra || ''}>${label}</button>`;

function vbRenderLearn(ix) {
  const run = vbWord.learn;
  if (run.phase > 3) return vbRenderLearnDone(ix);
  const glance = run.phase === 0 || Boolean(run.flash);
  const it = run.flash || run.items[run.q[0]];
  const w = it.w;
  const info = vbNetInfo(ix, w);
  const means = vbNetMeanings(ix, it.b);
  const meaning = `<div class="vb-wl-mean">${means.map((m) => `<p>${esc(m)}</p>`).join('')}</div>`;
  const sub = `<p class="vb-wl-sub">${info.pos ? `<span>${info.pos}</span>` : ''}${info.ipa ? `<span>${esc(info.ipa)}</span>` : ''}${vbSpeakBtn(w.word)}</p>`;
  const judge = vbDock(vbAct('lno', '아직이에요'), vbAct('lyes', '떠올랐어요', true));
  const again = it.miss ? '<p class="vb-wh-about">아까 막혔던 단어예요. 이번에도 안 떠오르면 붙잡지 않고 따로 모아 둘게요.</p>' : '';
  let ask = '';
  let body = '';
  let dock = '';
  if (glance) {
    ask = run.flash ? '5초만 다시 보고 넘어가요. 잠시 뒤에 한 번 더 나와요.' : run.conquer ? '이번에는 문장과 함께 눈에 담아요.' : '눈에 담고 넘어가요. 외우려고 멈추지 않아도 돼요.';
    body = `${vbWordH2(w.word)}${sub}${meaning}${run.conquer && info.exampleEn ? `<div class="vb-wc-ex"><p>${highlightWordInSentence(info.exampleEn, w.word)}</p>${info.exampleKo ? `<small>${esc(info.exampleKo)}</small>` : ''}</div>` : ''}`;
    dock = `<div class="vb-wc-dock"><div class="vb-wl-clock" aria-hidden="true"><i id="vb-wl-bar" style="width:${Math.max(0, 100 - (run.elapsed / vbGlanceMs(run)) * 100)}%"></i></div><div class="vb-wl-dock">${vbAct('lpause', run.paused ? '이어 보기' : '잠깐 멈춤')}${vbAct('lyes', '다음', true)}</div></div>`;
  } else if (run.phase === 1) {
    ask = '무슨 뜻이었나요?';
    body = `${vbWordH2(w.word)}${sub}${run.open ? meaning : ''}${again}`;
    dock = run.open ? judge : vbDock(vbAct('lopen', '뜻 보기', true));
  } else if (run.phase === 2) {
    ask = '영어로 무엇이었나요?';
    body = `${meaning}${run.open ? `${vbWordH2(w.word, 'answer')}${sub}` : run.hint ? `<p class="vb-wl-hint" lang="en">${esc(w.word.split(' ').map((x) => x[0]).join(' … '))} …</p>` : '<button type="button" class="vb-use-listen" data-wh="lhint">첫 글자만 보기</button>'}${again}`;
    dock = run.open ? judge : vbDock(vbAct('lopen', '영어 보기', true));
  } else {
    const canHear = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition) && vbSayable(w.word);
    const hit = Boolean(run.heard) && run.heard.every((x) => x.hit);
    ask = run.open ? '듣고 한 번 따라 말해 보세요' : '뜻만 보고 소리 내어 말해 보세요';
    body = `${meaning}${run.open || hit ? `${vbWordH2(w.word, 'answer')}${sub}` : ''}
      ${hit ? '<p class="vb-use-fb ok">영어가 입에서 나왔어요.</p>' : run.heard ? `<p class="vb-use-fb">'${esc(run.said)}'라고 들렸어요. 다시 말하거나, 맞게 말했다면 넘어가세요.</p>` : ''}
      ${!run.open && !hit && canHear ? '<button type="button" class="vb-use-listen" data-wh="lopen">안 떠올라요, 영어 보기</button>' : ''}${again}`;
    const mic = vbAct('lmic', run.listening ? '듣고 있어요' : run.heard ? '다시 말하기' : '말하기', true, run.listening ? 'disabled' : '');
    // 영어를 보고 따라 한 것은 스스로 떠올린 것이 아니므로 한 번 더 나온다
    if (hit) dock = vbDock(vbAct('lyes', '다음', true));
    else if (run.open) dock = canHear ? vbDock(vbAct('lno', '따라 말했어요', true)) : vbDock(vbAct('lno', '아직이에요'), vbAct('lyes', '맞게 말했어요', true));
    else if (!canHear) dock = vbDock(vbAct('lopen', '말한 뒤 영어 확인', true));
    else dock = run.heard ? vbDock(vbAct('lyes', '맞게 말했어요'), mic) : vbDock(mic);
  }
  return `
    <div class="vb-wh vb-wc vb-wl">
      ${vbLearnHead(run)}
      <div class="vb-wl-ask"><p>${ask}</p>${glance ? `<button type="button" data-wh="lsound" aria-pressed="${vbSound.on()}"><i data-lucide="${vbSound.on() ? 'volume-2' : 'volume-x'}" class="w-5 h-5"></i>${vbSound.on() ? '소리 켬' : '소리 끔'}</button>` : ''}</div>
      <div class="vb-wl-body" aria-live="polite">${body}</div>
      ${dock}
    </div>`;
}

const vbOpenBundles = (ix, set) => set.filter((b) => vbWordStep(ix, b.lead) >= 4);

function vbRenderLearnDone(ix) {
  const run = vbWord.learn;
  const got = run.items.filter((x) => x.step === 4);
  const aside = run.items.filter((x) => x.aside);
  const cards = vbGrowCards(ix, got.map((x) => x.b));
  const more = cards.reduce((n, c) => n + c.count, 0);
  const hard = vbHardWords(ix).length;
  const next = vbWordNext(ix, vbWordLearned(ix), vbWord.run);
  return `
    <div class="vb-wh vb-wc vb-wl">
      ${vbLearnHead(run)}
      <div class="vb-wh-hero">
        <h2>${got.length ? run.conquer ? `어렵던 단어 ${got.length}개를 정복했어요` : `단어 ${got.length}개가 입에서 나왔어요` : '오늘은 눈에 익힌 것으로 충분해요'}</h2>
        <p class="vb-wh-sub">이번에 단어를 ${vbNum(run.meets)}번 만났어요.</p>
        ${cards.length ? `<p class="vb-wh-sub">이 단어들로 말 ${vbNum(more)}개를 더 알 수 있어요. 파생어와 전치사부터 보고, 관용표현으로 넓혀요.</p>
        ${vbAct('grow', '파생어·전치사로 넓히기', true)}` : ''}
      </div>
      ${aside.length ? `<div class="vb-wh-head"><h3>정복할 단어로 모았어요</h3><span>${vbNum(hard)}개</span></div><p class="vb-wh-about">${hard >= VB_HARD_OPEN ? '10개가 모여 정복 학습이 열렸어요. 하고 싶을 때 단어장에서 시작하세요.' : `지금은 잊어도 괜찮아요. ${VB_HARD_OPEN - hard}개가 더 모이면 한꺼번에 도전할 수 있어요.`}</p><ul class="vb-wh-again">${aside.map((x) => `<li><button type="button" data-speak-word="${esc(x.w.word)}" data-speak-lang="en-US"><b>${esc(x.w.word)}</b><span>${esc(vbNetMeanings(ix, x.b).join(' / '))}</span></button></li>`).join('')}</ul>` : ''}
      <div class="vb-wh-acts">${next ? vbAct('nextrun', `다음 ${next.set.length}개 외우기`) : ''}${vbAct('home', '여기까지')}</div>
    </div>`;
}

function vbGrowOpen(set, info) {
  const ix = vbWordIndex();
  const open = vbOpenBundles(ix, set);
  const cards = vbGrowCards(ix, open);
  if (!cards.length) { showToast('이 단어들은 더 넓힐 표현이 아직 없어요.', 'info'); return; }
  vbWord.run = { ...info, set };
  vbWord.grow = { cards, i: 0, open: false };
  vbWordGo('grow');
}

function vbRenderGrow(ix) {
  const g = vbWord.grow;
  const name = (vbWord.run && vbWord.run.name) || '단어장';
  if (g.i >= g.cards.length) {
    const next = vbWordNext(ix, vbWordLearned(ix), vbWord.run);
    return `<div class="vb-wh vb-wc"><div class="vb-wc-top">${vbBackBtn(name)}</div>
      <div class="vb-wh-hero"><h2>말 ${vbNum(g.cards.reduce((n, c) => n + c.count, 0))}개로 넓혔어요</h2><p class="vb-wh-sub">빈칸을 짐작하고, 소리 내어 말하고, 내 문장을 써 봐요. 점수는 없어요.</p>${vbAct('userun', '배운 말 써먹기', true)}</div>
      <div class="vb-wh-acts">${next ? vbAct('nextrun', `다음 ${next.set.length}개 외우기`) : ''}${vbAct('home', '여기까지')}</div></div>`;
  }
  const c = g.cards[g.i];
  const w = c.b.lead;
  const part = g.cards.filter((x) => x.part === c.part);
  const info = vbNetInfo(ix, w);
  const mine = (state.wordNotes || {})[`s:${w.id}`] || '';
  const parts = [['form', '파생어·전치사'], ['expr', '관용표현']].filter(([k]) => g.cards.some((x) => x.part === k));
  return `
    <div class="vb-wh vb-wc vb-wl">
      <div class="vb-wc-top">${vbBackBtn(name)}<span>${part.indexOf(c) + 1} / ${part.length}</span></div>
      <ol class="vb-wl-steps">${parts.map(([k, label]) => { const all = g.cards.filter((x) => x.part === k); const done = all.filter((x) => g.cards.indexOf(x) < g.i).length; return `<li class="${k === c.part ? 'on' : done ? 'done' : ''}"><i><i style="width:${Math.round((done / all.length) * 100)}%"></i></i>${label}</li>`; }).join('')}</ol>
      <div class="vb-wc-word">${vbWordH2(w.word)}<p>${vbSpeakBtn(w.word)}<button type="button" class="say" data-wh="speak"><i data-lucide="mic" class="w-5 h-5"></i>말해 보기</button></p></div>
      <div class="vb-wc-mean">${vbNetMeanings(ix, c.b).map((m) => `<p>${esc(m)}</p>`).join('')}
        ${c.part === 'form' && info.exampleEn ? `<div class="vb-wc-ex"><p>${highlightWordInSentence(info.exampleEn, w.word)}</p>${info.exampleKo ? `<small>${esc(info.exampleKo)}</small>` : ''}</div>` : ''}</div>
      ${mine && c.part === 'form' ? `<div class="vb-wc-mine"><small>내가 쓴 문장</small><p>${esc(mine)}</p></div>` : ''}
      ${g.open ? '' : '<p class="vb-wh-about">아는 단어에서 이어진 말이에요. 뜻을 짐작해 보세요.</p>'}
      <div class="${g.open ? '' : 'vb-wl-veil'}">${vbRenderWordNet(ix, w, c.part)}</div>
      ${vbDock(g.i ? vbAct('gprev', '이전') : '', vbAct(g.open ? 'gnext' : 'gopen', g.open ? '다음' : '뜻 보기', true))}
    </div>`;
}

/** 눌린 버튼이 학습 흐름의 것이면 처리하고 true */
function vbLearnClick(act) {
  const run = vbWord.learn;
  const g = vbWord.grow;
  if (act === 'lyes') vbLearnMove(true);
  else if (act === 'lno') vbLearnMove(false);
  else if (act === 'lopen') vbLearnReveal();
  else if (act === 'lhint') { run.hint = true; render(); }
  else if (act === 'lpause') { run.paused = !run.paused; render(); }
  else if (act === 'lsound') { vbSound.set(!vbSound.on()); if (!vbSound.on() && typeof stopAllActiveMedia === 'function') stopAllActiveMedia(); render(); }
  else if (act === 'lmic') vbLearnListen();
  else if (act === 'grow') vbGrowOpen(vbWord.run.set, vbWord.run);
  else if (act === 'gopen') { g.open = true; render(); }
  else if (act === 'gnext' || act === 'gprev') { g.i += act === 'gnext' ? 1 : -1; g.open = act === 'gprev'; render(); }
  else return false;
  return true;
}

/** 키보드: 스페이스·엔터 = 가운데 큰 버튼, 1 = 아직이에요 */
function vbLearnKey(e) {
  if (state.role === 'tutor' || state.studentTab !== 'study' || !['learn', 'grow'].includes(vbWord.mode) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (vbNav.peek.length || document.getElementById('vb-exit')) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'SUMMARY', 'A'].includes(tag)) return;
  const sel = e.key === ' ' || e.key === 'Enter' ? '.vb-wc-dock .vb-wh-main' : e.key === '1' ? '.vb-wc-dock [data-wh="lno"]' : '';
  const btn = sel && document.querySelector(sel);
  if (btn) { e.preventDefault(); btn.click(); }
}
