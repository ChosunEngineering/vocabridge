// 발음 채점 엔진: 음소 인식 모델(HuBERT CTC, Apache-2.0)의 확률로 소리 하나하나를 채점한다. 화면과 상태를 모르는 순수 함수만 둔다.
//  방법: 정답 음소열의 확률을 "그 자리에 다른 소리가 있거나 소리가 빠진" 음소열들과 견준다 (CTC 기반 Goodness of Pronunciation).
//  점수 곡선은 speechocean762(비원어민 문장 녹음, 전문가 채점)로 확인했다. 과정은 docs/pronunciation.md.
//  음소 표기는 CMUdict(ARPAbet)를 따르고, 사전은 data/pron-dict.json 에 있다.

// 모델 출력 순서 그대로 (0~38). 40이 빈칸(blank).
export const VB_PHONES = ['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'B', 'CH', 'D', 'DH', 'EH', 'ER', 'EY', 'F', 'G', 'HH', 'IH', 'IY', 'JH', 'K', 'L', 'M', 'N', 'NG', 'OW', 'OY', 'P', 'R', 'S', 'SH', 'T', 'TH', 'UH', 'UW', 'V', 'W', 'Y', 'Z', 'ZH'];
const VB_BLANK = 40;
const vbPhoneId = new Map(VB_PHONES.map((p, i) => [p, i]));

/** 원어민 사이에서도 갈리거나 약하게 읽어 구별되지 않는 소리. 틀린 것으로 세지 않는다. */
export function vbPhoneTwins(phone) {
  const weak = phone.endsWith('0');
  const always = { AA: ['AO'], AO: ['AA'], T: ['D'] };
  const whenWeak = { AH: ['IH', 'EH', 'UH', 'ER'], IH: ['AH', 'IY', 'EH'], IY: ['IH'], EH: ['IH', 'AH'], ER: ['AH'], UW: ['UH', 'AH'], OW: ['AH'], AE: ['AH', 'EH'] };
  const base = phone.replace(/\d/, '');
  return [...(always[base] || []), ...(weak ? whenWeak[base] || [] : [])];
}

/** 모델이 내놓은 값(T x V)을 프레임마다 로그 확률로 바꾼다 */
export function vbLogProbs(logits, frames, size) {
  const out = new Float64Array(frames * size);
  for (let t = 0; t < frames; t += 1) {
    let max = -Infinity;
    for (let v = 0; v < size; v += 1) max = Math.max(max, logits[t * size + v]);
    let sum = 0;
    for (let v = 0; v < size; v += 1) sum += Math.exp(logits[t * size + v] - max);
    const base = max + Math.log(sum);
    for (let v = 0; v < size; v += 1) out[t * size + v] = logits[t * size + v] - base;
  }
  return { lp: out, frames, size };
}

const vbWithBlanks = (seq) => Array.from({ length: 2 * seq.length + 1 }, (_, i) => (i % 2 ? seq[(i - 1) / 2] : VB_BLANK));

/** 프레임 [from, to)에서 음소열 seq가 나올 로그 확률 (CTC 전방 계산) */
export function vbCtcLog(p, seq, from = 0, to = p.frames) {
  const sym = vbWithBlanks(seq);
  const n = sym.length;
  let a = new Float64Array(n);
  let log = 0;
  for (let t = from; t < to; t += 1) {
    const b = new Float64Array(n);
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      let x;
      if (t === from) x = i < 2 ? 1 : 0;
      else x = a[i] + (i > 0 ? a[i - 1] : 0) + (i > 1 && i % 2 && sym[i] !== sym[i - 2] ? a[i - 2] : 0);
      b[i] = x * Math.exp(p.lp[t * p.size + sym[i]]);
      sum += b[i];
    }
    if (!(sum > 0)) return -1e6;
    for (let i = 0; i < n; i += 1) b[i] /= sum;
    log += Math.log(sum);
    a = b;
  }
  const end = a[n - 1] + (n > 1 ? a[n - 2] : 0);
  return end > 0 ? log + Math.log(end) : -1e6;
}

/** 가장 그럴듯한 정렬. 음소마다 [첫 프레임, 끝 프레임]을 돌려준다. */
export function vbAlign(p, seq) {
  const sym = vbWithBlanks(seq);
  const n = sym.length;
  let d = new Float64Array(n).fill(-Infinity);
  const back = [];
  for (let t = 0; t < p.frames; t += 1) {
    const e = new Float64Array(n);
    const from = new Uint8Array(n);
    for (let i = 0; i < n; i += 1) {
      let best = t ? d[i] : i < 2 ? 0 : -Infinity;
      if (t) {
        if (i > 0 && d[i - 1] > best) { best = d[i - 1]; from[i] = 1; }
        if (i > 1 && i % 2 && sym[i] !== sym[i - 2] && d[i - 2] > best) { best = d[i - 2]; from[i] = 2; }
      }
      e[i] = best + p.lp[t * p.size + sym[i]];
    }
    back.push(from);
    d = e;
  }
  let i = d[n - 1] > d[n - 2] ? n - 1 : n - 2;
  if (!Number.isFinite(d[i])) return null;
  const spans = seq.map(() => [Infinity, -1]);
  for (let t = p.frames - 1; t >= 0; t -= 1) {
    if (i % 2) { const s = spans[(i - 1) / 2]; s[0] = Math.min(s[0], t); s[1] = Math.max(s[1], t); }
    i -= back[t][i];
  }
  return spans;
}

/** 로그 사후확률(0이 완벽)을 0~100점으로 */
const VB_CURVE = [[0, 100], [-0.2, 96], [-0.7, 88], [-1.5, 78], [-3, 60], [-5, 40], [-8, 20], [-12, 5]];
export function vbPhonePoints(gop) {
  if (gop >= 0) return 100;
  for (let i = 1; i < VB_CURVE.length; i += 1) {
    const [x1, y1] = VB_CURVE[i - 1];
    const [x2, y2] = VB_CURVE[i];
    if (gop >= x2) return y2 + ((gop - x2) / (x1 - x2)) * (y1 - y2);
  }
  return 5;
}

const vbLogSum = (xs) => { const m = Math.max(...xs); return m + Math.log(xs.reduce((s, x) => s + Math.exp(x - m), 0)); };

/** 모델이 들은 그대로의 음소열 */
export function vbHeardPhones(p, from = 0, to = p.frames) {
  const out = [];
  let prev = -1;
  for (let t = from; t < to; t += 1) {
    let k = 0;
    for (let v = 1; v < p.size; v += 1) if (p.lp[t * p.size + v] > p.lp[t * p.size + k]) k = v;
    if (k !== prev && k < VB_PHONES.length) out.push(VB_PHONES[k]);
    prev = k;
  }
  return out;
}

function vbPhoneEdit(a, b) {
  let d = Array.from({ length: b.length + 1 }, (_, i) => i);
  a.forEach((x, i) => { const e = [i + 1]; b.forEach((y, j) => { e.push(Math.min(e[j] + 1, d[j + 1] + 1, d[j] + (x === y ? 0 : 1))); }); d = e; });
  return d[b.length];
}

/** 낱말 점수: 평균에 가장 약한 소리를 조금 더 반영한다. 한 소리만 틀려도 다른 말이 되기 때문이다. */
export function vbWordPoints(points) {
  const mean = points.reduce((a, b) => a + b, 0) / points.length;
  return Math.round(mean * 0.7 + Math.min(...points) * 0.3);
}

const vbIds = (phones) => phones.map((x) => vbPhoneId.get(x.replace(/\d/, '')));

/** 정답 발음이 여럿인 낱말은 말한 것에 가장 가까운 쪽으로 채점한다 */
function vbPickVariants(p, words) {
  const picked = words.map((w) => ({ text: w.text, phones: w.phones }));
  words.forEach((w, i) => {
    if (!w.variants || !w.variants.length) return;
    const at = (phones) => vbCtcLog(p, picked.flatMap((x, j) => vbIds(j === i ? phones : x.phones)));
    let best = at(w.phones);
    w.variants.forEach((v) => { const s = at(v); if (s > best) { best = s; picked[i] = { text: w.text, phones: v }; } });
  });
  return picked;
}

/**
 * words: [{ text, phones: ['N', 'AH0', ...], variants?: [[...], ...] }]  variants: 사전에 있는 다른 정답 발음
 * 결과: { score, words: [{ text, score, phones: [{ phone, points, heard }] }], off } 또는 말소리가 없으면 null
 * heard: 다른 소리로 들렸으면 그 음소, 소리가 빠졌으면 '-', 맞으면 ''. off: 아예 다른 말로 들렸는지.
 * left, right: 녹음 앞뒤에 붙인 낱말(vbPronInput 의 frame). 정렬에만 쓰고 결과에서는 뺀다.
 */
export function vbPronScore(p, given, left = [], right = []) {
  const words = vbPickVariants(p, [...left, ...given, ...right]);
  const flat = words.flatMap((w) => w.phones);
  const seq = vbIds(flat);
  if (!seq.length || !vbHeardPhones(p).length) return null;
  const spans = vbAlign(p, seq);
  if (!spans) return { score: 5, words: given.map((w) => ({ text: w.text, score: 5, phones: w.phones.map((phone) => ({ phone, points: 5, heard: '' })) })), off: true };
  let k = 0;
  const all = words.map((w, n) => {
    const at = k;
    const own = seq.slice(at, at + w.phones.length);
    k += own.length;
    if (n < left.length || n >= left.length + given.length) return null;
    const alone = words.length === 1;
    const from = alone ? 0 : Math.max(0, spans[at][0] - 2);
    const to = alone ? p.frames : Math.min(p.frames, spans[k - 1][1] + 3);
    const phones = w.phones.map((phone, i) => {
      const alt = VB_PHONES.map((_, v) => vbCtcLog(p, [...own.slice(0, i), v, ...own.slice(i + 1)], from, to));
      const drop = own.length > 1 ? vbCtcLog(p, [...own.slice(0, i), ...own.slice(i + 1)], from, to) : -1e6;
      const good = [own[i], ...vbPhoneTwins(phone).map((x) => vbPhoneId.get(x))];
      const points = Math.round(vbPhonePoints(vbLogSum(good.map((v) => alt[v])) - vbLogSum([...alt, drop])));
      const best = alt.indexOf(Math.max(...alt));
      const heard = points >= 70 ? '' : drop > alt[best] ? '-' : good.includes(best) ? '' : VB_PHONES[best];
      return { phone, points, heard };
    });
    return { text: w.text, score: vbWordPoints(phones.map((x) => x.points)), phones };
  });
  const out = all.filter(Boolean);
  const mine = out.flatMap((w) => w.phones.map((x) => x.phone));
  const begin = left.reduce((n, w, i) => n + words[i].phones.length, 0);
  const heardAll = vbHeardPhones(p, left.length ? spans[begin - 1][1] + 1 : 0, right.length ? spans[begin + mine.length][0] : p.frames);
  if (!heardAll.length) return null;
  const score = Math.round(out.reduce((s, w) => s + w.score * w.phones.length, 0) / mine.length);
  const plain = mine.map((x) => x.replace(/\d/, ''));
  // 소리 대부분이 어긋나면 소리별 조언은 의미가 없으므로 '다른 말'로 본다
  const lost = out.flatMap((w) => w.phones).filter((x) => x.points < 30).length / mine.length;
  const apart = vbPhoneEdit(plain, heardAll) / Math.max(plain.length, heardAll.length);
  return { score, words: out, off: score < 60 && (apart > 0.7 || (mine.length > 3 && lost >= 0.6)) };
}

/**
 * 녹음을 모델 입력으로: 앞뒤 침묵을 자르고, 여백을 붙이고, 평균 0·분산 1로 맞춘다. 말소리가 없으면 null.
 * 모델은 1초가 안 되는 소리와 완전한 무음에서 자주 헛들어서, 여백을 두고 아주 옅은 잡음을 깐다.
 * frame: 녹음 앞뒤에 붙일 다른 낱말의 소리 [앞, 뒤]. 문장으로 배운 모델이라 낱말 하나만 들려주면 자주 헛듣는다.
 * 잡음은 늘 같은 순서로 만들어 같은 녹음이면 점수도 같다.
 */
export function vbPronInput(pcm, frame = [], rate = 16000) {
  const win = Math.round(rate * 0.02);
  const rms = [];
  for (let i = 0; i + win <= pcm.length; i += win) { let s = 0; for (let j = i; j < i + win; j += 1) s += pcm[j] * pcm[j]; rms.push(Math.sqrt(s / win)); }
  if (rms.length < 8) return null;
  const sorted = [...rms].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)];
  const peak = sorted[Math.floor(sorted.length * 0.98)];
  if (peak < 0.004) return null;
  const cut = Math.min(peak * 0.5, Math.max(floor * 2.5, peak * 0.06));
  const first = rms.findIndex((x) => x > cut);
  let last = rms.length - 1;
  while (last > first && rms[last] <= cut) last -= 1;
  if (first < 0 || last - first < 4) return null;
  const pad = Math.round(rate * 0.2);
  const body = pcm.subarray(Math.max(0, first * win - pad), Math.min(pcm.length, (last + 1) * win + pad));
  const parts = [vbAsLoud(frame[0], body), body, vbAsLoud(frame[1], body)].filter(Boolean);
  const margin = Math.round(rate * 0.2);
  const gap = Math.round(rate * 0.12);
  const x = new Float32Array(parts.reduce((n, a) => n + a.length + gap, 0) - gap + 2 * margin);
  let at = margin;
  parts.forEach((a) => { x.set(a, at); at += a.length + gap; });
  const mean = x.reduce((s, v) => s + v, 0) / x.length;
  const sd = Math.sqrt(x.reduce((s, v) => s + (v - mean) ** 2, 0) / x.length) + 1e-7;
  let seed = 7;
  return x.map((v) => { seed = (seed * 16807) % 2147483647; return (v - mean) / sd + 0.02 * (seed / 2147483647 - 0.5); });
}

/** 앞뒤에 붙일 소리를 녹음과 같은 크기로 */
function vbAsLoud(clip, body) {
  if (!clip) return null;
  const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length) + 1e-7;
  const k = rms(body) / rms(clip);
  return clip.map((v) => v * k);
}

/** 앞뒤에 붙이는 낱말. 소리는 media/pron/frame-v1.bin 에 이 순서로 들어 있다 */
export const VB_PRON_FRAMES = [
  { text: 'department', phones: ['D', 'IH0', 'P', 'AA1', 'R', 'T', 'M', 'AH0', 'N', 'T'], variants: [] },
  { text: 'comply', phones: ['K', 'AH0', 'M', 'P', 'L', 'AY1'], variants: [] }
];

/**
 * 녹음 하나를 채점한다. run(입력) 은 모델을 돌려 확률(vbLogProbs)을 돌려주는 함수, clips 는 VB_PRON_FRAMES 의 소리.
 * 있는 그대로 먼저 듣고, 낱말 하나둘이 낮게 나오면 앞뒤에 다른 낱말을 붙여 한 번 더 들어 나은 쪽을 쓴다.
 */
export async function vbPronGrade(pcm, words, clips, run) {
  const plain = vbPronInput(pcm);
  if (!plain) return null;
  const one = vbPronScore(await run(plain), words);
  if (words.length > 2 || (one && one.score >= 80)) return one;
  const [a, b] = VB_PRON_FRAMES;
  const two = vbPronScore(await run(vbPronInput(pcm, clips)), words, [a], [b]);
  return two && (!one || two.score > one.score) ? two : one;
}
