import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { VB_PHONES, vbLogProbs, VB_PRON_FRAMES, vbPronInput, vbPronScore, vbPhonePoints } from '../../shared/pron-engine.mjs';
import { VB_SOUND_GUIDE, vbKeySounds, vbPronLevel, vbPronUnsure, vbPronWords, vbSoundIpa, vbWeakSounds } from '../../shared/pron-ui.mjs';
import { vbVoiceName } from '../../shared/voice-files.mjs';

const root = process.cwd();
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const dict = JSON.parse(read('media/pron/dict-v1.json'));
const pack = JSON.parse(read('shared/toeic-122p-pack.json'));

/** 음소마다 6칸씩 또렷하게 말한 것처럼 만든 모델 출력 */
function say(phones) {
  const size = 41;
  const frames = [];
  const push = (hot, n) => { for (let i = 0; i < n; i += 1) { const row = new Array(size).fill(0); row[hot] = 12; frames.push(row); } };
  push(40, 5);
  phones.split(' ').forEach((x) => { push(VB_PHONES.indexOf(x), 3); push(40, 3); });
  push(40, 5);
  return vbLogProbs(Float32Array.from(frames.flat()), frames.length, size);
}
const word = (text) => vbPronWords(dict, text);

test('발음 점수: 바르게 말하면 높고, 한 소리만 틀리면 그 소리만 깎이며, 0점과 100점 사이로 나뉜다', () => {
  const good = vbPronScore(say('F AY L'), word('file'));
  assert.ok(good.score >= 95, `정답 ${good.score}`);
  const one = vbPronScore(say('P AY L'), word('file'));
  assert.ok(one.score > 20 && one.score < 80, `한 소리 틀림 ${one.score}`);
  assert.deepEqual(one.words[0].phones.map((x) => x.heard), ['P', '', '']);
  assert.equal(one.off, false);
  const far = vbPronScore(say('G UW D M AO R N IH NG'), word('refund'));
  assert.ok(far.score < 40 && far.off, `다른 말 ${far.score}`);
});

test('발음 점수: 빠뜨린 소리를 짚고, 문장은 낱말별로 채점한다', () => {
  const missed = vbPronScore(say('R IY F AH N'), word('refund'));
  assert.equal(missed.words[0].phones.at(-1).heard, '-');
  const line = vbPronScore(say('F AY L DH AH R IH P AO R T'), word('File the report.'));
  assert.deepEqual(line.words.map((w) => w.text), ['file', 'the', 'report']);
  assert.ok(line.words.every((w) => w.score >= 80), JSON.stringify(line.words.map((w) => w.score)));
});

test('발음 점수: 사전에 발음이 둘인 낱말은 어느 쪽으로 말해도 맞다', () => {
  const [w] = word('either');
  assert.ok(w.variants.length >= 1);
  for (const p of [w.phones, ...w.variants]) assert.ok(vbPronScore(say(p.map((x) => x.replace(/\d/, '')).join(' ')), word('either')).score >= 90, p.join(' '));
});

test('발음 점수: 소리가 어긋날수록 점수가 끊김 없이 낮아진다', () => {
  const list = [0, -0.5, -1, -2, -4, -7, -11].map(vbPhonePoints);
  list.slice(1).forEach((x, i) => assert.ok(x < list[i], list.join(' ')));
  assert.ok(new Set(list.map(Math.round)).size === list.length);
});

test('녹음: 말소리가 없으면 채점하지 않는다', () => {
  assert.equal(vbPronInput(new Float32Array(16000)), null);
});

test('녹음: 낱말 앞뒤에 다른 낱말을 붙여 들어도 가운데 낱말만 채점한다', () => {
  const [a, b] = VB_PRON_FRAMES;
  const flat = (w) => w.phones.map((x) => x.replace(/\d/, '')).join(' ');
  const good = vbPronScore(say(`${flat(a)} F AY L ${flat(b)}`), word('file'), [a], [b]);
  assert.deepEqual(good.words.map((w) => w.text), ['file']);
  assert.ok(good.score >= 90, String(good.score));
  assert.equal(good.off, false);
  const bad = vbPronScore(say(`${flat(a)} P AY L ${flat(b)}`), word('file'), [a], [b]);
  assert.ok(bad.score < good.score);
  assert.equal(vbWeakSounds(bad)[0].phone, 'F');
});

test('채점기가 자주 헛듣는 짧은 말은 낮게 나와도 틀렸다고 하지 않는다', () => {
  assert.ok(dict['#hard'].split('|').includes('inch'));
  assert.equal(vbPronUnsure(dict, 'Inch', { score: 40, words: [], off: true }).unsure, true);
  assert.equal(vbPronUnsure(dict, 'inch', { score: 90, words: [] }).unsure, undefined);
  assert.equal(vbPronUnsure(dict, 'refund', { score: 40, words: [] }).unsure, undefined);
});

test('발음 가이드: 39개 소리에 모두 설명이 있고, 문구는 경어체다', () => {
  assert.deepEqual(VB_SOUND_GUIDE.map((x) => x[0]).sort(), [...VB_PHONES].sort());
  VB_SOUND_GUIDE.forEach(([id, ipa, name, how, ex]) => {
    assert.ok(ipa && name && /니다\./.test(how), id);
    assert.ok(dict[ex] && dict[ex].replace(/\d/g, '').split(/[ |]/).includes(id), `${id}: 예시 ${ex}`);
  });
  assert.deepEqual(vbKeySounds(word('refund')).map((x) => x.id), ['R', 'F', 'IY']);
  assert.equal(vbWeakSounds(vbPronScore(say('P AY L'), word('file')))[0].phone, 'F');
  assert.equal(vbSoundIpa('AH0'), 'ə');
  assert.equal(new Set([95, 80, 60, 20].map((x) => vbPronLevel(x)[1])).size, 4);
});

test('녹음 파일: 단어장의 모든 단어에 음성과 발음 사전이 있다', () => {
  const { names } = JSON.parse(read('media/audio/v1/list.json'));
  const list = new Set(names.match(/.{8}/g));
  const files = new Set(fs.readdirSync(path.join(root, 'media/audio/v1')).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)));
  assert.deepEqual([...list].filter((x) => !files.has(x)), []);
  assert.equal(list.size, files.size);
  assert.ok([...files].every((f) => fs.statSync(path.join(root, `media/audio/v1/${f}.mp3`)).size > 1200), '빈 음성 파일');
  assert.equal(vbVoiceName('Refund.'), vbVoiceName('refund'));
  const rows = Array.isArray(pack) ? pack : pack.words || pack.items || Object.values(pack).find(Array.isArray);
  const heads = rows.map((r) => (Array.isArray(r) ? r[0] : r && r.word)).filter((t) => t && /^[A-Za-z][A-Za-z' .-]*$/.test(t));
  assert.ok(heads.length > 3000, String(heads.length));
  assert.deepEqual(heads.filter((t) => !list.has(vbVoiceName(t))).slice(0, 20), []);
  assert.deepEqual(heads.filter((t) => !vbPronWords(dict, t)).slice(0, 20), []);
});

test('두 앱: 채점기를 불러올 수 있고, 녹음은 밖으로 보내지 않으며, 저장분을 지우지 않는다', () => {
  assert.ok(read('vercel.json').includes("'wasm-unsafe-eval'") && read('netlify.toml').includes("'wasm-unsafe-eval'"));
  assert.ok(!/fetch\([^)]*(pcm|record)/i.test(read('shared/pron-ui.mjs') + read('media/pron/worker.js')));
  for (const app of ['student', 'tutor']) {
    const html = read(`${app}/index.html`);
    assert.equal(html.split('function renderShadowingLab(').length, 2, app);
    assert.ok(html.includes('await vbVoiceUrl(cleanText)'), `${app}: 녹음 파일을 먼저 쓰지 않음`);
    assert.ok(!html.includes('발음 일치율'), app);
    assert.ok(read(`${app}/sw.js`).includes(`k.startsWith('vocabridge-${app}-')`), app);
  }
  const parts = fs.readdirSync(path.join(root, 'media/pron')).filter((f) => f.startsWith('model-v1.part'));
  const size = parts.reduce((n, f) => n + fs.statSync(path.join(root, 'media/pron', f)).size, 0);
  assert.equal(size, Number(read('media/pron/worker.js').match(/SIZE = (\d+)/)[1]));
});
