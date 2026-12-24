// 만든 음성을 앱과 같은 채점기로 들어 보고, 원어민 녹음인데도 75점이 안 나오는 말을 dict-v1.json 의 '#hard' 에 적는다.
// 앱은 이 말들이 낮게 나오면 틀렸다고 하지 않는다. 쓰는 법: node --experimental-strip-types scripts/pronunciation/hard.mjs <모델.onnx> <낱말.txt>
// 필요한 것: ffmpeg, npm i --no-save onnxruntime-node
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import ort from 'onnxruntime-node';
import { vbLogProbs, vbPronGrade } from '../../shared/pron-engine.mjs';
import { vbPronWords } from '../../shared/pron-ui.mjs';
import { vbVoiceName } from '../../shared/voice-files.mjs';

const [model, list] = process.argv.slice(2);
const DICT = 'media/pron/dict-v1.json';
const dict = JSON.parse(fs.readFileSync(DICT, 'utf8'));
const session = await ort.InferenceSession.create(model);
const file = new Uint8Array(fs.readFileSync('media/pron/frame-v1.bin'));
const [a, b] = new Uint32Array(file.buffer, 0, 2);
const both = Float32Array.from(new Int16Array(file.buffer, 8, a + b), (v) => v / 32768);
const clips = [both.slice(0, a), both.slice(a)];
const run = async (x) => {
  const { logits } = await session.run({ input_values: new ort.Tensor('float32', x, [1, x.length]) });
  return vbLogProbs(logits.data, logits.dims[1], logits.dims[2]);
};
const hard = new Set(String(dict['#hard'] || '').split('|').filter(Boolean));
for (const text of fs.readFileSync(list, 'utf8').split('\n').map((x) => x.trim()).filter(Boolean)) {
  const words = vbPronWords(dict, text);
  if (!words) continue;
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', `media/audio/v1/${vbVoiceName(text)}.mp3`, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-']);
  const got = await vbPronGrade(new Float32Array(new Uint8Array(raw).buffer), words, clips, run);
  const key = text.toLowerCase();
  if (!got || got.score < 75) { hard.add(key); console.log(text, got ? got.score : '-'); } else hard.delete(key);
}
fs.writeFileSync(DICT, JSON.stringify({ ...dict, '#hard': [...hard].sort().join('|') }));
