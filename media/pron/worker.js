// 발음 채점 작업자: 모델 내려받기(한 번), 추론, 채점을 화면과 다른 스레드에서 한다. 녹음은 이 안에서만 쓰이고 밖으로 나가지 않는다.
import * as ort from './ort.js';
import { vbLogProbs, vbPronGrade } from './pron-engine.js';

const CACHE = 'vb-pron-v1';
const PARTS = [0, 1, 2, 3].map((i) => new URL(`model-v1.part${i}`, import.meta.url).href);
const SIZE = 63029091;
const FRAME = new URL('frame-v1.bin', import.meta.url).href;
let session = null;
let clips = [];

ort.env.wasm.numThreads = 1;
const WASM = new URL('ort-wasm-simd-threaded.wasm', import.meta.url).href;

async function readPart(cache, url, onBytes) {
  const hit = cache && await cache.match(url);
  if (hit) { const buf = new Uint8Array(await hit.arrayBuffer()); onBytes(buf.length); return buf; }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`model ${res.status}`);
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    onBytes(value.length);
  }
  const buf = new Uint8Array(size);
  let at = 0;
  chunks.forEach((c) => { buf.set(c, at); at += c.length; });
  if (cache) await cache.put(url, new Response(buf)).catch(() => {});
  return buf;
}

async function load(download) {
  if (session) return;
  const cache = typeof caches === 'undefined' ? null : await caches.open(CACHE).catch(() => null);
  if (!download && cache && !(await cache.match(PARTS[PARTS.length - 1]))) throw new Error('missing');
  const model = new Uint8Array(SIZE);
  let got = 0;
  let at = 0;
  const tick = (n) => { got += n; postMessage({ type: 'progress', ratio: Math.min(1, got / SIZE) }); };
  for (const url of PARTS) {
    const part = await readPart(cache, url, tick);
    if (at + part.length > SIZE) throw new Error('model size');
    model.set(part, at);
    at += part.length;
  }
  if (at !== SIZE) { if (cache) await caches.delete(CACHE); throw new Error('model size'); }
  ort.env.wasm.wasmBinary = (await readPart(cache, WASM, () => {})).buffer;
  // 앞부분 8바이트는 두 소리의 길이, 뒤는 16kHz 16비트 소리
  const frame = await readPart(cache, FRAME, () => {});
  const [a, b] = new Uint32Array(frame.buffer, 0, 2);
  const pcm = Float32Array.from(new Int16Array(frame.buffer, 8, a + b), (v) => v / 32768);
  clips = [pcm.slice(0, a), pcm.slice(a)];
  session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}

const run = async (x) => {
  const { logits } = await session.run({ input_values: new ort.Tensor('float32', x, [1, x.length]) });
  return vbLogProbs(logits.data, logits.dims[1], logits.dims[2]);
};

let line = Promise.resolve();
onmessage = ({ data }) => {
  line = line.then(async () => {
    try {
      if (data.type === 'load') { await load(data.download); postMessage({ type: 'ready' }); }
      if (data.type === 'score') { if (!session) throw new Error('not ready'); postMessage({ type: 'score', id: data.id, result: await vbPronGrade(data.pcm, data.words, clips, run) }); }
    } catch (err) {
      postMessage({ type: 'error', id: data.id, message: String((err && err.message) || err) });
    }
  });
};
