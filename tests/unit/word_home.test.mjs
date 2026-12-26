// 학생 단어 탭: 주제별 기본·관용표현·심화, 단어 가족, 전치사, 실전 연습
import test from 'node:test';
import './word_data_links.test.mjs'; // 자료에 메모·중복이 섞이지 않는지. 이 파일과 함께 돈다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VB_SET_SIZE, VB_WORD_TOPICS, vbHeardWords, vbNetBuild, vbNetKey, vbNetOf, vbNetPhrase, vbNetPrepOf, vbSets, vbUseTasks } from '../../shared/word-home.mjs';
import { studentSummaries } from '../../shared/report-ui.mjs';
import { vbGrowCards, vbLearnAnswer, vbLearnRestart, vbLearnRestore, vbLearnSnap, vbLearnStart, vbLearnStepBack, vbSayable } from '../../shared/word-learn.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const net = JSON.parse(read('shared/word-net.json'));
const pack = JSON.parse(read('shared/toeic-122p-pack.json')).words;
const ix = vbNetBuild(pack, net);
const topics = ix.units.filter((u) => u.group === 'topic');
const wordOf = (text) => ix.byKey.get(vbNetKey(text))[0];

test('단어장의 20개 주제가 순서대로 있고 기본 단어가 비어 있지 않다', () => {
  assert.deepEqual(topics.map((u) => u.id), VB_WORD_TOPICS.map((t) => t[0]));
  topics.forEach((u) => { assert.equal(u.tabs[0].tab, 'base'); assert.ok(u.tabs[0].bundles.length > 10, u.name); });
});

test('단어장의 모든 단어를 단어 탭 어딘가에서 배울 수 있다', () => {
  const reach = new Set(ix.units.flatMap((u) => u.tabs.flatMap((t) => t.bundles.flatMap((b) => b.items.map((w) => w.id)))));
  // 같은 단어·표현(관사와 be 차이 포함)은 한 곳에만 두므로 글자 기준으로 본다
  const spot = (w) => ix.groupKey(w.word).replace(/^be /, '').replace(/\b(a|an|the) /g, '');
  const spots = new Set(pack.filter((w) => reach.has(w.id)).map(spot));
  assert.deepEqual(pack.filter((w) => !/ vs\. /.test(w.word) && !spots.has(spot(w))).map((w) => w.word), []);
});

test('심화 단어는 한 곳에만 있고 단어장 단어와 겹치지 않는다', () => {
  const ids = Object.values(net.topics).flat();
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => !id.startsWith('tp-')));
});

test('한 단어는 단어 가족 하나에만 속하고, 가족은 한 묶음으로 나온다', () => {
  const all = net.families.flat();
  assert.equal(new Set(all).size, all.length);
  assert.ok(net.families.every((f) => f.length > 1));
  topics.forEach((u) => u.tabs.forEach((t) => assert.equal(new Set(t.bundles.map((b) => b.key)).size, t.bundles.length)));
  const n = vbNetOf(ix, wordOf('respond'));
  assert.ok(n.family.some((w) => w.word === 'response'));
});

test('전치사 표현은 뜻이 있고 전치사 하나에 정리된다', () => {
  assert.equal(vbNetPhrase('honor', 'in ~ of'), 'in honor of');
  assert.equal(vbNetPhrase('respond', 'to'), 'respond to');
  Object.entries(net.preps).forEach(([head, list]) => list.forEach(([form, mean]) => {
    assert.ok(/[가-힣]/.test(mean), `${head} ${form}`);
    assert.ok(vbNetPrepOf(form), `${head} ${form}`);
  }));
});

test('한 번에 20개씩, 끝에 몇 개만 남으면 앞 세트와 고르게 나눈다', () => {
  const sizes = (n) => vbSets(Array.from({ length: n }, (_, i) => i)).map((s) => s.length);
  assert.equal(VB_SET_SIZE, 20);
  assert.deepEqual(sizes(40), [20, 20]);
  assert.deepEqual(sizes(41), [20, 11, 10]);
  assert.deepEqual(sizes(45), [20, 20, 5]);
  assert.deepEqual(sizes(3), [3]);
  topics.forEach((u) => u.tabs.forEach((t) => assert.equal(vbSets(t.bundles).flat().length, t.bundles.length)));
});

const five = () => topics[0].tabs[0].bundles.slice(0, 5);

test('익히기 → 뜻 → 영어 → 말하기 차례로, 단계마다 모든 단어를 지나간다', () => {
  const run = vbLearnStart(five(), () => 0);
  const seen = [];
  let last = null;
  while (run.phase < 4) {
    const i = run.q[0];
    assert.notEqual(i, last, '같은 단어가 잇따라 나오지 않는다');
    last = i;
    seen.push(run.phase);
    vbLearnAnswer(run, true);
  }
  assert.deepEqual(seen, [0, 1, 2, 3].flatMap((p) => Array(5).fill(p)));
  assert.ok(run.items.every((x) => x.step === 4 && !x.aside));
});

test('막힌 단어는 다른 단어 뒤에 한 번 더 나오고, 또 막히면 붙잡지 않는다', () => {
  const run = vbLearnStart(five(), () => 1);
  assert.equal(run.phase, 1);
  const stuck = run.q[0];
  vbLearnAnswer(run, false);
  assert.equal(run.q[run.q.length - 1], stuck);
  while (run.q[0] !== stuck) vbLearnAnswer(run, true);
  const it = vbLearnAnswer(run, false);
  assert.ok(it.aside);
  while (run.phase < 4) { assert.notEqual(run.q[0], stuck); vbLearnAnswer(run, true); }
  assert.equal(run.items.filter((x) => x.step === 4).length, 4);
});

test('중간에 그만둔 단어는 마친 단계 다음부터 이어 간다', () => {
  const [a, b, c] = five();
  const run = vbLearnStart([a, b, c], (x) => (x === a ? 3 : x === b ? 1 : 0));
  assert.deepEqual([run.phase, run.size], [0, 1]);
  vbLearnAnswer(run, true);
  assert.deepEqual([run.phase, run.size], [1, 2]);
});

test('표현 확장은 파생어·전치사를 모두 지난 뒤 관용표현으로 간다', () => {
  const cards = vbGrowCards(ix, topics[0].tabs[0].bundles.slice(0, 20));
  const parts = cards.map((c) => c.part);
  assert.ok(parts.includes('form') && parts.includes('expr'));
  assert.equal(parts.lastIndexOf('form') + 1, parts.indexOf('expr'));
  assert.ok(cards.every((c) => c.count > 0));
});

test('음성으로 견줄 수 있는 말만 마이크를 쓴다', () => {
  assert.ok(vbSayable('job opening') && vbSayable('top-of-the-line'));
  assert.ok(!vbSayable('prompt + 명사') && !vbSayable('A / B'));
});

test('실전 연습은 빈칸·말하기·쓰기를 섞고, 빈칸 답이 문제에 드러나지 않는다', () => {
  topics.forEach((u) => vbSets(u.tabs[0].bundles).forEach((set) => {
    const tasks = vbUseTasks(ix, set);
    assert.equal(tasks.length, set.length);
    tasks.filter((t) => t.kind === 'blank').forEach((t) => {
      assert.ok(t.answer && t.mean, t.full);
      assert.equal(vbNetKey(`${t.before}${t.answer}${t.after}`), vbNetKey(t.full));
      if (t.answer.length > 2) assert.notEqual(t.hint, t.answer);
    });
  }));
});

test('말한 문장에서 목표 낱말을 하나씩 찾는다', () => {
  assert.deepEqual(vbHeardWords('respond to', 'I will respond quickly').map((x) => x.hit), [true, false]);
  assert.deepEqual(vbHeardWords('Respond to', 'respond to').map((x) => x.hit), [true, true]);
});

test('단어장 자료: 번호와 개수는 그대로, 뜻이 비거나 (2)가 붙은 단어는 없다', () => {
  assert.equal(pack.length, 4346);
  assert.equal(new Set(pack.map((w) => w.id)).size, 4346);
  assert.deepEqual(pack.filter((w) => !String(w.meaning || '').trim()).map((w) => w.id), []);
  assert.deepEqual(pack.filter((w) => /\(2\)\s*$/.test(w.word)).map((w) => w.id), []);
});

test('연결 자료는 학생 앱에만 싣고, 시험은 접힌 상자 안에서 원할 때만 연다', () => {
  assert.equal(read('student/data/word-net.json'), read('shared/word-net.json'));
  assert.ok(!fs.existsSync(path.join(root, 'tutor/data/word-net.json')));
  assert.ok(read('student/sw.js').includes('word-net.json'));
  assert.match(read('shared/today-ui.mjs'), /<details class="u-card u-fold">\s*<summary>혼자 시험 보기/);
  assert.match(read('shared/word-home.mjs'), /시험으로 확인하기 \(선택\)/);
});

test('자율 학습 기록은 선생님에게 가지 않고, 선생님이 낸 시험의 결과만 보여 준다', () => {
  ['student/index.html', 'tutor/index.html'].forEach((f) => {
    const html = read(f);
    assert.ok(!html.includes('buildStudentReport'), f);
    assert.match(html, /report: null, \/\/ 자율 학습 기록/);
    ['자꾸 잊는 단어</span><b>${rep', '복습 밀린 단어'].forEach((t) => assert.ok(!html.includes(t), t));
  });
  assert.match(read('student/index.html'), /if \(ex\.isSelfPractice\) \{\s+record\.deliveryState = 'self';/);
  const s = studentSummaries([{ id: 'r', studentName: '가', score: 90, details: [], report: { vocab: { leeches: 9 }, grammar: { units: [{ u: 'g01', n: 9, c: 1 }] } } }], [], [{ id: 's', name: '가' }])[0];
  assert.equal(s.report, undefined);
  assert.deepEqual(s.gAcc, {});
});

test('말해보기에는 영어를 가리고 뜻만 보는 단계가 두 앱에 모두 있다', () => {
  ['student/index.html', 'tutor/index.html'].forEach((f) => assert.ok(read(f).includes('뜻 보고 말하기'), f));
});

test('같은 단어나 표현이 두 단원에 나오지 않는다', () => {
  const keys = ix.units.flatMap((u) => u.tabs.flatMap((x) => x.bundles.map((b) => b.key.replace(/^be /, '').replace(/\b(a|an|the) /g, ''))));
  assert.equal(new Set(keys).size, keys.length);
});

/** 앱에 실린 모든 단어: 단어장, 문법 교재, PDF 팩, 화면 파일에 든 단어 */
const allWords = (app) => {
  const html = read(`${app}/index.html`);
  const inline = JSON.parse(html.match(/const EXTRA_VOCAB_COMPACT = (\[\[.*\]);?\n/)[1]);
  const at = html.indexOf('const INITIAL_WORDS = [');
  const first = [...html.slice(at, html.indexOf('\n    ];', at)).matchAll(/id: '(w\d+)', word: '((?:[^'\\]|\\.)*)'[\s\S]*?meaning: '((?:[^'\\]|\\.)*)'/g)].map((m) => [m[1], m[2], m[3]]);
  assert.equal(first.length, 40);
  return [
    ...first,
    ...inline.map((r, i) => r && r[0] && [`wx-${i + 1}`, r[0], r[5]]).filter(Boolean),
    ...JSON.parse(read(`${app}/data/toeic-pdf-pack.json`)).map((r, i) => r && r[0] && [`pdf-${i + 1}`, r[0], r[5]]).filter(Boolean),
    ...JSON.parse(read(`${app}/data/grammar-wordbook-pack.json`)).words.map((w) => [w.id, w.word, w.meaning]),
    ...pack.map((w) => [w.id, w.word, w.meaning])
  ];
};

test('모든 단어의 뜻이 한 가지 표기 규칙을 따른다', () => {
  const list = allWords('student');
  assert.deepEqual(list, allWords('tutor'));
  assert.ok(list.length > 11300);
  const one = new Map();
  list.forEach(([id, word, meaning]) => {
    const at = `${id} ${word}: ${meaning}`;
    assert.match(meaning, /[가-힣]/, at);
    // 번호, 품사 약어, 등호, 세미콜론, 말줄임, 가운뎃점을 쓰지 않는다. 뜻갈래는 ' / ', 같은 갈래는 ', '
    assert.doesNotMatch(meaning, /[①-⑳=;·→…]|\b(n|v|a|ad|adj|adv)[.)]|\s,|,[^\s\d]|\S\/|\/\S| {2}|[,/]$/, at);
    assert.equal((meaning.match(/\(/g) || []).length, (meaning.match(/\)/g) || []).length, at);
    const k = vbNetKey(word);
    if (one.has(k)) assert.equal(meaning, one.get(k), `${at} (같은 단어의 뜻이 서로 다름)`);
    one.set(k, meaning);
  });
});

test('연결 자료의 단어는 모두 앱에 있는 단어이고, 뜻 표기도 같은 규칙이다', () => {
  const keys = new Set(allWords('student').map((x) => vbNetKey(x[1])));
  assert.deepEqual(net.families.flat().filter((k) => !keys.has(k)), []);
  assert.ok(net.confuse.length >= 50 && net.confuse.every((c) => c.length === 4 && c.every(Boolean)));
  Object.values(net.preps).flat().forEach(([form, mean]) => assert.doesNotMatch(mean, /[·;=]/, `${form} ${mean}`));
});

test('이전 단어로 되돌리고, 이전 단계와 처음부터 다시 할 수 있다', () => {
  const run = vbLearnStart(five(), () => 0);
  const first = run.q[0];
  const snap = vbLearnSnap(run);
  vbLearnAnswer(run, true);
  assert.notEqual(run.q[0], first);
  vbLearnRestore(run, snap);
  assert.deepEqual([run.q[0], run.passed, run.items[first].step], [first, 0, 0]);
  while (run.phase < 2) vbLearnAnswer(run, true);
  vbLearnAnswer(run, true);
  vbLearnStepBack(run);
  assert.deepEqual([run.phase, run.size, run.passed], [1, 5, 0]);
  const stuck = run.q[0];
  vbLearnAnswer(run, false);
  while (!run.items[stuck].aside) vbLearnAnswer(run, run.q[0] !== stuck);
  vbLearnRestart(run);
  assert.deepEqual([run.phase, run.size], [0, 5]);
  assert.ok(run.items.every((x) => x.step === 0 && !x.aside));
});
