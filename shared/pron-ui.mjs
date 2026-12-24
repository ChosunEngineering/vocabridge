// 발음 연습: 녹음, 소리별 채점(작업자 media/pron/worker.js), 발음 가이드, 연습 화면.
//  녹음과 채점은 기기 안에서만 한다. 모델을 받지 않았거나 쓸 수 없는 기기는 브라우저 음성 인식으로 '무엇으로 들렸는지'만 알려 주고 점수는 매기지 않는다.

// [ARPAbet, 발음기호, 이름, 내는 법, 예, 한국어 화자가 자주 놓치는 소리인가(클수록 먼저 안내)]
export const VB_SOUND_GUIDE = [
  ['R', 'r', '혀를 말아 올리는 R', '혀끝을 입천장에 대지 말고 뒤로 살짝 만 채 입술을 둥글게 모읍니다. 한국어 ㄹ처럼 혀가 닿으면 L로 들립니다.', 'right', 9],
  ['L', 'l', '혀끝을 붙이는 L', '혀끝을 윗니 바로 뒤 잇몸에 붙인 채 소리를 냅니다. 낱말 끝에서도 혀끝을 끝까지 붙여 둡니다.', 'light', 7],
  ['F', 'f', '입술을 무는 F', '윗니를 아랫입술에 가볍게 대고 바람만 내보냅니다. 두 입술을 붙이면 P로 들립니다.', 'file', 9],
  ['V', 'v', '입술을 무는 V', 'F와 같은 입 모양에서 목을 울립니다. 두 입술이 닿으면 B로 들립니다.', 'very', 9],
  ['TH', 'θ', '바람만 내는 TH', '혀끝을 윗니와 아랫니 사이에 살짝 내밀고 바람만 내보냅니다. 혀가 안에 있으면 S나 T로 들립니다.', 'think', 9],
  ['DH', 'ð', '울리는 TH', '혀끝을 이 사이에 살짝 내밀고 목을 울립니다. 혀를 이 뒤에 붙이면 D로 들립니다.', 'this', 8],
  ['Z', 'z', '울리는 Z', 'S와 같은 자리에서 목을 울려 떨리는 소리를 냅니다. 혀를 입천장에 붙이면 ㅈ처럼 들립니다.', 'zone', 8],
  ['ZH', 'ʒ', '부드러운 ZH', 'SH와 같은 입 모양에서 목을 울립니다. 혀를 붙였다 떼지 않습니다.', 'measure', 7],
  ['JH', 'dʒ', '세게 터지는 J', '혀를 입천장에 붙였다 떼면서 입술을 앞으로 내밀고 목을 울립니다.', 'job', 3],
  ['CH', 'tʃ', '터지는 CH', '혀를 입천장에 붙였다 떼면서 입술을 앞으로 내밀고 바람을 냅니다.', 'check', 2],
  ['SH', 'ʃ', '입술을 내미는 SH', '입술을 둥글게 앞으로 내밀고 조용히 시킬 때처럼 바람을 길게 냅니다.', 'ship', 4],
  ['W', 'w', '입술을 모으는 W', '입술을 작고 둥글게 모았다가 다음 모음으로 빠르게 폅니다.', 'work', 4],
  ['Y', 'j', '짧은 Y', '혀 가운데를 입천장 가까이 올렸다가 다음 모음으로 바로 넘어갑니다.', 'year', 3],
  ['HH', 'h', '숨소리 H', '목에서 숨만 내보냅니다.', 'hire', 1],
  ['NG', 'ŋ', '받침 ㅇ 소리', '혀 뒤쪽을 입천장에 붙이고 코로 소리를 냅니다. 끝에 G를 따로 붙이지 않습니다.', 'meeting', 2],
  ['N', 'n', '코로 울리는 N', '혀끝을 윗잇몸에 붙이고 코로 소리를 냅니다.', 'need', 1],
  ['M', 'm', '입술을 닫는 M', '두 입술을 붙이고 코로 소리를 냅니다.', 'meet', 1],
  ['P', 'p', '입술을 터뜨리는 P', '두 입술을 붙였다 터뜨리며 바람을 냅니다. 낱말 끝에서는 뒤에 "으"를 붙이지 않습니다.', 'ship', 2],
  ['B', 'b', '입술을 터뜨려 울리는 B', '두 입술을 붙였다 터뜨리며 목을 울립니다.', 'budget', 2],
  ['T', 't', '혀끝을 떼는 T', '혀끝을 윗잇몸에 붙였다 떼며 바람을 냅니다. 낱말 끝에서는 뒤에 "으"를 붙이지 않습니다.', 'report', 2],
  ['D', 'd', '혀끝을 떼며 울리는 D', '혀끝을 윗잇몸에 붙였다 떼며 목을 울립니다. 낱말 끝에서는 뒤에 "으"를 붙이지 않습니다.', 'attend', 2],
  ['K', 'k', '혀 뒤를 떼는 K', '혀 뒤쪽을 입천장에 붙였다 떼며 바람을 냅니다. 낱말 끝에서는 뒤에 "으"를 붙이지 않습니다.', 'work', 1],
  ['G', 'ɡ', '혀 뒤를 떼며 울리는 G', '혀 뒤쪽을 입천장에 붙였다 떼며 목을 울립니다.', 'agree', 1],
  ['S', 's', '바람을 가늘게 내는 S', '혀끝을 윗잇몸 가까이 두고 바람을 가늘게 냅니다. 뒤에 "으"를 붙이지 않습니다.', 'staff', 2],
  ['AE', 'æ', '크게 벌리는 애', '턱을 아래로 내리고 입을 옆으로 넓게 벌려 "애"보다 길게 냅니다.', 'staff', 6],
  ['EH', 'e', '짧은 에', '입을 조금만 벌리고 짧게 "에" 소리를 냅니다. AE보다 턱을 덜 내립니다.', 'check', 4],
  ['IH', 'ɪ', '힘을 뺀 짧은 이', '"이"와 "에"의 중간쯤에서 힘을 빼고 짧게 냅니다. 길게 "이"로 내면 다른 낱말이 됩니다.', 'ship', 6],
  ['IY', 'iː', '길고 또렷한 이', '입술을 옆으로 당기고 "이"를 길게 냅니다.', 'employee', 5],
  ['UH', 'ʊ', '힘을 뺀 짧은 우', '입술에 힘을 빼고 "우"와 "어"의 중간쯤을 짧게 냅니다.', 'book', 5],
  ['UW', 'uː', '길고 둥근 우', '입술을 둥글게 내밀고 "우"를 길게 냅니다.', 'move', 4],
  ['ER', 'ɜːr', '혀를 만 채 끄는 어', '혀를 뒤로 만 채 입을 거의 움직이지 않고 "어" 소리를 끕니다.', 'work', 7],
  ['AO', 'ɔː', '입을 둥글게 연 오', '입을 세로로 크게 벌리고 "오"와 "아"의 중간 소리를 길게 냅니다.', 'cost', 4],
  ['AA', 'ɑː', '크게 벌린 아', '입을 크게 벌리고 목 안쪽에서 "아"를 냅니다.', 'job', 4],
  ['AH', 'ʌ', '짧은 어', '입을 조금만 벌리고 힘을 뺀 채 짧게 "어"를 냅니다. 강세가 없으면 아주 약하게 냅니다.', 'budget', 3],
  ['OW', 'oʊ', '오에서 우로', '"오"에서 시작해 입술을 모으며 "우"로 끝냅니다. "오" 하나로 끝내지 않습니다.', 'postpone', 5],
  ['EY', 'eɪ', '에이', '"에"를 길게 내다가 짧은 "이"로 끝냅니다.', 'delay', 3],
  ['AY', 'aɪ', '아이', '"아"를 길게 내다가 짧은 "이"로 끝냅니다.', 'hire', 2],
  ['AW', 'aʊ', '아우', '입을 크게 벌린 "아"에서 입술을 모으며 "우"로 끝냅니다.', 'account', 3],
  ['OY', 'ɔɪ', '오이', '"오"를 길게 내다가 짧은 "이"로 끝냅니다.', 'join', 2]
];
const vbSoundOf = new Map(VB_SOUND_GUIDE.map(([id, ipa, name, how, ex, rank]) => [id, { id, ipa, name, how, ex, rank }]));
export const vbSound39 = (phone) => vbSoundOf.get(String(phone || '').replace(/\d/, ''));
export const vbSoundIpa = (phone) => (phone === 'AH0' ? 'ə' : phone === 'ER0' ? 'ər' : phone === 'IY0' ? 'i' : (vbSound39(phone) || { ipa: '' }).ipa);

export function vbPronLevel(score) {
  return score >= 90 ? ['great', '정확합니다'] : score >= 75 ? ['good', '잘 들립니다'] : score >= 55 ? ['fair', '조금 더 다듬어 보세요'] : ['low', '다시 연습해 보세요'];
}

/** 문장이나 낱말을 채점용 낱말 목록으로. 사전에 없는 낱말이 하나라도 있으면 null (억지로 채점하지 않는다). */
export function vbPronWords(dict, text) {
  const tokens = String(text || '').toLowerCase().replace(/’/g, "'").match(/[a-zé]+(?:'[a-z]+)*/g) || [];
  if (!dict || !tokens.length || tokens.length > 30 || /\d/.test(text)) return null;
  const words = tokens.map((t) => {
    const [first, ...rest] = String(dict[t] || '').split('|').filter(Boolean).map((x) => x.split(' '));
    return first ? { text: t, phones: first, variants: rest } : null;
  });
  return words.every(Boolean) ? words : null;
}

/**
 * 짧은 낱말 몇 개는 원어민 녹음도 채점기가 낮게 매긴다(사전의 '#hard' 목록, docs/pronunciation.md 참고).
 * 그런 말이 낮게 나오면 틀렸다고 단정하지 않고 unsure 로 표시한다.
 */
export function vbPronUnsure(dict, text, result) {
  const hard = String((dict && dict['#hard']) || '').split('|');
  return result && result.score < 75 && hard.includes(String(text).toLowerCase()) ? { ...result, off: false, unsure: true } : result;
}
const VB_PRON_UNSURE = '짧은 단어라 정확히 채점하기 어렵습니다. 두 소리를 번갈아 들으며 비교해 보세요.';

/** 이 말에서 먼저 신경 쓸 소리 (겹치지 않게 최대 n개) */
export function vbKeySounds(words, n = 3) {
  const seen = new Set();
  return (words || []).flatMap((w) => w.phones).map(vbSound39).filter((s) => s && s.rank >= 4 && !seen.has(s.id) && seen.add(s.id)).sort((a, b) => b.rank - a.rank).slice(0, n);
}

/** 채점 결과에서 고칠 소리 (점수가 낮은 순, 같은 소리는 한 번) */
export function vbWeakSounds(result, n = 3) {
  const seen = new Set();
  return result.words.flatMap((w) => w.phones.map((x) => ({ ...x, word: w.text }))).filter((x) => x.points < 70).sort((a, b) => a.points - b.points)
    .filter((x) => { const k = x.phone.replace(/\d/, ''); return !seen.has(k) && seen.add(k); }).slice(0, n);
}

// ---------------------------------------------------------------- 채점기 상태
const VB_PRON_FLAG = 'vb_pron_ready_v1';
const VB_PRON_MB = 67;
const VB_MEDIA = '../media/';
const vbPron = { phase: 'idle', ratio: 0, dict: null, dictWait: null, worker: null, wait: new Map(), seq: 0, rec: null, open: '', mine: '' };

function vbPronUsable() {
  return typeof Worker === 'function' && typeof WebAssembly === 'object' && Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && Boolean(window.AudioContext || window.webkitAudioContext);
}
const vbPronInstalled = () => { try { return localStorage.getItem(VB_PRON_FLAG) === '1'; } catch (err) { return false; } };
const vbPronReady = () => vbPronUsable() && (vbPron.phase === 'ready' || (vbPronInstalled() && vbPron.phase !== 'error'));

function vbPronDict() {
  if (!vbPron.dictWait) {
    vbPron.dictWait = fetch(`${VB_MEDIA}pron/dict-v1.json`).then((r) => { if (!r.ok) throw new Error('dict'); return r.json(); })
      .then((d) => { vbPron.dict = d; return d; }).catch(() => { vbPron.dictWait = null; return null; });
  }
  return vbPron.dictWait;
}

/** 채점기를 준비한다. 처음이면 모델을 내려받고, 그다음부터는 저장된 것을 쓴다. */
function vbPronWarm() { if (vbPron.phase === 'idle' && vbPronReady()) vbPronLoad(); }

function vbPronLoad(download = false) {
  if (vbPron.phase === 'ready' || vbPron.phase === 'loading') return;
  vbPron.phase = 'loading';
  vbPron.download = download;
  vbPron.ratio = 0;
  vbPronDict();
  try {
    if (!vbPron.worker) {
      vbPron.worker = new Worker(`${VB_MEDIA}pron/worker.js`, { type: 'module' });
      vbPron.worker.onmessage = ({ data }) => vbPronHeard(data);
      vbPron.worker.onerror = () => vbPronHeard({ type: 'error', message: 'worker' });
    }
    vbPron.worker.postMessage({ type: 'load', download });
  } catch (err) { vbPronHeard({ type: 'error', message: 'worker' }); }
}

function vbPronHeard(data) {
  if (data.type === 'progress') {
    vbPron.ratio = data.ratio;
    const bar = document.getElementById('vb-pn-bar');
    const txt = document.getElementById('vb-pn-pct');
    if (bar) bar.style.width = `${Math.round(data.ratio * 100)}%`;
    if (txt) txt.textContent = data.ratio >= 1 ? '준비하고 있습니다' : `${Math.round(data.ratio * 100)}%`;
    return;
  }
  if (data.type === 'ready') {
    const first = !vbPronInstalled();
    vbPron.phase = 'ready';
    try { localStorage.setItem(VB_PRON_FLAG, '1'); } catch (err) { /* 저장 못 해도 이번에는 쓸 수 있다 */ }
    if (first || vbPron.download) render();
    return;
  }
  const job = vbPron.wait.get(data.id);
  if (job) { vbPron.wait.delete(data.id); job(data.type === 'score' ? { result: data.result } : { failed: true }); }
  if (data.type === 'error') {
    vbPron.wait.forEach((f) => f({ failed: true }));
    vbPron.wait.clear();
    if (vbPron.phase !== 'ready') {
      // 브라우저가 저장분을 지웠으면 데이터를 몰래 쓰지 않고 다시 내려받을지 묻는다
      vbPron.phase = data.message === 'missing' ? 'idle' : 'error';
      if (data.message === 'missing') { try { localStorage.removeItem(VB_PRON_FLAG); } catch (err) { /* 무시 */ } }
      if (vbPron.worker) { vbPron.worker.terminate(); vbPron.worker = null; }
      render();
    }
  }
}

function vbPronJudge(pcm, words) {
  vbPronLoad();
  return new Promise((resolve) => {
    if (!vbPron.worker) { resolve({ failed: true }); return; }
    vbPron.seq += 1;
    const id = vbPron.seq;
    vbPron.wait.set(id, resolve);
    vbPron.worker.postMessage({ type: 'score', id, pcm, words }, [pcm.buffer]);
  });
}

// ---------------------------------------------------------------- 녹음
/** 말이 끝나면 스스로 멈춘다. done은 { pcm(16kHz), url } 또는 { none: 'denied' | 'silent' | 'aborted' } */
function vbPronRecord({ long = false, onStart } = {}) {
  let finish = () => {};
  const rec = { stop: () => finish('stop'), abort: () => finish('aborted') };
  let over = '';
  finish = (why) => { over = over || why; };
  rec.done = (async () => {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (err) { return { none: 'denied' }; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    try {
      if (over) return { none: 'aborted' };
      if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
      const rate = ctx.sampleRate;
      const src = ctx.createMediaStreamSource(stream);
      const node = ctx.createScriptProcessor(2048, 1, 1);
      const chunks = [];
      const step = 2048 / rate;
      let floor = 0.02;
      let spoke = 0;
      let quiet = 0;
      let time = 0;
      await new Promise((resolve) => {
        finish = (why) => { over = over || why; resolve(); };
        node.onaudioprocess = (e) => {
          const x = e.inputBuffer.getChannelData(0);
          chunks.push(new Float32Array(x));
          let sq = 0;
          for (let i = 0; i < x.length; i += 1) sq += x[i] * x[i];
          const rms = Math.sqrt(sq / x.length);
          time += step;
          if (!spoke) floor = Math.min(floor, Math.max(rms, 0.0015));
          if (rms > Math.max(floor * 3, 0.008)) { spoke += step; quiet = 0; } else if (spoke) quiet += step;
          if ((spoke > 0.12 && quiet > (long ? 1.2 : 0.7)) || time > (long ? 14 : 5) || (!spoke && time > 4)) finish('end');
        };
        src.connect(node);
        node.connect(ctx.destination);
        if (onStart) onStart();
      });
      node.onaudioprocess = null;
      src.disconnect();
      node.disconnect();
      if (over === 'aborted') return { none: 'aborted' };
      if (spoke < 0.08) return { none: 'silent' };
      const all = new Float32Array(chunks.length * 2048);
      chunks.forEach((c, i) => all.set(c, i * 2048));
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const off = new Off(1, Math.ceil((all.length / rate) * 16000), 16000);
      const buf = off.createBuffer(1, all.length, rate);
      buf.copyToChannel(all, 0);
      const play = off.createBufferSource();
      play.buffer = buf;
      play.connect(off.destination);
      play.start();
      const pcm = new Float32Array((await off.startRendering()).getChannelData(0));
      return { pcm, url: URL.createObjectURL(vbPronWav(pcm, 16000)) };
    } finally {
      stream.getTracks().forEach((t) => t.stop());
      ctx.close().catch(() => {});
    }
  })().catch(() => ({ none: 'silent' }));
  return rec;
}

function vbPronWav(pcm, rate) {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const put = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  put(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Blob([v.buffer], { type: 'audio/wav' });
}

const VB_PRON_SAY = { denied: '마이크 사용을 허용하면 발음을 확인할 수 있습니다.', silent: '말소리가 들리지 않았습니다. 휴대폰을 조금 더 가까이 두고 다시 말해 주세요.', failed: '채점하지 못했습니다. 다시 시도해 주세요.' };

/**
 * 한 번 말하고 채점까지. onState('listen' | 'judge')로 진행을 알리고 결과나 null을 돌려준다.
 * 채점기가 없거나 사전에 없는 말이면 undefined를 돌려주므로 부르는 쪽에서 음성 인식으로 넘어간다.
 */
function vbPronTry(text, onState) {
  if (!vbPronReady()) return undefined;
  if (vbPron.dictWait && vbPron.dict && !vbPronWords(vbPron.dict, text)) return undefined;
  vbPronLoad();
  if (vbPron.rec) vbPron.rec.abort();
  const rec = vbPronRecord({ long: text.split(' ').length > 3, onStart: () => onState('listen') });
  vbPron.rec = rec;
  rec.result = (async () => {
    const heard = await rec.done;
    if (vbPron.rec === rec) vbPron.rec = null;
    if (heard.none) { if (heard.none !== 'aborted') showToast(VB_PRON_SAY[heard.none], 'info'); return null; }
    if (vbPron.mine) URL.revokeObjectURL(vbPron.mine);
    vbPron.mine = heard.url;
    const words = vbPronWords(await vbPronDict(), text);
    if (!words) { showToast(VB_PRON_SAY.failed, 'info'); return null; }
    onState('judge');
    const got = await vbPronJudge(heard.pcm, words);
    if (got.failed) { showToast(VB_PRON_SAY.failed, 'error'); return null; }
    if (!got.result) { showToast(VB_PRON_SAY.silent, 'info'); return null; }
    return vbPronUnsure(vbPron.dict, text, got.result);
  })();
  return rec;
}

function vbPronPlayMine() {
  if (!vbPron.mine) return;
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  const a = vbSharedAudio || new Audio();
  a.onended = null;
  a.onerror = null;
  a.muted = false;
  a.src = vbPron.mine;
  a.playbackRate = 1;
  vbCurrentAudio = a;
  a.play().catch(() => {});
}

// ---------------------------------------------------------------- 화면 조각
const vbPnTone = (points) => (points >= 70 ? 'ok' : points >= 45 ? 'mid' : 'low');

/** 소리별 결과 한 줄. 색만으로 구분하지 않도록 고칠 소리에는 밑줄과 설명을 함께 둔다. */
function vbPnSounds(result) {
  return `<div class="vb-pn-words">${result.words.map((w) => `<div>${result.words.length > 1 ? `<b>${esc(w.text)}</b>` : ''}<span>${w.phones.map((x) => `<button type="button" class="${vbPnTone(x.points)} ${vbPron.open === x.phone ? 'on' : ''}" data-pn="sound" data-id="${x.phone}" aria-label="${esc(vbSoundIpa(x.phone))} ${x.points}점">${esc(vbSoundIpa(x.phone))}</button>`).join('')}</span></div>`).join('')}</div>`;
}

function vbPnHow(s, lead) {
  return `<li><p><b>${esc(s.ipa)}</b><strong>${esc(s.name)}</strong><button type="button" class="vb-wl-speak" data-speak-word="${esc(s.ex)}" data-speak-lang="en-US" aria-label="${esc(s.ex)} 듣기"><i data-lucide="volume-2" class="w-5 h-5"></i><span>${esc(s.ex)}</span></button></p>${lead ? `<em>${esc(lead)}</em>` : ''}<p>${esc(s.how)}</p></li>`;
}

const vbPnLead = (x) => (x.heard === '-' ? `${x.word}: 이 소리가 들리지 않았습니다.` : x.heard ? `${x.word}: ${vbSoundIpa(x.heard)} 소리로 들렸습니다.` : `${x.word}: 소리가 흐리게 들렸습니다.`);

const vbPnBoth = (say) => `<div class="vb-pn-say">${vbPron.mine ? '<button type="button" data-pn="mine"><i data-lucide="play" class="w-5 h-5"></i>내 발음</button>' : ''}${say('<i data-lucide="volume-2" class="w-5 h-5"></i>원어민 발음', 'en-US')}</div>`;

/** 학습 흐름(말하기 단계, 실전 연습)에 붙는 짧은 결과 */
function vbPronBrief(result) {
  if (!result) return '';
  if (result.unsure) return `<div class="vb-pn-brief"><p>${VB_PRON_UNSURE}</p></div>`;
  const weak = vbWeakSounds(result, 1)[0];
  return `<div class="vb-pn-brief ${result.score >= 75 ? 'ok' : ''}"><p><b>${result.score}점</b> ${esc(result.off ? '다른 말로 들렸습니다' : vbPronLevel(result.score)[1])}</p>${weak && !result.off ? `<p>${esc(vbPnLead(weak))} ${esc(vbSound39(weak.phone).how)}</p>` : ''}</div>`;
}

function renderShadowingLab(w) {
  const mode = state.shadowMode || 'word';
  const text = mode === 'sentence' ? (w.exampleEn || w.word) : w.word;
  // 결과는 그 말에 대한 것일 때만 보여 준다 (다음 단어로 넘어가면 지난 결과가 남지 않게)
  const res = state.shadowResult && state.shadowResult.target === text ? state.shadowResult : null;
  // 뜻 보고 말하기: 영어를 가리고 뜻만 보여 준다. 말하고 나면 영어가 나온다.
  const fromMeaning = mode === 'meaning';
  const hidden = fromMeaning && !res;
  const canHear = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ready = vbPronReady();
  if (!vbPron.dict) vbPronDict().then((d) => { if (d && state.studySubMode === 'shadow') render(); });
  vbPronWarm();
  const words = vbPronWords(vbPron.dict, text);
  vbVoiceReady([w.word]);
  if (mode === 'sentence') vbVoiceAhead(text);
  const live = state.shadowListening;
  // 음절과 강세는 발음 사전의 모음 수와 맞을 때만 보여 준다 (file을 fi · le로 나누지 않게)
  const vowels = words && words.length === 1 ? words[0].phones.filter((x) => /\d$/.test(x)) : [];
  const syl = mode !== 'sentence' && Array.isArray(w.syllables) && vowels.length > 1 && w.syllables.length === vowels.length ? w.syllables : [];
  const stress = vowels.findIndex((x) => x.endsWith('1'));
  const modes = [['word', '단어'], ['meaning', '뜻 보고'], ['sentence', '문장']];
  const say = (label, lang, rate) => `<button type="button" data-speak-word="${esc(text)}" data-speak-lang="${lang}" ${rate ? `data-speak-rate="${rate}"` : ''}>${label}</button>`;
  const tips = res && res.pron && !res.pron.off && !res.pron.unsure ? vbWeakSounds(res.pron) : [];
  const picked = vbPron.open && res && res.pron ? vbSound39(vbPron.open) : null;
  const keys = hidden ? [] : vbKeySounds(words);
  return `
    <div class="vb-pn">
      <div class="vb-pn-tabs" role="group" aria-label="연습 방식">${modes.map(([k, label]) => `<button type="button" data-shadow-mode="${k}" aria-pressed="${mode === k}" class="${mode === k ? 'on' : ''}">${label}</button>`).join('')}</div>

      <section class="vb-pn-card">
        ${hidden ? `<p class="vb-pn-ask">뜻을 보고 영어로 말하세요.</p><p class="vb-pn-target ko">${esc(w.meaning)}</p>
          <details><summary>첫 글자 보기</summary><span lang="en">${esc(vbMaskWordHead(w.word))}</span></details>`
    : `<p class="vb-pn-target ${mode === 'sentence' ? 'line' : ''}" lang="en">${esc(text)}</p>
          ${mode !== 'sentence' && w.ipa ? `<p class="vb-pn-ipa">${esc(w.ipa)}</p>` : ''}
          ${syl.length ? `<p class="vb-pn-syl" aria-label="강세">${syl.map((x, i) => `<b class="${i === stress ? 'on' : ''}">${esc(x.toLowerCase())}</b>`).join('<i>·</i>')}</p>` : ''}
          <p class="vb-pn-mean">${esc(mode === 'sentence' ? (w.exampleKo || w.meaning) : w.meaning)}</p>
          <div class="vb-pn-say row">${say('<i data-lucide="volume-2" class="w-5 h-5"></i>듣기', 'en-US')}${say('느리게', 'en-US', '0.65')}${say('영국', 'en-GB')}${say('호주', 'en-AU')}</div>`}
      </section>

      <button id="btn-start-shadow-mic" type="button" class="vb-wh-main vb-pn-mic ${live === 'listen' ? 'live' : ''}" ${live === 'judge' ? 'disabled' : ''}>
        <i data-lucide="${live === 'listen' ? 'square' : 'mic'}" class="w-5 h-5"></i><span>${live === 'judge' ? '채점하고 있습니다' : live === 'listen' ? '듣고 있습니다. 누르면 마칩니다' : live ? '마이크를 켜고 있습니다' : res ? '다시 말하기' : '말하기'}</span></button>

      ${res ? `<section class="vb-pn-card vb-pn-res" aria-live="polite">
        ${res.pron && res.pron.unsure ? `<p class="vb-pn-heard"><strong>녹음했습니다</strong><span>${VB_PRON_UNSURE}</span></p>${vbPnBoth(say)}`
    : res.pron ? `<div class="vb-pn-score"><p><b>${res.pron.score}</b><span>점</span></p><div><strong>${res.pron.off ? '다른 말로 들렸습니다' : esc(vbPronLevel(res.pron.score)[1])}</strong><small>소리마다 정확도를 채점한 평균입니다.</small></div></div>
          ${res.pron.off ? '' : `${vbPnSounds(res.pron)}<p class="vb-pn-note">발음기호를 누르면 소리 내는 법이 나옵니다.</p>`}
          ${picked ? `<ul class="vb-pn-how">${vbPnHow(picked)}</ul>` : ''}
          ${vbPnBoth(say)}`
    : `<p class="vb-pn-heard"><strong>${res.missed.length ? `"${esc(res.spoken)}"로 들렸습니다` : '알아들을 수 있는 발음입니다'}</strong>${res.missed.length ? `<span>다시 연습할 말: <b lang="en">${res.missed.map(esc).join(', ')}</b></span>` : ''}</p>`}
        ${(res.pron ? res.pron.score >= 75 || res.pron.unsure : !res.missed.length) && (mode === 'word' || (fromMeaning && w.exampleEn)) ? `<button type="button" class="vb-wh-second" data-shadow-mode="${mode === 'word' ? 'meaning' : 'sentence'}">${mode === 'word' ? '뜻만 보고 말하기' : '문장으로 말하기'}</button>` : ''}
      </section>` : ''}

      ${!ready && vbPronUsable() ? vbPnInstall() : ''}

      ${tips.length ? `<section class="vb-pn-guide"><h3>고칠 소리</h3><ul class="vb-pn-how">${tips.map((x) => vbPnHow(vbSound39(x.phone), vbPnLead(x))).join('')}</ul></section>`
    : keys.length && !picked ? `<section class="vb-pn-guide"><h3>이 ${mode === 'sentence' ? '문장' : '단어'}의 주요 소리</h3><ul class="vb-pn-how">${keys.map((s) => vbPnHow(s)).join('')}</ul></section>` : ''}

      ${!vbPronUsable() && !canHear ? '<p class="vb-pn-note">이 브라우저는 마이크로 발음을 확인할 수 없습니다. Chrome에서 열어 주세요.</p>' : ''}

      <div class="vb-pn-move"><button id="btn-prev-word" type="button"><i data-lucide="chevron-left" class="w-5 h-5"></i>이전 단어</button><button id="btn-next-word" type="button">다음 단어<i data-lucide="chevron-right" class="w-5 h-5"></i></button></div>
    </div>`;
}

/** 학습 흐름의 말하기 단계에 붙는 한 줄 안내 */
function vbPronOffer() {
  if (!vbPronUsable() || vbPronReady()) return '';
  if (vbPron.phase === 'loading') return `<p class="vb-wh-about">발음 채점 준비 <span id="vb-pn-pct">${Math.round(vbPron.ratio * 100)}%</span></p>`;
  return `<button type="button" class="vb-use-listen" data-pn="get">${vbPron.phase === 'error' ? '다시 내려받기' : `소리별 발음 채점 내려받기 (${VB_PRON_MB}MB)`}</button>`;
}

function vbPnInstall() {
  if (vbPron.phase === 'loading') {
    return `<section class="vb-pn-card vb-pn-get"><h3>발음 채점 준비</h3><div class="vb-pn-prog"><i id="vb-pn-bar" style="width:${Math.round(vbPron.ratio * 100)}%"></i></div><p id="vb-pn-pct">${Math.round(vbPron.ratio * 100)}%</p><p>내려받는 동안에도 듣기와 말하기를 연습할 수 있습니다.</p></section>`;
  }
  return `<section class="vb-pn-card vb-pn-get"><h3>소리별 발음 채점</h3>
    <p>어떤 소리가 정확했고 어떤 소리가 다르게 들렸는지 점수로 알려 줍니다. 처음 한 번 ${VB_PRON_MB}MB를 내려받으므로 와이파이를 권합니다.</p>
    <p>녹음은 이 기기 안에서만 채점하고 어디에도 보내지 않습니다.</p>
    ${vbPron.phase === 'error' ? '<p class="low">내려받지 못했습니다. 인터넷 연결과 저장 공간을 확인해 주세요.</p>' : ''}
    <button type="button" class="vb-wh-second" data-pn="get">${vbPron.phase === 'error' ? '다시 내려받기' : '내려받기'}</button></section>`;
}

function vbPnShowResult() {
  const el = document.querySelector('.vb-pn-res');
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function vbPnStart() {
  if (vbPron.rec) { vbPron.rec.stop(); return; }
  if (state.shadowListening) return;
  const validIds = state.studyListIds.filter((id) => state.words.some((x) => x.id === id));
  const w = state.words.find((x) => x.id === validIds[state.studyIndex]);
  if (!w) return;
  const text = state.shadowMode === 'sentence' ? (w.exampleEn || w.word) : w.word;
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  const set = (v) => { state.shadowListening = v; render(); };
  const rec = vbPronTry(text, set);
  if (rec) {
    vbPron.open = '';
    set('open');
    rec.result.then((pron) => { if (pron) state.shadowResult = { target: text, pron }; set(false); if (pron) vbPnShowResult(); });
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast(vbPronReady() ? '숫자가 들어 있는 문장은 채점하지 않습니다.' : vbPronUsable() ? '발음 채점을 내려받으면 사용할 수 있습니다.' : '이 브라우저는 마이크로 발음을 확인할 수 없습니다.', 'info'); return; }
  const recog = new SR();
  recog.lang = 'en-US';
  recog.interimResults = false;
  recog.maxAlternatives = 5;
  recog.onresult = (ev) => {
    const all = Array.from(ev.results[0]).map((x) => x.transcript || '').map((spoken) => ({ ...scorePronunciationMatch(text, spoken), spoken }));
    const best = all.reduce((a, b) => (b.missed.length < a.missed.length ? b : a), all[0]);
    // 음성 인식은 맞는 낱말로 고쳐 듣기 때문에 점수로 쓰지 않는다. 무엇으로 들렸는지만 알린다.
    state.shadowResult = { target: text, spoken: best.spoken, missed: best.missed };
  };
  recog.onerror = (ev) => { if (ev.error !== 'aborted') showToast(ev.error === 'not-allowed' ? VB_PRON_SAY.denied : VB_PRON_SAY.silent, 'info'); };
  recog.onend = () => { vbPron.rec = null; set(false); };
  vbPron.rec = { stop: () => recog.stop(), abort: () => recog.abort() };
  try { recog.start(); set('listen'); } catch (err) { vbPron.rec = null; set(false); }
}

/** 화면을 떠날 때 마이크를 끈다 */
function vbPronLeave() {
  if (vbPron.rec) vbPron.rec.abort();
  state.shadowListening = false;
}

function vbPnClick(e) {
  const mode = e.target.closest('[data-shadow-mode]');
  if (mode) { vbPronLeave(); vbPron.open = ''; state.shadowMode = mode.dataset.shadowMode; state.shadowResult = null; render(); return true; }
  if (e.target.closest('#btn-start-shadow-mic')) { vbPnStart(); return true; }
  const b = e.target.closest('[data-pn]');
  if (!b) return false;
  if (b.dataset.pn === 'get') { vbPronLoad(true); render(); }
  if (b.dataset.pn === 'mine') vbPronPlayMine();
  if (b.dataset.pn === 'sound') { vbPron.open = vbPron.open === b.dataset.id ? '' : b.dataset.id; render(); }
  return true;
}
