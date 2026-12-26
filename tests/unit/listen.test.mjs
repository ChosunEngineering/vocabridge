import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VB_LC_PARTS, vbLcClip, vbLcCut, vbLcGaps, vbLcGrade, vbLcLines, vbLcNext, vbLcOrder, vbLcPlain } from '../../shared/listen.mjs';
import { vbPronWords } from '../../shared/pron-ui.mjs';

const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const pack = json('shared/lc-pack.json');
const dict = json('media/pron/dict-v1.json');
const names = new Set(json('media/audio/v1/list.json').names.match(/.{8}/g));
const SIZE = { 1: 4, 2: 3, 3: 4, 4: 4 };

test('듣기 자료: 문항마다 정답 하나와 까닭이 적힌 오답이 있고, 보기와 해석이 겹치지 않는다', () => {
  assert.equal(new Set(pack.items.map((x) => x.id)).size, pack.items.length);
  for (const it of pack.items) {
    assert.ok(it.tip && /다\.$/.test(it.tip), `${it.id} 요령`);
    assert.equal(it.asks.length, it.part < 3 ? 1 : 3, it.id);
    for (const a of it.asks) {
      assert.equal(a.opts.length, SIZE[it.part], it.id);
      assert.equal(new Set(a.opts.map((o) => vbLcPlain(o.t).toLowerCase())).size, a.opts.length, it.id);
      a.opts.forEach((o, i) => { assert.ok(o.t && /[가-힣]/.test(o.ko), `${it.id} ${i}`); if (it.part < 3) assert.equal(Boolean(o.why), i > 0, `${it.id} ${i} 까닭`); });
      if (it.part > 2) assert.ok(a.q && /[가-힣]/.test(a.ko) && /다\.$/.test(a.why), it.id);
    }
    (it.lines || []).forEach((l) => assert.ok(/[가-힣]/.test(l.ko), it.id));
    if (it.part === 1) assert.ok(it.credit && fs.existsSync(`media/lc/${it.img}`), `${it.id} 사진과 출처`);
  }
  assert.deepEqual(pack.sets.flatMap((s) => s.items).sort(), pack.items.map((x) => x.id).sort());
  assert.ok(pack.sets.every((s) => VB_LC_PARTS[s.part - 1] && s.items.every((id) => id.startsWith(`p${s.part}-`))));
});

test('듣기 자료: 화면에서 듣는 모든 문장에 녹음이 있고, 다른 글이 같은 파일을 쓰지 않는다', () => {
  const used = new Map();
  const add = (v, t) => {
    const n = vbLcClip(v, t);
    assert.ok(names.has(n), `${v}: ${t}`);
    const key = `${v}|${vbLcPlain(t)}`;
    assert.equal(used.get(n) || key, key);
    used.set(n, key);
  };
  for (const it of pack.items) {
    (it.lines || []).forEach((l) => add(l.v, l.t));
    if (it.part < 3) it.asks[0].opts.forEach((o, i) => { add(it.optVoice, o.t); add(it.optVoice, 'ABCD'[i]); });
  }
});

test('듣기 자료: 받아쓸 말이 있고, 따라 말할 문장은 발음 채점이 되며, 단어장 단어로 썼다', () => {
  const vocab = new Set();
  for (const f of ['toeic-122p-pack', 'toeic-pdf-pack', 'grammar-wordbook-pack']) {
    const d = json(`student/data/${f}.json`);
    (Array.isArray(d) ? d : Object.values(d).find(Array.isArray)).forEach((w) => vocab.add(String((w && (w.word || w[0])) || '').toLowerCase()));
  }
  for (const it of pack.items) {
    const lines = vbLcLines(it);
    assert.ok(lines.length >= 1 && lines.length <= 3, `${it.id}: 받아쓰기 ${lines.length}문장`);
    const gaps = lines.flatMap((l) => vbLcGaps(l.t));
    assert.ok(gaps.length >= 2 && gaps.length <= 7, `${it.id}: 빈칸 ${gaps.length}개`);
    lines.forEach((l) => { assert.ok(vbLcGaps(l.t).length, l.t); assert.ok(vbPronWords(dict, vbLcPlain(l.t)), `발음 사전: ${l.t}`); });
    assert.ok(it.words.length && it.words.every((w) => vocab.has(w)), `${it.id}: ${it.words.filter((w) => !vocab.has(w))}`);
  }
});

test('받아쓰기 채점: 대소문자·문장부호·줄임말은 맞고, 철자 실수와 다른 낱말을 가른다', () => {
  assert.equal(vbLcGrade('revised', ' Revised.', dict), 'ok');
  assert.equal(vbLcGrade("haven't", 'have not', dict), 'ok');
  assert.equal(vbLcGrade("I'll", 'i’ll', dict), 'ok');
  assert.equal(vbLcGrade('committee', 'comittee', dict), 'typo');
  assert.equal(vbLcGrade('delayed', 'delaid', dict), 'miss');
  assert.equal(vbLcGrade('confirmed', 'confirm', dict), 'miss');
  assert.equal(vbLcGrade('order', 'older', dict), 'miss');
  assert.equal(vbLcGrade('week', '', dict), 'miss');
});

test('문장 나누기와 보기 섞기, 다음 회차', () => {
  assert.deepEqual(vbLcCut('Is it [due], too?'), [['Is it ', false], ['due', true], [', too?', false]]);
  assert.equal(vbLcCut('Is it [due], too?').map((x) => x[0]).join(''), vbLcPlain('Is it [due], too?'));
  assert.deepEqual(vbLcOrder(4, () => 0.5).sort(), [0, 1, 2, 3]);
  const first = vbLcNext(pack, {});
  assert.equal(first.part, 2);
  assert.notEqual(vbLcNext(pack, Object.fromEntries(first.items.map((id) => [id, 1]))).id, first.id);
  assert.equal(vbLcNext(pack, Object.fromEntries(pack.items.map((x) => [x.id, 1]))), null);
});

test('듣기 기록은 기기에만 두고, 계정을 바꾸면 비운다', () => {
  const html = fs.readFileSync('student/index.html', 'utf8');
  const role = fs.readFileSync('shared/login-role.mjs', 'utf8');
  for (const k of ['listenDone', 'listenMiss', 'listenAt']) {
    assert.ok(role.includes(`${k}: () => ({})`) && role.includes(`'${k}'`), k);
    assert.ok(html.includes(`${k}: state.${k}`), k);
  }
  assert.ok(!/fetch\([^)]*(listenDone|listenMiss)/.test(html));
  assert.ok(fs.readFileSync('student/sw.js', 'utf8').includes('./data/lc-pack.json'));
});
