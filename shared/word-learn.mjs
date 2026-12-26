// VocaBridge Shared Module: 학생 '단어' 탭의 학습 흐름 (익히기 → 뜻 → 영어 → 말하기 → 표현 확장)
// ---------------------------------------------------------------------------
// 학생 앱에만 들어간다. word-home 뒤에 놓이며 그 함수(vbWord, vbNetOf …)를 쓴다.
//  0 익히기    영어와 뜻을 10초만 보고 넘긴다. 한 단어에 머물지 않는다.
//  1 뜻        영어만 보고 뜻을 떠올린다.
//  2 영어      뜻만 보고 영어를 떠올린다.
//  3 말하기    뜻만 보고 영어를 소리 내어 말한다.
//  표현 확장   네 단계를 마친 단어만: 파생어·전치사 → 관용표현.
// 막힌 단어는 5초 다시 보고 다른 단어를 지나 한 번 더 나온다. 또 막히면 이번 학습에서 빼서 '집중 복습'에 모은다.
// 10개가 모이면 집중 복습이 열린다. 언제나 학생이 원할 때만 한다.
// 설계 근거: Karpicke & Roediger 2008 (다시 읽기보다 꺼내기, 한 쌍 5초 제시),
//            Barcroft 2004 (처음 배울 때 문장 쓰기는 방해, 짧게 여러 번이 유리), Nakata 2017 (회상 반복)
// ---------------------------------------------------------------------------

import { vbNetKey, vbNetOf } from './word-home.mjs';

export const VB_GLANCE_MS = 10000;
export const VB_AGAIN_MS = 5000;
export const VB_HARD_OPEN = 10;
export const VB_LEARN_STEPS = ['익히기', '뜻', '영어', '말하기'];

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

/** 되돌리기에 쓰는 진행 상태 사본 */
export function vbLearnSnap(run) {
  return { items: run.items.map(({ step, miss, total, aside }) => ({ step, miss, total, aside })), phase: run.phase, q: run.q.slice(), size: run.size, passed: run.passed, last: run.last, meets: run.meets };
}
export function vbLearnRestore(run, snap) {
  snap.items.forEach((x, i) => Object.assign(run.items[i], x));
  const { items, q, ...rest } = snap;
  return Object.assign(run, rest, { q: q.slice() });
}

/** 이전 단계를 처음부터 다시. 따로 모아 둔 단어는 그대로 둔다. */
export function vbLearnStepBack(run, rand = Math.random) {
  const to = Math.max(0, run.phase - 1);
  run.items.forEach((x) => { if (!x.aside) { x.step = to; x.miss = 0; } });
  run.phase = to - 1;
  return vbLearnNext(run, rand);
}

/** 이번 단어 모두를 1단계부터 새로 */
export function vbLearnRestart(run, rand = Math.random) {
  run.items.forEach((x) => Object.assign(x, { step: 0, miss: 0, total: 0, aside: false }));
  Object.assign(run, { phase: -1, last: -1, meets: 0 });
  return vbLearnNext(run, rand);
}

/** 음성 인식으로 견줄 수 있는 말인지 ('prompt + 명사', 'A / B' 같은 표기는 제외) */
export function vbSayable(text) {
  return /^[a-z][a-z' -]*$/i.test(String(text || '').trim());
}

/** 표현 확장 순서: 모든 단어의 파생어·전치사를 먼저, 그다음 관용표현 */
export function vbGrowCards(ix, bundles) {
  const form = [];
  const expr = [];
  bundles.forEach((b) => {
    const n = vbNetOf(ix, b.lead);
    if (n.family.length + n.preps.length + n.confuse.length) form.push({ b, part: 'form', count: n.family.length + n.preps.length + n.confuse.length });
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

/** 두 번 막혀 따로 모아 둔 단어. wordHard[id] = { at: 모은 때, won: 익힌 때(0이면 아직) } */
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

function vbLearnOpen(bundles, info, redo, conquer, top) {
  const ix = vbWordIndex();
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  vbUseStopListening();
  // 다시 학습할 때는 익히기 없이 바로 떠올려 본다
  vbVoiceReady(bundles.map((b) => b.lead.word));
  const run = vbLearnStart(bundles, (b) => { const n = vbWordStep(ix, b.lead); return conquer || top ? 0 : redo || n >= 4 ? 1 : n; });
  vbWord.run = { ...info, set: bundles };
  vbWord.learn = Object.assign(run, vbLearnFresh(), { flash: null, past: [], conquer: Boolean(conquer) });
  if (vbWord.mode === 'learn') { vbWord.tapped = true; state.studentTab = 'study'; render(); } else vbWordGo('learn');
}

const vbLearnFresh = () => ({ open: false, hint: false, heard: null, pron: null, said: '', elapsed: 0, paused: false, spoke: false });

function vbLearnMove(ok) {
  const run = vbWord.learn;
  if (!run) return;
  if (run.flash) { run.flash = null; Object.assign(run, vbLearnFresh()); if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia(); vbLearnStopClock(); render(); return; }
  if (run.phase > 3 || !run.q.length) return;
  vbUseStopListening();
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  const phase = run.phase;
  run.past.push({ snap: vbLearnSnap(run), saved: vbLearnSaved(run.items[run.q[0]].w.id) });
  const it = vbLearnAnswer(run, ok);
  if (ok || it.aside) vbLearnSave(it);
  Object.assign(run, vbLearnFresh());
  if (!ok && !it.aside) { run.flash = it; run.meets += 1; }
  if (phase === 0 && run.phase !== 0) vbLearnStopClock();
  render();
}

/** 되돌릴 수 있게 저장 기록(단계·집중 복습·복습 간격·하루 기록)을 떠 둔다 */
function vbLearnSaved(id) {
  const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  return { id, step: vbStepMap()[id], hard: copy(vbHardMap()[id]), card: copy(getFsrsMap()[id]), log: copy(state.dailyLog) };
}

/** 이전 단어 · 이전 단계 · 처음부터. 단계 이동도 '이전 단어'로 되돌릴 수 있다. */
function vbLearnJump(kind) {
  const run = vbWord.learn;
  if (!run) return;
  vbUseStopListening();
  vbLearnStopClock();
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  if (kind === 'undo') {
    const past = run.past.pop();
    if (!past) return;
    vbLearnRestore(run, past.snap);
    if (past.saved) {
      const { id, step, hard, card, log } = past.saved;
      [[vbStepMap(), step], [vbHardMap(), hard], [getFsrsMap(), card]].forEach(([map, was]) => { if (was === undefined) delete map[id]; else map[id] = was; });
      state.dailyLog = log;
      saveState();
    }
  } else {
    run.past.push({ snap: vbLearnSnap(run) });
    if (kind === 'step') vbLearnStepBack(run); else vbLearnRestart(run);
  }
  Object.assign(run, vbLearnFresh(), { flash: null });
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

/** render() 끝에서: 익히기 화면이면 시계를 돌리고 처음 한 번 읽어 준다. 다른 창이 덮였거나 화면이 꺼지면 멈춘다. */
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
  return state.role !== 'tutor' && state.studentTab === 'study' && ['learn', 'grow', 'use'].includes(vbWord.mode) && Boolean(vbWordIndex()) || vbLcFocusing();
}

// ---------------------------------------------------------------- 화면
const vbLearnHead = (run) => {
  const label = vbWord.run && vbWord.run.name ? vbWord.run.name : '단어장';
  return `<div class="vb-wc-top">${vbBackBtn(label)}<span>${run.phase < 4 ? `${Math.min(run.size, run.passed + (run.flash ? 0 : 1)) || 1} / ${run.size}` : ''}</span></div>
    <ol class="vb-wl-steps" aria-label="학습 단계">${VB_LEARN_STEPS.map((s, i) => `<li class="${i < run.phase ? 'done' : i === run.phase ? 'on' : ''}" ${i === run.phase ? 'aria-current="step"' : ''}><i><i style="width:${i < run.phase ? 100 : i === run.phase && run.size ? Math.round((run.passed / run.size) * 100) : 0}%"></i></i>${s}</li>`).join('')}</ol>
    ${vbTools([['lundo', '이전 단어', 'undo-2', !run.past.length], ['lback', '이전 단계', 'skip-back', !run.phase], ['ltop', '처음부터', 'rotate-ccw', !run.phase && !run.past.length]])}`;
};

const vbSpeakBtn = (t) => `<button type="button" class="vb-wl-speak" data-speak-word="${esc(t)}" data-speak-lang="en-US" aria-label="${esc(t)} 발음 듣기"><i data-lucide="volume-2" class="w-5 h-5"></i></button>`;
/** 뜻은 어디서나 같은 꼴: 뜻갈래가 둘 이상이면 번호를 매긴다 */
const vbMeanList = (means) => `<ol class="vb-wl-mean${means.length > 1 ? ' many' : ''}">${means.map((m) => `<li>${esc(m)}</li>`).join('')}</ol>`;
const vbWordH2 = (t, cls) => `<h2 class="${t.length > 22 ? 'long' : ''} ${cls || ''}" lang="en">${esc(t)}</h2>`;
const vbDock = (a, b) => `<div class="vb-wc-dock"><div class="vb-wl-dock">${a}${b || ''}</div></div>`;
const vbAct = (act, label, main, extra) => `<button type="button" class="${main ? 'vb-wh-main' : 'vb-wh-second'}" data-wh="${act}" ${extra || ''}>${label}</button>`;

function vbRenderLearn(ix) {
  const run = vbWord.learn;
  if (run.phase > 3) return vbRenderLearnDone(ix);
  if (run.phase > 1) vbPronWarm();
  const glance = run.phase === 0 || Boolean(run.flash);
  const it = run.flash || run.items[run.q[0]];
  const w = it.w;
  const info = vbNetInfo(ix, w);
  const means = vbNetMeanings(ix, it.b);
  const meaning = vbMeanList(means);
  const sub = `<p class="vb-wl-sub">${info.pos ? `<span>${info.pos}</span>` : ''}${info.ipa ? `<span>${esc(info.ipa)}</span>` : ''}${vbSpeakBtn(w.word)}</p>`;
  const judge = vbDock(vbAct('lno', '기억나지 않음'), vbAct('lyes', '기억함', true));
  const again = it.miss ? '<p class="vb-wh-about">앞에서 기억나지 않은 단어입니다. 이번에도 기억나지 않으면 집중 복습으로 옮깁니다.</p>' : '';
  let ask = '';
  let body = '';
  let dock = '';
  if (glance) {
    ask = run.flash ? '5초 동안 다시 확인하세요.' : run.conquer ? '예문과 함께 확인하세요.' : '단어와 뜻을 확인하세요.';
    body = `${vbWordH2(w.word)}${sub}${meaning}${run.conquer && info.exampleEn ? `<div class="vb-wc-ex"><p>${highlightWordInSentence(info.exampleEn, w.word)}</p>${info.exampleKo ? `<small>${esc(info.exampleKo)}</small>` : ''}</div>` : ''}`;
    dock = `<div class="vb-wc-dock"><div class="vb-wl-clock" aria-hidden="true"><i id="vb-wl-bar" style="width:${Math.max(0, 100 - (run.elapsed / vbGlanceMs(run)) * 100)}%"></i></div><div class="vb-wl-dock">${vbAct('lpause', run.paused ? '계속' : '일시 정지')}${vbAct('lyes', '다음', true)}</div></div>`;
  } else if (run.phase === 1) {
    ask = '뜻을 떠올려 보세요.';
    body = `${vbWordH2(w.word)}${sub}${run.open ? meaning : ''}${again}`;
    dock = run.open ? judge : vbDock(vbAct('lopen', '뜻 확인', true));
  } else if (run.phase === 2) {
    ask = '영어를 떠올려 보세요.';
    body = `${meaning}${run.open ? `${vbWordH2(w.word, 'answer')}${sub}` : run.hint ? `<p class="vb-wl-hint" lang="en">${esc(w.word.split(' ').map((x) => x[0]).join(' … '))} …</p>` : '<button type="button" class="vb-use-listen" data-wh="lhint">첫 글자 보기</button>'}${again}`;
    dock = run.open ? judge : vbDock(vbAct('lopen', '영어 확인', true));
  } else {
    const canHear = vbCanHear() && vbSayable(w.word);
    const hit = Boolean(run.heard) && run.heard.every((x) => x.hit);
    ask = run.open ? '듣고 따라 말하세요.' : '뜻을 보고 영어로 말하세요.';
    body = `${meaning}${run.open || hit ? `${vbWordH2(w.word, 'answer')}${sub}` : ''}
      ${run.pron ? vbPronBrief(run.pron) : hit ? '<p class="vb-use-fb ok">정확하게 말했습니다.</p>' : run.heard ? `<p class="vb-use-fb">인식된 말: ${esc(run.said)}</p>` : ''}
      ${!run.open && !hit && canHear ? '<button type="button" class="vb-use-listen" data-wh="lopen">영어 확인</button>' : ''}${run.open || hit ? '' : vbPronOffer()}${again}`;
    const mic = vbAct('lmic', run.listening ? vbMicLabel(run.listening) : run.heard ? '다시 말하기' : '말하기', true, run.listening && run.listening !== 'listen' ? 'disabled' : '');
    // 영어를 보고 따라 한 것은 스스로 떠올린 것이 아니므로 한 번 더 나온다
    if (hit) dock = vbDock(vbAct('lyes', '다음', true));
    else if (run.open) dock = canHear ? vbDock(vbAct('lno', '다음', true)) : vbDock(vbAct('lno', '말하지 못함'), vbAct('lyes', '말함', true));
    else if (!canHear) dock = vbDock(vbAct('lopen', '영어 확인', true));
    else dock = run.heard ? vbDock(vbAct('lyes', '맞게 말함'), mic) : vbDock(mic);
  }
  return `
    <div class="vb-wh vb-wc vb-wl">
      ${vbLearnHead(run)}
      <div class="vb-wl-ask"><p>${ask}</p>${glance ? `<button type="button" data-wh="lsound" aria-pressed="${vbSound.on()}"><i data-lucide="${vbSound.on() ? 'volume-2' : 'volume-x'}" class="w-5 h-5"></i>${vbSound.on() ? '소리 켜짐' : '소리 꺼짐'}</button>` : ''}</div>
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
        <h2>${got.length ? `${run.conquer ? '집중 복습' : ''} ${got.length}단어 학습 완료`.trim() : '학습을 마쳤습니다'}</h2>
        ${cards.length ? `<p>파생어와 전치사, 관용표현 ${vbNum(more)}개로 이어집니다.</p>` : ''}
        <div class="vb-wh-acts">${cards.length ? vbAct('grow', '표현 확장', true) : ''}${next ? vbAct('nextrun', '다음 학습', !cards.length) : ''}</div>
      </div>
      ${aside.length ? `<div class="vb-wh-head"><h3>집중 복습으로 옮긴 단어</h3><span>${aside.length}단어</span></div><ul class="vb-wh-again">${aside.map((x) => `<li><button type="button" data-speak-word="${esc(x.w.word)}" data-speak-lang="en-US"><b>${esc(x.w.word)}</b><span>${esc(vbNetMeanings(ix, x.b).join(' / '))}</span></button></li>`).join('')}</ul><p class="vb-wh-about">${hard >= VB_HARD_OPEN ? '집중 복습을 시작할 수 있습니다. 단어장 첫 화면에서 원할 때 여세요.' : `현재 ${vbNum(hard)}단어입니다. ${VB_HARD_OPEN}단어부터 집중 복습을 시작할 수 있습니다.`}</p>` : ''}
      <button type="button" class="vb-wh-text" data-wh="home">단어장으로</button>
    </div>`;
}

function vbGrowOpen(set, info) {
  const ix = vbWordIndex();
  const open = vbOpenBundles(ix, set);
  const cards = vbGrowCards(ix, open);
  if (!cards.length) { showToast('이 단어에는 연결된 표현이 없습니다.', 'info'); return; }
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
      ${vbTools([['gprev', '이전 단어', 'undo-2'], ['gtop', '처음부터', 'rotate-ccw']])}
      <div class="vb-wh-hero"><h2>표현 ${vbNum(g.cards.reduce((n, c) => n + c.count, 0))}개 확인 완료</h2><p>빈칸 추론, 말하기, 문장 쓰기로 연습할 수 있습니다. 점수는 매기지 않습니다.</p>
        <div class="vb-wh-acts">${vbAct('userun', '실전 연습', true)}${next ? vbAct('nextrun', '다음 학습') : ''}</div></div>
      <button type="button" class="vb-wh-text" data-wh="home">단어장으로</button></div>`;
  }
  const c = g.cards[g.i];
  const w = c.b.lead;
  const part = g.cards.filter((x) => x.part === c.part);
  const info = vbNetInfo(ix, w);
  const mine = (state.wordNotes || {})[`s:${w.id}`] || '';
  const parts = [['form', '파생어와 전치사'], ['expr', '관용표현']].filter(([k]) => g.cards.some((x) => x.part === k));
  return `
    <div class="vb-wh vb-wc vb-wl">
      <div class="vb-wc-top">${vbBackBtn(name)}<span>${part.indexOf(c) + 1} / ${part.length}</span></div>
      <ol class="vb-wl-steps">${parts.map(([k, label]) => { const all = g.cards.filter((x) => x.part === k); const done = all.filter((x) => g.cards.indexOf(x) < g.i).length; return `<li class="${k === c.part ? 'on' : done ? 'done' : ''}"><i><i style="width:${Math.round((done / all.length) * 100)}%"></i></i>${label}</li>`; }).join('')}</ol>
      ${vbTools([['gprev', '이전 단어', 'undo-2', !g.i], ['gback', '이전 단계', 'skip-back', c.part === 'form' || parts.length < 2], ['gtop', '처음부터', 'rotate-ccw', !g.i]])}
      <div class="vb-wl-body small">${vbWordH2(w.word)}<p class="vb-wl-sub">${info.pos ? `<span>${info.pos}</span>` : ''}${info.ipa ? `<span>${esc(info.ipa)}</span>` : ''}${vbSpeakBtn(w.word)}<button type="button" class="vb-use-listen" data-wh="speak"><i data-lucide="mic" class="w-5 h-5"></i>발음 연습</button></p>
        ${vbMeanList(vbNetMeanings(ix, c.b))}
        ${c.part === 'form' && info.exampleEn ? `<div class="vb-wc-ex"><p>${highlightWordInSentence(info.exampleEn, w.word)}</p>${info.exampleKo ? `<small>${esc(info.exampleKo)}</small>` : ''}</div>` : ''}</div>
      ${mine && c.part === 'form' ? `<div class="vb-wc-mine"><small>작성한 문장</small><p>${esc(mine)}</p></div>` : ''}
      ${g.open ? '' : '<p class="vb-wh-about">뜻을 먼저 떠올린 뒤 확인하세요.</p>'}
      <div class="${g.open ? '' : 'vb-wl-veil'}">${vbRenderWordNet(ix, w, c.part)}</div>
      ${vbDock(vbAct(g.open ? 'gnext' : 'gopen', g.open ? '다음' : '뜻 확인', true))}
    </div>`;
}

/** 눌린 버튼이 학습 흐름의 것이면 처리하고 true */
function vbLearnClick(act) {
  const run = vbWord.learn;
  const g = vbWord.grow;
  if (act === 'lyes') vbLearnMove(true);
  else if (act === 'lno') vbLearnMove(false);
  else if (act === 'lopen') vbLearnReveal();
  else if (act === 'lundo') vbLearnJump('undo');
  else if (act === 'lback') vbLearnJump('step');
  else if (act === 'ltop') vbLearnJump('top');
  else if (act === 'lhint') { run.hint = true; render(); }
  else if (act === 'lpause') { run.paused = !run.paused; render(); }
  else if (act === 'lsound') { vbSound.set(!vbSound.on()); if (!vbSound.on() && typeof stopAllActiveMedia === 'function') stopAllActiveMedia(); render(); }
  else if (act === 'lmic') vbLearnListen();
  else if (act === 'grow') vbGrowOpen(vbWord.run.set, vbWord.run);
  else if (act === 'gopen') { g.open = true; render(); }
  else if (act === 'gnext' || act === 'gprev') { g.i += act === 'gnext' ? 1 : -1; g.open = act === 'gprev'; render(); }
  else if (act === 'gback' || act === 'gtop') { g.i = 0; g.open = false; render(); }
  else return false;
  return true;
}

/** 키보드: 스페이스·엔터 = 가운데 큰 버튼, 1 = 기억나지 않음, 왼쪽 화살표 = 이전 단어 */
function vbLearnKey(e) {
  if (state.role === 'tutor' || state.studentTab !== 'study' || !['learn', 'grow'].includes(vbWord.mode) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (vbNav.peek.length || document.getElementById('vb-exit')) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'SUMMARY', 'A'].includes(tag)) return;
  const sel = e.key === ' ' || e.key === 'Enter' ? '.vb-wc-dock .vb-wh-main' : e.key === '1' ? '.vb-wc-dock [data-wh="lno"]' : e.key === 'ArrowLeft' ? '.vb-wl-tools button:first-child:not([disabled])' : '';
  const btn = sel && document.querySelector(sel);
  if (btn) { e.preventDefault(); btn.click(); }
}
