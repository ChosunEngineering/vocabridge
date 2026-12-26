// 단어장 자료에 메모·깨진 줄이 섞이지 않고, 단어를 눌렀을 때 같은 단어가 되풀이되지 않는지
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vbFindSmartConfusables, vbGroupWordFamilyByPos, vbPhraseCore, vbRelatedWords, vbSplitUsage, vbUniqueWords, vbWordKey } from '../../shared/vocab-forms.mjs';
import { vbNetBuild, vbNetKey, vbNetOf } from '../../shared/word-home.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const html = { student: read('student/index.html'), tutor: read('tutor/index.html') };
const net = JSON.parse(read('shared/word-net.json'));
const pack = JSON.parse(read('shared/toeic-122p-pack.json')).words;
const book = JSON.parse(read('student/data/grammar-wordbook-pack.json')).words;
const row = (prefix) => (r, i) => (r && r[0] ? { id: `${prefix}${i + 1}`, word: String(r[0]).trim(), meaning: r[5] || '', prepositions: String(r[6] || '').split('|').map((x) => x.trim()).filter(Boolean), grammar: r[7] || '', exampleEn: r[8] || '', exampleKo: r[9] || '', synonyms: [] } : null);
const inline = JSON.parse(html.student.match(/const EXTRA_VOCAB_COMPACT = (\[\[.*\]);?\n/)[1]).map(row('wx-')).filter(Boolean);
const pdf = JSON.parse(read('student/data/toeic-pdf-pack.json')).map(row('pdf-')).filter(Boolean);
const firstAt = html.student.indexOf('const INITIAL_WORDS = [') + 'const INITIAL_WORDS = '.length;
const first = new Function(`return ${html.student.slice(firstAt, html.student.indexOf('\n    ];', firstAt))}\n]`)();
const words = [...first, ...inline, ...pdf, ...book, ...pack];
const HANGUL = /[가-힣]/;

test('단어 칸과 뜻 칸에 문법 메모나 비교 줄이 들어 있지 않다', () => {
  const memo = /가산\s*명사|불가산|타동사|자동사|관사\s*X|아님!/;
  const bad = words.filter((w) => /\s:\s|=/.test(w.word) || /\s:\s|=/.test(w.meaning) || memo.test(w.word) || memo.test(w.meaning) || !HANGUL.test(w.meaning));
  assert.deepEqual(bad.map((w) => `${w.id} ${w.word} | ${w.meaning}`), []);
  const access = pack.find((w) => w.id === 'tp-v0083');
  assert.equal(access.word, 'access');
  assert.match(access.grammar, /approach/); // 비교 메모는 버리지 않고 쓰임 칸에 둔다
});

test('예문 칸에는 영어 예문과 해석만 있다 (문법 메모, 번호, 고르기 문제 표시 없음)', () => {
  const bad = [];
  words.forEach((w) => [[w.exampleEn || '', w.exampleKo || ''], ...(w.moreExamples || [])].forEach(([en, ko]) => {
    const why = HANGUL.test(en) ? '영어 칸에 한글' : /[[\]=→*]|->|(^|\s)\d\)|\bto ?V\b|~$|!!/.test(en) ? '영어 칸에 메모 표시'
      : /가산\s*명사|타동사|자동사|아님!|!!|→|->|=|\*|(^|\s)\d\)/.test(ko) ? '해석 칸에 메모' : ko && !HANGUL.test(ko) ? '해석 칸에 한글이 없음' : ko && !en ? '해석만 있음' : '';
    if (why) bad.push(`${w.id} ${w.word}: ${why} | ${en} | ${ko}`);
  }));
  assert.deepEqual(bad, []);
});

test('함께 쓰는 표현은 한 번씩만 있고 괄호가 닫혀 있다', () => {
  const bad = [];
  words.forEach((w) => {
    const list = w.prepositions || [];
    const names = list.map((p) => vbWordKey(p).replace(/\([^)]*\)/g, '').replace(/[^a-z]/g, '') || p);
    if (new Set(names).size !== names.length) bad.push(`${w.id} ${w.word}: ${list.join(' | ')}`);
    list.forEach((p) => { if ((p.match(/\(/g) || []).length !== (p.match(/\)/g) || []).length || /\/\/|!!|\[/.test(p)) bad.push(`${w.id} ${w.word}: ${p}`); });
  });
  assert.deepEqual(bad, []);
});

test('두 앱의 내장 단어와 자료가 같다', () => {
  const of = (h) => h.match(/const EXTRA_VOCAB_COMPACT = (\[\[.*\]);?\n/)[1];
  assert.equal(of(html.student), of(html.tutor));
  assert.equal(read('student/data/toeic-pdf-pack.json'), read('tutor/data/toeic-pdf-pack.json'));
});

const ix = vbNetBuild(words, net);
const familyOf = (k) => (ix.famOf.has(k) ? net.families[ix.famOf.get(k)] : []);
const uniq = [...new Map(words.map((w) => [vbWordKey(w.word), w])).values()];
const sample = [...new Set([...uniq.filter((w, i) => i % 29 === 0), ...['access', 'comply', 'itinerary', 'revenue', 'mandatory', 'assemble', 'adjacent', 'eligible', 'eligible for', 'economic'].map((t) => ix.byKey.get(t)[0])])];

for (const [name, opts] of [['학생', { familyOf }], ['선생님', {}]]) {
  test(`${name} 앱: 관련 단어와 헷갈리는 단어에 자기 자신이나 같은 단어가 되풀이되지 않는다`, () => {
    sample.forEach((w) => {
      const family = vbRelatedWords(w, words, { limit: 4, ...opts });
      const confs = vbUniqueWords(vbFindSmartConfusables(w, words, 8).map((x) => x.wordObj), [vbWordKey(w.word), ...family.map((x) => vbWordKey(x.word))]);
      const keys = [w, ...family, ...confs].map((x) => vbWordKey(x.word));
      assert.equal(new Set(keys).size, keys.length, keys.join(', '));
    });
  });
}

test('앞부분만 같은 다른 단어는 관련 단어로 나오지 않는다', () => {
  const kin = (a) => vbGroupWordFamilyByPos({ id: '-', word: a }, words, 30).all.map((w) => vbWordKey(w.word));
  [['account', 'accountable'], ['status', 'statue'], ['candidate', 'candid'], ['emerge', 'emergency'], ['experience', 'experiment'], ['community', 'communicate'], ['general', 'generate'], ['respond', 'responsible'], ['invest', 'investigate'], ['suit', 'suite']]
    .forEach(([a, b]) => { assert.ok(!kin(a).includes(b), `${a} → ${b}`); assert.ok(!kin(b).includes(a), `${b} → ${a}`); });
  assert.ok(kin('comply').includes('compliance'));
  assert.ok(kin('apply').includes('application'));
});

test('단어 연결망에서 한 단어는 한 칸에 한 번만 나온다', () => {
  ix.byKey.forEach((list, key) => {
    const n = vbNetOf(ix, list[0]);
    const all = [key, ...n.family.map((x) => vbNetKey(x.word)), ...n.exprs.map((x) => vbNetKey(x.word)), ...n.synonyms.map((x) => vbNetKey(x.word)), ...n.confuse.map((x) => vbNetKey(x.word))];
    assert.equal(new Set(all).size, all.length, all.join(', '));
  });
});

test('표현 칸의 쓰임 메모와 다른 말은 제 칸으로 나누고 같은 표현은 하나로 합친다', () => {
  assert.deepEqual(vbSplitUsage({ prepositions: ['= turn in', '명사로도 쓴다', 'refrain from', 'refrain from + 명사 (~을 자제하다)'] }), { exprs: ['refrain from + 명사 (~을 자제하다)'], same: ['turn in'], notes: ['명사로도 쓴다'] });
  assert.equal(vbPhraseCore('be eligible for + 명사 (혜택)'), vbPhraseCore('eligible for'));
});

// ---------------------------------------------------------------- 시험에 실려 온 옛 단어
for (const app of ['student', 'tutor']) {
  test(`${app}: 옛 시험에 실려 온 단어가 단어장의 고친 뜻을 가리지 않는다`, async () => {
    const h = html[app];
    const cut = (from, to) => { const a = h.indexOf(from); const b = h.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return h.slice(a, b); };
    const src = cut('    const vbExamWordIds = new Set();', '    function rebuildWordIndexes() {') + cut('    let vbToeic122PackLoaded = false;', "    if (typeof window !== 'undefined' && typeof fetch === 'function') {");
    const state = { words: [{ id: 'w1', word: 'comply', meaning: '준수하다' }], deletedWordIds: ['tp-v0001'], editedWords: {} };
    const map = new Map();
    const index = () => { map.clear(); state.words.forEach((w) => map.set(w.id, w)); };
    const api = new Function('state', 'wordByIdMap', 'BASE_WORDS', 'BASE_WORD_IDS', 'DIFF_LIST', 'TOEIC122_CATEGORY', 'deriveSyllablesFromIPA', 'deriveCefrLevel', 'rebuildWordIndexes', 'render', 'fetch', `${src}\nreturn { vbAddExamWord, load: loadToeic122Pack };`)(
      state, map, [], new Set(), ['필수', '빈출', '고난도'], '토익 영단어 122p', () => ({ syllables: [], stressIdx: 0, accentTip: '' }), () => 'B1', index, () => {}, async () => ({ ok: true, json: async () => ({ words: pack }) }));
    api.vbAddExamWord({ id: 'tp-v0083', word: 'access : an approach', meaning: '불가산 : 가산명사' });
    api.vbAddExamWord({ id: 'tp-v0001', word: 'cover letter', meaning: '자기소개서' }); // 지운 단어라도 시험에 나오면 남긴다
    api.vbAddExamWord({ id: 'w-mine-1', word: 'homework', meaning: '숙제' }); // 선생님이 직접 넣은 단어
    index();
    await api.load();
    const access = state.words.filter((w) => w.id === 'tp-v0083');
    assert.equal(access.length, 1);
    assert.equal(access[0].word, 'access');
    assert.equal(state.words.filter((w) => /access : /.test(w.word)).length, 0);
    assert.equal(state.words.filter((w) => w.id === 'tp-v0001').length, 1);
    assert.equal(state.words.filter((w) => w.id === 'w-mine-1').length, 1);
    assert.equal(new Set(state.words.map((w) => w.id)).size, state.words.length);
  });

  test(`${app}: 시험에서 온 단어는 모두 같은 길(vbAddExamWord)로 들어온다`, () => {
    // 남은 두 곳 = vbAddExamWord 자신, 선생님이 단어를 직접 추가하는 창
    assert.equal(html[app].match(/state\.words\.unshift\(/g).length, 2);
  });
}
