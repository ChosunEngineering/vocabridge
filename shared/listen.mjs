// VocaBridge Shared Module: 학생 '듣기' 탭 (토익 LC Part 1~4)
// ---------------------------------------------------------------------------
// 학생 앱에만 들어간다. word-learn 뒤에 놓이며 그 화면 조각(vbBackBtn, vbMicLabel, vbPronBrief …)을 쓴다.
// 자료: student/data/lc-pack.json (원본 shared/lc-pack.json), 음성: media/audio/v1/<vbLcClip>.mp3, 만드는 법: docs/listening.md
//  한 문제는 세 단계다.
//  0 듣고 고르기    글자 없이 듣는다. Part 3·4는 시험지처럼 문항만 먼저 보여 준다.
//  1 빈칸 받아쓰기  놓치기 쉬운 말만 비워 두고 다시 들으며 채운다. 긴 대본은 핵심 문장만 한다.
//  2 따라 말하기    같은 문장을 소리 내어 말한다.
// 점수는 매기지 않는다. 틀렸거나 받아 적지 못한 문제만 모아 다시 듣는다. 이 기록은 기기에만 두고 선생님에게 보내지 않는다.
// ---------------------------------------------------------------------------

import { vbVoiceName } from './voice-files.mjs';

export const VB_LC_PARTS = [
  [1, '사진 묘사', '사진을 보고, 들리는 네 문장 가운데 맞는 것을 고릅니다', '문제'],
  [2, '질문과 응답', '질문을 듣고 알맞은 대답을 고릅니다', '문제'],
  [3, '대화', '대화를 듣고 세 가지 질문에 답합니다', '대화'],
  [4, '설명문', '안내와 메시지를 듣고 세 가지 질문에 답합니다', '설명문']
];
export const VB_LC_STEPS = ['듣고 고르기', '빈칸 받아쓰기', '따라 말하기'];

// ---------------------------------------------------------------- 순수 함수
/** 자료의 문장에서 받아쓸 말은 [대괄호]로 표시한다 */
export const vbLcPlain = (t) => String(t || '').replace(/[[\]]/g, '');
/** 문장 → [글, 빈칸인가] 조각 */
export const vbLcCut = (t) => String(t || '').split(/(\[[^\]]+\])/).filter(Boolean).map((x) => (x[0] === '[' ? [x.slice(1, -1), true] : [x, false]));
export const vbLcGaps = (t) => vbLcCut(t).filter((x) => x[1]).map((x) => x[0]);
/** 음성 파일 이름. scripts/listening/gen.py 의 name 과 같은 규칙 */
export const vbLcClip = (voice, text) => vbVoiceName(`lc1|${voice}|${vbLcPlain(text)}`);

/** 받아쓰기와 따라 말하기에 쓰는 문장: 빈칸이 있는 대본과, 소리로 들려준 정답 */
export function vbLcLines(it) {
  // 대본에는 말하는 사람이 바뀔 때만 이름을 적으므로, 한 문장만 떼어 보여 줄 때는 앞 이름을 물려받는다
  let who = '';
  const out = (it.lines || []).map((x) => { who = x.who || who; return { ...x, who }; }).filter((x) => vbLcGaps(x.t).length);
  if (it.part < 3) { const o = it.asks[0].opts[0]; out.push({ v: it.optVoice, t: o.t, ko: o.ko, who: it.part === 2 ? '답' : '' }); }
  if (it.part === 2) out[0].who = '질문';
  return out;
}

/** 보기 순서. 자료에서는 늘 첫째가 정답이므로 풀 때마다 섞는다. */
export function vbLcOrder(n, rand = Math.random) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 받아쓰기 채점: 낱말 다듬기, 줄임말 풀기, 한 글자 차이 재기는 lmfresneda/listening-trainer 의 lib.js 를 고쳐 썼다.
// MIT License, Copyright (c) 2026 Luis Miguel (THIRD_PARTY_NOTICES.md)
const vbLcNorm = (w) => w.toLowerCase().replace(/[‘’`]/g, "'").replace(/[^a-z0-9']/g, '').replace(/^'+|'+$/g, '');
const VB_LC_SAME = { "won't": ['will', 'not'], "can't": ['can', 'not'], cannot: ['can', 'not'], "let's": ['let', 'us'], okay: ['ok'] };
const VB_LC_TAIL = { re: 'are', ve: 'have', ll: 'will', m: 'am' };
function vbLcWords(text) {
  return String(text || '').replace(/-/g, ' ').split(/\s+/).map(vbLcNorm).filter(Boolean).flatMap((n) => {
    if (VB_LC_SAME[n]) return VB_LC_SAME[n];
    let m = n.match(/^(.+)n't$/);
    if (m) return [m[1], 'not'];
    m = n.match(/^(.+)'(re|ve|ll|m)$/);
    return m ? [m[1], VB_LC_TAIL[m[2]]] : [n];
  });
}
function vbLcGap(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}
/**
 * 받아쓴 말 하나를 견준다. 'ok' 맞음, 'typo' 소리는 맞게 들었는데 철자만 다름, 'miss' 놓침.
 * 한 글자만 달라도 그것이 다른 낱말(file과 filed)이면 놓친 것으로 본다. known 은 낱말 사전.
 */
export function vbLcGrade(want, got, known) {
  const a = vbLcWords(want).join(' ');
  const b = vbLcWords(got).join(' ');
  if (!b) return 'miss';
  if (a === b) return 'ok';
  const far = vbLcGap(a, b);
  const real = Boolean(known) && b.split(' ').every((x) => Object.prototype.hasOwnProperty.call(known, x));
  return a.length >= 5 && far <= (a.length >= 8 ? 2 : 1) && !real ? 'typo' : 'miss';
}

/** 다음에 할 회차: Part 2부터(가장 짧다) 차례로, 안 끝난 것 */
export function vbLcNext(pack, done) {
  const order = [2, 1, 3, 4];
  const sets = [...pack.sets].sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part));
  return sets.find((s) => s.items.some((id) => !done[id])) || null;
}

// ---------------------------------------------------------------- 상태
const vbLc = { pack: null, wait: null, failed: false, mode: 'home', run: null, play: null, rec: null, focus: null };

async function vbLcLoad() {
  if (vbLc.pack || vbLc.wait || typeof fetch !== 'function') return;
  vbLc.failed = false;
  vbLc.wait = fetch('./data/lc-pack.json').then((r) => { if (!r.ok) throw new Error('lc'); return r.json(); })
    .then((d) => { vbLc.pack = d; }).catch(() => { vbLc.failed = true; });
  await vbLc.wait;
  vbLc.wait = null;
  if (vbLcOn()) render();
}
const vbLcOn = () => state.role !== 'tutor' && state.studentTab === 'listen';
const vbLcFocusing = () => vbLcOn() && vbLc.mode === 'run' && Boolean(vbLc.run) && vbLc.run.i < vbLc.run.items.length;

/** 저장하는 기록: listenDone[문제] = 마친 때, listenMiss[문제] = { at, won }, listenAt[회차] = 몇째 문제 */
function vbLcLog() {
  ['listenDone', 'listenMiss', 'listenAt'].forEach((k) => { if (!state[k] || typeof state[k] !== 'object') state[k] = {}; });
  return { done: state.listenDone, miss: state.listenMiss, at: state.listenAt };
}
const vbLcItem = (id) => vbLc.pack.items.find((x) => x.id === id);
const vbLcMissed = () => { const { miss } = vbLcLog(); return vbLc.pack.items.filter((x) => miss[x.id] && !miss[x.id].won).map((x) => x.id); };
const vbLcSetName = (s) => { const mine = vbLc.pack.sets.filter((x) => x.part === s.part); return `Part ${s.part} ${VB_LC_PARTS[s.part - 1][1]}${mine.length > 1 ? ` ${mine.indexOf(s) + 1}회` : ''}`; };

function vbLcOpen(items, info, at) {
  vbLcStop();
  // 이어서 하는 회차라면 앞에서 놓친 문제도 함께 모아 둔다
  const { miss } = vbLcLog();
  vbLc.run = { ...info, items, i: at || 0, memo: {}, missed: items.slice(0, at || 0).filter((id) => miss[id] && !miss[id].won) };
  vbLcFresh(0);
  vbLc.mode = 'run';
  state.studentTab = 'listen';
  render();
}

/** 문제마다 푼 흔적(보기 순서, 고른 답, 받아쓴 말)을 남겨 이전 문제로 돌아가도 그대로 보인다 */
function vbLcMemo() {
  const run = vbLc.run;
  const it = vbLcItem(run.items[run.i]);
  if (!run.memo[it.id]) run.memo[it.id] = { order: it.asks.map((a) => vbLcOrder(a.opts.length)), pick: it.asks.map(() => null), shown: false, typed: vbLcLines(it).map((l) => vbLcGaps(l.t).map(() => '')), marks: null, hint: false };
  return run.memo[it.id];
}

function vbLcFresh(step) {
  Object.assign(vbLc.run, { step, line: 0, played: false, heard: null, pron: null, said: '', listening: false });
  const run = vbLc.run;
  if (run.i >= run.items.length) return;
  const it = vbLcItem(run.items[run.i]);
  vbLcReady(it);
  const next = run.items[run.i + 1];
  if (next) setTimeout(() => vbLcReady(vbLcItem(next)), 1500);
}

// ---------------------------------------------------------------- 소리
/** 한 문제에서 들을 음성을 미리 받아 둔다 */
function vbLcReady(it) {
  if (!it) return;
  const all = (it.lines || []).map((l) => vbLcClip(l.v, l.t));
  if (it.part < 3) it.asks[0].opts.forEach((o, i) => all.push(vbLcClip(it.optVoice, o.t), vbLcClip(it.optVoice, 'ABCD'[i])));
  all.forEach((n) => { vbVoiceUrlByName(n); });
}

function vbLcStop() {
  const p = vbLc.play;
  vbLc.play = null;
  if (p) p.off = true;
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  if (vbLc.rec) { try { vbLc.rec.abort(); } catch (err) { /* 이미 끝남 */ } vbLc.rec = null; }
  if (vbLc.run) vbLc.run.listening = false;
  vbLcPaint();
}

/** clips: [{ v, t, mark, gap }] 를 차례로 들려준다. mark 는 화면에서 지금 나오는 곳을 표시하는 이름이다. */
async function vbLcPlay(clips, name, rate) {
  vbLcStop();
  const p = { off: false, name, mark: clips[0].mark };
  vbLc.play = p;
  vbLcPaint();
  // 아이폰은 누른 바로 그 순간에 소리를 낸 적이 있는 재생기만 나중에도 소리를 낼 수 있다
  if (typeof vbPrimeMobileAudio === 'function') vbPrimeMobileAudio();
  const audio = vbSharedAudio || new Audio();
  for (const c of clips) {
    const url = await vbVoiceUrlByName(vbLcClip(c.v, c.t));
    if (p.off) return;
    if (!url) { vbLc.play = null; vbLcPaint(); showToast('음성을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', 'error'); return; }
    p.mark = c.mark;
    vbLcPaint();
    const ok = await new Promise((resolve) => {
      const done = (e) => {
        if (e.type === 'pause' && audio.ended) return;
        ['ended', 'pause', 'error'].forEach((t) => audio.removeEventListener(t, done));
        resolve(e.type === 'ended');
      };
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.muted = false;
      audio.src = url;
      audio.playbackRate = rate || 1;
      vbCurrentAudio = audio;
      // 앞 소리를 멈춘 신호가 뒤늦게 오는 일이 있어, 새 소리가 나기 시작한 뒤부터 듣는다
      const start = (again) => audio.play().then(() => ['ended', 'pause', 'error'].forEach((t) => audio.addEventListener(t, done)))
        .catch(() => { if (again && !p.off) setTimeout(() => (p.off ? resolve(false) : start(false)), 80); else resolve(false); });
      start(true);
    });
    if (p.off) return;
    if (!ok) break;
    await new Promise((r) => { setTimeout(r, c.gap === undefined ? 350 : c.gap); });
    if (p.off) return;
  }
  vbLc.play = null;
  if (name === 'all' && vbLc.run) vbLc.run.played = true;
  vbLcPaint();
}

/** 0단계에서 들려줄 차례: 대본 → (Part 1·2) 보기 A, B, C … */
function vbLcTrack(it, memo) {
  const out = (it.lines || []).map((l, i) => ({ v: l.v, t: l.t, mark: `l${i}`, gap: it.part === 2 ? 700 : 450 }));
  if (it.part < 3) memo.order[0].forEach((k, n) => out.push({ v: it.optVoice, t: 'ABCD'[n], mark: `o${n}`, gap: 120 }, { v: it.optVoice, t: it.asks[0].opts[k].t, mark: `o${n}`, gap: 600 }));
  return out;
}

/** 화면을 다시 그리지 않고 소리에 딸린 표시만 바꾼다. 받아쓰는 동안 자판이 내려가지 않게 하려는 것이다. */
function vbLcPaint() {
  const root = typeof document === 'undefined' ? null : document.querySelector('.vb-lc');
  if (!root) return;
  const p = vbLc.play;
  root.querySelectorAll('[data-lc-mark]').forEach((el) => el.classList.toggle('now', Boolean(p) && el.dataset.lcMark === p.mark));
  root.querySelectorAll('[data-lc-play]').forEach((el) => {
    const on = Boolean(p) && p.name === el.dataset.lcPlay;
    el.classList.toggle('now', on);
    el.setAttribute('aria-pressed', String(on));
    const label = el.querySelector('span');
    if (label) label.textContent = on ? '멈추기' : (vbLc.run && vbLc.run.played && el.dataset.again) || el.dataset.label;
  });
  const now = root.querySelector('#vb-lc-now');
  if (now) now.textContent = p && p.name === 'all' ? now.dataset[p.mark[0] === 'o' ? 'opt' : 'line'].replace('#', 'ABCD'[p.mark.slice(1)] || '') : now.dataset[vbLc.run && vbLc.run.played ? 'after' : 'idle'];
}

// ---------------------------------------------------------------- 진행
const vbLcRight = (it, memo) => it.asks.every((a, n) => memo.pick[n] !== null && memo.pick[n] !== 'dk' && memo.order[n][memo.pick[n]] === 0);

function vbLcMark(id, missed) {
  const { miss } = vbLcLog();
  const run = vbLc.run;
  if (missed) { miss[id] = { at: Date.now(), won: 0 }; if (!run.missed.includes(id)) run.missed.push(id); }
  else { if (miss[id]) miss[id] = { at: miss[id].at, won: Date.now() }; run.missed = run.missed.filter((x) => x !== id); }
  saveState();
}

function vbLcPick(n, k) {
  const run = vbLc.run;
  const it = vbLcItem(run.items[run.i]);
  const memo = vbLcMemo();
  if (memo.shown) return;
  memo.pick[n] = k;
  if (it.part < 3) vbLcShow(); else render();
}
function vbLcShow() {
  const run = vbLc.run;
  const it = vbLcItem(run.items[run.i]);
  const memo = vbLcMemo();
  vbLcStop();
  memo.shown = true;
  if (!vbLcRight(it, memo)) vbLcMark(it.id, true);
  render();
}

function vbLcCheck() {
  const run = vbLc.run;
  const it = vbLcItem(run.items[run.i]);
  const memo = vbLcMemo();
  const lines = vbLcLines(it);
  const known = typeof vbPron === 'object' ? vbPron.dict : null;
  vbLcStop();
  memo.marks = lines.map((l, a) => vbLcGaps(l.t).map((w, b) => vbLcGrade(w, memo.typed[a][b], known)));
  vbLcMark(it.id, !vbLcRight(it, memo) || memo.marks.flat().includes('miss'));
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  render();
  window.scrollTo(0, 0);
}

/** 다음 단계나 다음 문제로. 소리를 바로 이어 들려준다(사진과 문항을 먼저 볼 Part 1·3·4의 첫 단계는 빼고). */
function vbLcGo(step) {
  const run = vbLc.run;
  vbLcStop();
  if (step > 2) {
    const log = vbLcLog();
    log.done[run.items[run.i]] = Date.now();
    run.i += 1;
    step = 0;
  }
  if (run.set) { const log = vbLcLog(); if (run.i < run.items.length) log.at[run.set] = run.i; else delete log.at[run.set]; }
  saveState();
  vbLcFresh(step);
  render();
  window.scrollTo(0, 0);
  if (run.i >= run.items.length) return;
  const it = vbLcItem(run.items[run.i]);
  const memo = vbLcMemo();
  if (step === 1 && !memo.marks) vbLcSayAll();
  else if (step === 2) vbLcSayOne(0);
  else if (step === 0 && it.part === 2 && !memo.shown) vbLcPlay(vbLcTrack(it, memo), 'all');
}

function vbLcBackTo(kind) {
  const run = vbLc.run;
  vbLcStop();
  if (kind === 'item') { run.i -= 1; vbLcFresh(0); } else if (kind === 'step') vbLcFresh(run.step - 1);
  else { run.i = 0; run.memo = {}; run.missed = []; vbLcFresh(0); }
  if (run.set) vbLcLog().at[run.set] = run.i;
  saveState();
  render();
  window.scrollTo(0, 0);
}

/** 듣기 탭 안에서 한 단계 뒤로. 첫 화면이면 false */
function vbLcBack() {
  if (!vbLcOn() || vbLc.mode === 'home') return false;
  vbLcStop();
  vbLc.mode = 'home';
  vbLc.run = null;
  render();
  window.scrollTo(0, 0);
  return true;
}
/** 하단 '듣기'를 눌렀을 때. 보고 있던 탭을 다시 누르면 첫 화면으로 간다. */
function vbLcOnTab(again) { if (again) { vbLcStop(); vbLc.mode = 'home'; vbLc.run = null; } }
const vbLcSig = () => (vbLc.mode === 'run' && vbLc.run ? `${vbLc.run.i}:${vbLc.run.step}` : 'home');

const vbLcCurLines = () => vbLcLines(vbLcItem(vbLc.run.items[vbLc.run.i]));
const vbLcSayAll = (rate) => vbLcPlay(vbLcCurLines().map((l, i) => ({ v: l.v, t: l.t, mark: `d${i}`, gap: 700 })), rate ? 'slow' : 'all', rate);
const vbLcSayOne = (i, rate) => { const l = vbLcCurLines()[i]; return vbLcPlay([{ v: l.v, t: l.t, mark: `d${i}` }], rate ? `slow${i}` : `d${i}`, rate); };

// ---------------------------------------------------------------- 말하기
function vbLcSpeak() {
  const run = vbLc.run;
  if (vbLc.rec) { vbLc.rec.stop(); return; }
  if (run.listening) return;
  vbLcStop();
  const target = vbLcPlain(vbLcCurLines()[run.line].t);
  const same = (rec) => vbLc.run === run && vbLc.rec === rec;
  Object.assign(run, { heard: null, pron: null, said: '' });
  const rec = vbPronTry(target, (step) => { if (same(rec)) { run.listening = step; render(); } });
  if (rec) {
    vbLc.rec = rec;
    run.listening = 'open';
    render();
    rec.result.then((pron) => {
      if (!same(rec)) return;
      vbLc.rec = null;
      run.listening = false;
      if (pron) Object.assign(run, { pron, heard: true });
      render();
    });
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  const recog = new SR();
  recog.lang = 'en-US';
  recog.interimResults = false;
  recog.maxAlternatives = 5;
  recog.onresult = (ev) => {
    if (!same(recog)) return;
    const all = Array.from(ev.results[0]).map((x) => x.transcript || '');
    const hits = (t) => vbHeardWords(target, t).filter((x) => x.hit).length;
    run.said = all.reduce((a, b) => (hits(b) > hits(a) ? b : a), all[0] || '');
    run.heard = vbHeardWords(target, run.said);
  };
  recog.onerror = (ev) => { if (same(recog) && ev.error !== 'aborted') showToast(ev.error === 'not-allowed' ? '마이크 사용을 허용하면 발음을 확인할 수 있습니다.' : '음성이 인식되지 않았습니다. 다시 말해 주세요.', 'info'); };
  recog.onend = () => { if (same(recog)) { vbLc.rec = null; run.listening = false; render(); } };
  vbLc.rec = recog;
  run.listening = 'listen';
  try { recog.start(); } catch (err) { vbLc.rec = null; run.listening = false; }
  render();
}

// ---------------------------------------------------------------- 화면
const vbLcBtn = (act, label, main, extra) => `<button type="button" class="${main ? 'vb-wh-main' : 'vb-wh-second'}" data-lc="${act}" ${extra || ''}>${label}</button>`;
/** 듣기 버튼. 소리가 나는 동안에는 '멈추기'가 된다. */
const vbLcPlayBtn = (name, label, cls, again) => `<button type="button" class="${cls}" data-lc-play="${name}" data-label="${label}" ${again ? `data-again="${again}"` : ''} aria-pressed="false"><i data-lucide="volume-2" class="w-5 h-5"></i><span>${label}</span></button>`;
const vbLcDock = (a, b) => `<div class="vb-wc-dock"><div class="vb-wl-dock">${a}${b || ''}</div></div>`;
const vbLcWho = (l) => (l.who ? `<small>${esc(l.who)}</small>` : '');

function vbRenderListen() {
  if (!vbLc.pack) {
    if (!vbLc.failed) vbLcLoad();
    return `<div class="vb-wh vb-lc"><div class="vb-wh-hero"><h2>듣기</h2><p>${vbLc.failed ? '자료를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.' : '자료를 불러오고 있습니다.'}</p>${vbLc.failed ? `<div class="vb-wh-acts">${vbLcBtn('reload', '다시 불러오기', true)}</div>` : ''}</div></div>`;
  }
  if (vbLc.mode === 'run' && vbLc.run) return vbLc.run.i < vbLc.run.items.length ? vbLcRenderItem() : vbLcRenderDone();
  return vbLcRenderHome();
}

function vbLcRenderHome() {
  const log = vbLcLog();
  const { pack } = vbLc;
  const next = vbLcNext(pack, log.done);
  const missed = vbLcMissed();
  const unit = (s) => VB_LC_PARTS[s.part - 1][3];
  const doneOf = (s) => s.items.filter((id) => log.done[id]).length;
  const row = (s, n) => {
    const done = doneOf(s);
    return `<li><button type="button" data-lc="set" data-set="${s.id}"><em>${n + 1}회</em><span><b>${s.part < 3 ? '' : `${unit(s)} `}${s.items.length}${s.part < 3 ? '문제' : '개'}</b><small>${s.part < 3 ? '' : `${s.items.length * 3}문항`}${done && done < s.items.length ? `${s.part < 3 ? '' : ', '}${done}${s.part < 3 ? '문제' : '개'} 마침` : ''}</small></span><i class="vb-wh-count">${done === s.items.length ? '<strong>완료</strong>' : done ? `<strong>${done}</strong> / ${s.items.length}` : ''}</i></button></li>`;
  };
  return `
    <div class="vb-wh vb-lc">
      <section class="vb-wh-hero">
        ${next ? `<p>다음 학습</p><h2>${esc(vbLcSetName(next))}</h2><p>듣고 고른 뒤, 빈칸을 받아쓰고, 같은 문장을 따라 말합니다.</p>
        <div class="vb-wh-acts">${vbLcBtn('next', doneOf(next) || log.at[next.id] ? '이어서 학습' : '학습 시작', true)}</div>` : '<h2>전체 듣기 학습 완료</h2><p>원하는 회차를 다시 들을 수 있습니다.</p>'}
      </section>
      ${missed.length ? `<section class="vb-wh-hard"><div><h3>다시 듣기 ${missed.length}문제</h3><p>놓친 문제만 모았습니다. 본인에게만 보입니다.</p></div>${vbLcBtn('again', '시작', !next)}</section>` : ''}
      ${VB_LC_PARTS.map(([part, name, hint]) => {
        const sets = pack.sets.filter((s) => s.part === part);
        return sets.length ? `<div class="vb-lc-part"><h3>Part ${part} ${name}</h3><p>${hint}</p><ol class="vb-wh-units">${sets.map(row).join('')}</ol></div>` : '';
      }).join('')}
    </div>`;
}

const vbLcHead = (run) => `<div class="vb-wc-top">${vbBackBtn('듣기').replace('data-wh=', 'data-lc=')}<span>${Math.min(run.i + 1, run.items.length)} / ${run.items.length}</span></div>`;
const vbLcTools = (list) => `<div class="vb-wl-tools">${list.map(([act, label, icon, off]) => `<button type="button" data-lc="${act}" ${off ? 'disabled' : ''}><i data-lucide="${icon}" class="w-4 h-4"></i>${label}</button>`).join('')}</div>`;

function vbLcRenderItem() {
  const run = vbLc.run;
  const it = vbLcItem(run.items[run.i]);
  const memo = vbLcMemo();
  const [ask, body, dock] = [vbLcStep0, vbLcStep1, vbLcStep2][run.step](it, memo, run);
  return `
    <div class="vb-wh vb-wc vb-lc">
      ${vbLcHead(run)}
      <ol class="vb-wl-steps" aria-label="학습 단계">${VB_LC_STEPS.map((s, i) => `<li class="${i < run.step ? 'done' : i === run.step ? 'on' : ''}" ${i === run.step ? 'aria-current="step"' : ''}><i><i style="width:${i < run.step ? 100 : 0}%"></i></i>${s}</li>`).join('')}</ol>
      ${vbLcTools([['pitem', '이전 문제', 'undo-2', !run.i], ['pstep', '이전 단계', 'skip-back', !run.step], ['top', '처음부터', 'rotate-ccw', !run.i && !run.step && !memo.shown]])}
      <p class="vb-wl-ask">${ask}</p>
      ${body}
      ${dock}
    </div>`;
}

const vbLcPhoto = (it) => (it.img ? `<img class="vb-lc-photo" src="../media/lc/${esc(it.img)}" alt="문제 사진" width="900" height="600">` : '');
/** 글로 보여 주는 문장 한 줄: 누르면 그 문장만 들려준다 */
const vbLcRow = (name, l, cls) => `<li class="${cls || ''}" data-lc-mark="${name}"><button type="button" data-lc-play="${name}" data-label="" aria-label="이 문장 듣기" aria-pressed="false"><i data-lucide="volume-2" class="w-5 h-5"></i></button><div>${vbLcWho(l)}<b lang="en">${esc(vbLcPlain(l.t))}</b><p>${esc(l.ko)}</p></div></li>`;

function vbLcWordsRow(it) {
  const hits = (it.words || []).map((x) => { const all = state.words.filter((w) => w && String(w.word).toLowerCase() === x); return all.find((w) => String(w.id).startsWith('tp-')) || all[0]; }).filter(Boolean);
  return hits.length ? `<section class="vb-lc-words"><h3>단어장 단어</h3><ul class="vb-wh-again">${hits.map((w) => `<li><button type="button" data-peek-word="${esc(w.id)}" data-peek-kind="family"><b lang="en">${esc(w.word)}</b><span>${esc(w.meaning)}</span></button></li>`).join('')}</ul></section>` : '';
}

/** 문항 하나의 보기 (Part 1·2는 글자 없이 A, B, C만) */
function vbLcOpts(it, memo, n) {
  const a = it.asks[n];
  const heard = it.part < 3;
  const opt = (k, label, text) => {
    const on = memo.pick[n] === k;
    return `<button type="button" class="u-opt ${on ? 'on' : ''} ${k === 'dk' ? 'dk' : ''}" data-lc="pick" data-n="${n}" data-k="${k}" aria-pressed="${on}" ${heard && k !== 'dk' ? `data-lc-mark="o${k}"` : ''}>${label ? `<i>${label}</i>` : ''}<span ${text && k !== 'dk' ? 'lang="en"' : ''}>${text}</span></button>`;
  };
  return `<div class="u-opts ${it.part === 1 ? 'two' : ''}" role="group" aria-label="보기">${memo.order[n].map((o, k) => opt(k, 'ABCD'[k], heard ? '' : esc(a.opts[o].t))).join('')}${opt('dk', '', '모름')}</div>`;
}

/** 답을 고른 뒤: 보기마다 글, 해석, 틀린 까닭 */
function vbLcAnswers(it, memo, n) {
  const a = it.asks[n];
  const pick = memo.pick[n];
  return `<ul class="vb-lc-lines">${memo.order[n].map((o, k) => {
    const x = a.opts[o];
    const right = o === 0;
    const mine = pick === k;
    const tag = right ? `<em class="u-ok">정답${mine ? ', 고른 답' : ''}</em>` : mine ? '<em class="u-no">고른 답</em>' : '';
    const why = !right && x.why ? `<p class="why">${esc(x.why)}</p>` : '';
    return `<li class="${right ? 'right' : mine ? 'wrong' : ''}" ${it.part < 3 ? `data-lc-mark="r${k}"` : ''}>${it.part < 3 ? `<button type="button" data-lc-play="r${k}" data-label="" aria-label="${'ABCD'[k]} 듣기" aria-pressed="false"><i data-lucide="volume-2" class="w-5 h-5"></i></button>` : `<i class="abc">${'ABCD'[k]}</i>`}<div>${it.part < 3 ? `<small>${'ABCD'[k]}</small>` : ''}${tag}<b lang="en">${esc(vbLcPlain(x.t))}</b><p>${esc(x.ko)}</p>${why}</div></li>`;
  }).join('')}</ul>`;
}

function vbLcStep0(it, memo, run) {
  const listen = vbLcPlayBtn('all', '듣기', memo.pick.includes(null) && !memo.shown ? 'vb-wh-main' : 'vb-wh-second', '다시 듣기');
  if (!memo.shown) {
    const now = `<p id="vb-lc-now" aria-live="polite" data-idle="${it.part === 3 || it.part === 4 ? '문항을 먼저 읽고 들으면 답이 잘 들립니다.' : it.part === 1 ? '사진을 먼저 살펴본 뒤 들으세요.' : '글자 없이 소리만 듣습니다.'}" data-line="${it.part === 2 ? '질문이 나오고 있습니다.' : it.part === 3 ? '대화가 나오고 있습니다.' : '설명문이 나오고 있습니다.'}" data-opt="# 문장이 나오고 있습니다." data-after="${it.part < 3 ? '답을 고르세요. 다시 들어도 됩니다.' : '답을 고르고 확인하세요. 다시 들어도 됩니다.'}"></p>`;
    if (it.part < 3) return [it.part === 1 ? '사진을 알맞게 설명한 문장을 고르세요.' : '질문을 듣고 알맞은 대답을 고르세요.', `${vbLcPhoto(it)}<div class="vb-wl-body small vb-lc-card">${now}${vbLcOpts(it, memo, 0)}</div>`, vbLcDock(listen)];
    const left = memo.pick.filter((x) => x === null).length;
    return [`${it.part === 3 ? '대화' : '설명문'}를 듣고 세 문항에 답하세요.`.replace('설명문를', '설명문을'),
      `<div class="vb-lc-note">${now}</div>${it.asks.map((a, n) => `<section class="vb-wl-body small vb-lc-card"><h3 lang="en"><i>${n + 1}</i>${esc(a.q)}</h3>${vbLcOpts(it, memo, n)}</section>`).join('')}`,
      vbLcDock(listen, vbLcBtn('show', '답 확인', !left, left ? 'disabled' : ''))];
  }
  const good = it.asks.filter((a, n) => memo.pick[n] !== 'dk' && memo.order[n][memo.pick[n]] === 0).length;
  const head = it.part < 3 ? (good ? '맞게 들었습니다.' : '정답과 견주어 다시 들어 보세요.') : good === it.asks.length ? '세 문항 모두 맞게 들었습니다.' : '정답과 견주어 다시 들어 보세요.';
  const script = (it.lines || []).length ? `<section class="vb-wl-body small vb-lc-card">${it.part > 2 ? `<h3>${esc(it.title)}</h3>` : ''}<ul class="vb-lc-lines">${it.lines.map((l, i) => vbLcRow(`l${i}`, l)).join('')}</ul></section>` : '';
  const answers = it.asks.map((a, n) => `<section class="vb-wl-body small vb-lc-card">${a.q ? `<h3 lang="en"><i>${n + 1}</i>${esc(a.q)}</h3><p class="ko">${esc(a.ko)}</p>` : ''}${vbLcAnswers(it, memo, n)}${a.why ? `<p class="why">${esc(a.why)}</p>` : ''}</section>`).join('');
  return [head, `${vbLcPhoto(it)}${it.part > 2 ? answers + script : script + answers}
      <section class="vb-lc-tip"><h3>듣기 요령</h3><p>${esc(it.tip)}</p></section>${vbLcWordsRow(it)}${it.credit ? `<p class="vb-lc-credit">사진: ${esc(it.credit)}</p>` : ''}`,
    vbLcDock(vbLcPlayBtn('all', '전체 듣기', 'vb-wh-second'), vbLcBtn('step1', '받아쓰기', true))];
}

function vbLcStep1(it, memo) {
  const lines = vbLcLines(it);
  const { marks } = memo;
  const gap = (w, a, b, tail) => {
    if (!marks) {
      const n = lines.slice(0, a).reduce((s, l) => s + vbLcGaps(l.t).length, 0) + b;
      return `<span class="gap"><input type="text" id="vb-lc-in-${n}" data-a="${a}" data-b="${b}" value="${esc(memo.typed[a][b])}" style="width:${Math.max(4, w.length + 2)}ch" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" lang="en" aria-label="빈칸 ${n + 1}" ${memo.hint ? `placeholder="${esc(w[0])}"` : ''}>${tail}</span>`;
    }
    const m = marks[a][b];
    const got = memo.typed[a][b].trim();
    return `<span class="gap ${m}"><b>${esc(w)}</b>${m !== 'ok' && got ? `<s>${esc(got)}</s>` : ''}${tail}</span>`;
  };
  const body = lines.map((l, a) => {
    let b = -1;
    const cut = vbLcCut(l.t);
    let skip = 0;
    const html = cut.map(([text, blank], i) => {
      if (!blank) { const t = text.slice(skip); skip = 0; return esc(t); }
      b += 1;
      const tail = ((cut[i + 1] || [''])[0].match(/^[.,?!'a-z]+/) || [''])[0];
      skip = tail.length;
      return gap(text, a, b, tail);
    }).join('');
    return `<li data-lc-mark="d${a}">${vbLcWho(l)}<p class="line" lang="en">${html}</p>${marks ? `<p class="ko">${esc(l.ko)}</p>` : ''}<div class="say">${vbLcPlayBtn(`d${a}`, '듣기', '')}${vbLcPlayBtn(`slow${a}`, '느리게', '')}</div></li>`;
  }).join('');
  const all = marks ? marks.flat() : [];
  const typo = all.includes('typo');
  const missed = all.filter((x) => x === 'miss').length;
  const ask = !marks ? '들으면서 빈칸을 채우세요.' : missed ? `빈칸 ${all.length}개 가운데 ${missed}개를 놓쳤습니다.` : typo ? '모두 들었습니다. 철자만 확인하세요.' : '모두 정확히 받아썼습니다.';
  return [ask, `<div class="vb-wl-body small vb-lc-card"><ul class="vb-lc-dict">${body}</ul>${marks || memo.hint ? '' : '<button type="button" class="vb-use-listen" data-lc="hint">첫 글자 보기</button>'}</div>${marks ? `<section class="vb-lc-tip"><h3>듣기 요령</h3><p>${esc(it.tip)}</p></section>` : ''}`,
    marks ? vbLcDock(vbLcBtn('retype', '다시 쓰기'), vbLcBtn('step2', '따라 말하기', true)) : vbLcDock(vbLcPlayBtn('all', lines.length > 1 ? '전체 듣기' : '듣기', 'vb-wh-second'), vbLcBtn('check', '확인', true))];
}

function vbLcStep2(it, memo, run) {
  const lines = vbLcLines(it);
  const l = lines[run.line];
  const can = vbCanHear();
  vbPronWarm();
  const text = vbLcPlain(l.t);
  const words = Array.isArray(run.heard) ? run.heard.map((x) => `<span class="${x.hit ? 'ok' : ''}">${esc(x.text)}</span>`).join(' ') : esc(text);
  const last = run.line >= lines.length - 1;
  const next = vbLcBtn('say', last ? (run.i + 1 < run.items.length ? '다음 문제' : '마치기') : '다음 문장', !can || Boolean(run.heard));
  const mic = `<button type="button" class="${run.heard ? 'vb-wh-second' : 'vb-wh-main'}" data-lc="mic" ${run.listening && run.listening !== 'listen' ? 'disabled' : ''}>${run.listening ? vbMicLabel(run.listening) : run.heard ? '다시 말하기' : '말하기'}</button>`;
  return [lines.length > 1 ? `듣고 따라 말하세요. ${lines.length}문장 가운데 ${run.line + 1}번째입니다.` : '듣고 따라 말하세요.',
    `<div class="vb-wl-body small vb-lc-card" data-lc-mark="d${run.line}">${vbLcWho(l)}<p class="line say-line" lang="en">${words}</p><p class="ko">${esc(l.ko)}</p>
      <div class="say">${vbLcPlayBtn(`d${run.line}`, '듣기', '')}${vbLcPlayBtn(`slow${run.line}`, '느리게', '')}${run.pron ? '<button type="button" data-pn="mine"><i data-lucide="play" class="w-5 h-5"></i>내 발음</button>' : ''}</div>
      ${run.pron ? vbPronBrief(run.pron) : Array.isArray(run.heard) ? `<p class="vb-use-fb">${run.heard.every((x) => x.hit) ? '정확하게 인식되었습니다.' : `인식된 말: ${esc(run.said)}`}</p>` : ''}
      ${run.heard ? '' : vbPronOffer()}${can ? '' : '<p class="vb-wh-about">이 브라우저는 음성 인식을 지원하지 않습니다. 듣고 따라 말한 뒤 다음으로 넘어가세요.</p>'}</div>`,
    can ? vbLcDock(run.heard ? mic : next.replace(last ? (run.i + 1 < run.items.length ? '다음 문제' : '마치기') : '다음 문장', '건너뛰기'), run.heard ? next : mic) : vbLcDock(next)];
}

function vbLcRenderDone() {
  const run = vbLc.run;
  const next = vbLcNext(vbLc.pack, vbLcLog().done);
  const missed = run.missed.map(vbLcItem);
  const count = (n) => { const u = VB_LC_PARTS[missed.concat(vbLcItem(run.items[0]))[0].part - 1][3]; return u === '문제' ? `${n}문제` : `${u} ${n}개`; };
  const rows = missed.flatMap((it) => vbLcLines(it).map((l, i) => vbLcRow(`m:${it.id}:${i}`, l)));
  return `
    <div class="vb-wh vb-wc vb-lc">
      ${vbLcHead(run)}
      ${vbLcTools([['top', '처음부터', 'rotate-ccw']])}
      <div class="vb-wh-hero"><h2>${count(run.items.length)} 학습 완료</h2>
        <p>${missed.length ? `놓친 ${count(missed.length)}만 다시 들으면 됩니다.` : '놓친 문장이 없습니다.'}</p>
        <div class="vb-wh-acts">${missed.length ? vbLcBtn('missed', '다시 듣기', true) : ''}${next && next.id !== run.set ? vbLcBtn('next', '다음 학습', !missed.length) : ''}</div></div>
      ${rows.length ? `<div class="vb-wh-head"><h3>놓친 문장</h3><span>${rows.length}문장</span></div><section class="vb-wl-body small vb-lc-card first"><ul class="vb-lc-lines">${rows.join('')}</ul></section>` : ''}
      <button type="button" class="vb-wh-text" data-lc="home">듣기 첫 화면으로</button>
    </div>`;
}

// ---------------------------------------------------------------- 누르기 · 쓰기
function vbLcOnPlay(name) {
  if (vbLc.play && vbLc.play.name === name) { vbLcStop(); return; }
  const m = name.match(/^m:([^:]+):(\d+)$/);
  if (m) { const l = vbLcLines(vbLcItem(m[1]))[Number(m[2])]; vbLcPlay([{ v: l.v, t: l.t, mark: name }], name); return; }
  const run = vbLc.run;
  const it = vbLcItem(run.items[run.i]);
  const memo = vbLcMemo();
  const k = Number(name.replace(/\D/g, ''));
  if (name === 'all') { if (run.step === 1) vbLcSayAll(); else vbLcPlay(vbLcTrack(it, memo), 'all'); }
  else if (name[0] === 'd') vbLcSayOne(k);
  else if (name.startsWith('slow')) vbLcSayOne(k, 0.75);
  else if (name[0] === 'l') vbLcPlay([{ v: it.lines[k].v, t: it.lines[k].t, mark: name }], name);
  else if (name[0] === 'r') vbLcPlay([{ v: it.optVoice, t: it.asks[0].opts[memo.order[0][k]].t, mark: name }], name);
}

function vbLcStartSet(s) {
  const log = vbLcLog();
  const over = s.items.every((id) => log.done[id]);
  const at = log.at[s.id] || (over ? 0 : Math.max(0, s.items.findIndex((id) => !log.done[id])));
  vbLcOpen(s.items, { set: s.id }, Math.min(at, s.items.length - 1));
}

function vbLcOnClick(e) {
  if (!vbLcOn() || !e.target.closest) return;
  const play = e.target.closest('[data-lc-play]');
  if (play) { vbLcOnPlay(play.dataset.lcPlay); return; }
  const btn = e.target.closest('[data-lc]');
  if (!btn || btn.disabled) return;
  const act = btn.dataset.lc;
  const run = vbLc.run;
  if (act === 'reload') { vbLc.failed = false; render(); }
  else if (act === 'back' || act === 'home') vbLcBack();
  else if (act === 'set') vbLcStartSet(vbLc.pack.sets.find((s) => s.id === btn.dataset.set));
  else if (act === 'next') { const s = vbLcNext(vbLc.pack, vbLcLog().done); if (s) vbLcStartSet(s); }
  else if (act === 'again') vbLcOpen(vbLcMissed().slice(0, 10), {});
  else if (act === 'missed') vbLcOpen(run.missed.slice(), {});
  else if (act === 'pick') vbLcPick(Number(btn.dataset.n), btn.dataset.k === 'dk' ? 'dk' : Number(btn.dataset.k));
  else if (act === 'show') vbLcShow();
  else if (act === 'step1') vbLcGo(1);
  else if (act === 'step2') vbLcGo(2);
  else if (act === 'check') vbLcCheck();
  else if (act === 'retype') { const memo = vbLcMemo(); memo.marks = null; memo.typed = memo.typed.map((x) => x.map(() => '')); render(); }
  else if (act === 'hint') { vbLcMemo().hint = true; render(); }
  else if (act === 'mic') vbLcSpeak();
  else if (act === 'say') {
    if (run.line < vbLcCurLines().length - 1) { vbLcStop(); Object.assign(run, { line: run.line + 1, heard: null, pron: null, said: '' }); render(); vbLcSayOne(run.line); } else vbLcGo(3);
  }
  else if (act === 'pitem') vbLcBackTo('item');
  else if (act === 'pstep') vbLcBackTo('step');
  else if (act === 'top') vbLcBackTo('top');
}

function vbLcOnInput(e) {
  if (!vbLcOn() || !e.target.id || !e.target.id.startsWith('vb-lc-in-')) return;
  vbLcMemo().typed[Number(e.target.dataset.a)][Number(e.target.dataset.b)] = e.target.value;
}

function vbLcOnKey(e) {
  if (!vbLcOn() || vbLc.mode !== 'run' || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  const at = e.target.id && e.target.id.startsWith('vb-lc-in-') ? Number(e.target.id.slice(9)) : -1;
  if (at >= 0) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const next = document.getElementById(`vb-lc-in-${at + 1}`);
    if (next) next.focus(); else vbLcCheck();
    return;
  }
  if (e.repeat || vbNav.peek.length || document.getElementById('vb-exit') || ['INPUT', 'TEXTAREA', 'BUTTON', 'A'].includes(e.target.tagName)) return;
  const btn = e.key === ' ' || e.key === 'Enter' ? document.querySelector('.vb-lc .vb-wc-dock .vb-wh-main:not([disabled])') : null;
  if (btn) { e.preventDefault(); btn.click(); }
}

/** render() 시작과 끝: 쓰던 칸의 커서와 소리 표시를 되살리고, 탭을 떠나면 소리와 마이크를 끈다 */
function vbLcEnter() {
  const el = document.activeElement;
  vbLc.focus = el && el.id && el.id.startsWith('vb-lc-in-') ? { id: el.id, sig: vbLcSig(), a: el.selectionStart, b: el.selectionEnd } : null;
  if (!vbLcOn() && (vbLc.play || vbLc.rec)) vbLcStop();
}
function vbLcAfter() {
  if (!vbLcOn()) return;
  vbLcPaint();
  const f = vbLc.focus;
  vbLc.focus = null;
  const el = f && f.sig === vbLcSig() && document.getElementById(f.id);
  if (!el) return;
  el.focus({ preventScroll: true });
  try { el.setSelectionRange(f.a, f.b); } catch (err) { /* 일부 입력칸은 지원하지 않음 */ }
}

function vbLcInit() {
  document.addEventListener('click', vbLcOnClick);
  document.addEventListener('input', vbLcOnInput);
  document.addEventListener('keydown', vbLcOnKey);
  // 받아쓰는 중에 듣기 버튼을 눌러도 자판이 내려가지 않게 한다
  document.addEventListener('mousedown', (e) => { if (vbLcOn() && e.target.closest && e.target.closest('[data-lc-play]') && document.activeElement && String(document.activeElement.id).startsWith('vb-lc-in-')) e.preventDefault(); });
  if (vbLcOn()) vbLcLoad();
}
