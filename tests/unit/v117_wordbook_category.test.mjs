// VocaBridge v11.7.0 — 교재 부록 워드북(Vol.1~4 · Unit 01~16) 카테고리·단원 필터·시험 출제 범위 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const tutorHtml = read('tutor/index.html');
const studentHtml = read('student/index.html');
const packTutorRaw = read('tutor/data/grammar-wordbook-pack.json');
const packStudentRaw = read('student/data/grammar-wordbook-pack.json');
const pack = JSON.parse(packTutorRaw);
const pdfPack = JSON.parse(read('student/data/toeic-pdf-pack.json'));
const buildScript = read('scripts/build.mjs');
const pkg = JSON.parse(read('package.json'));

const CAT = '교재 워드북 (U01~16)';
const EXPECTED_UNITS = [
  ['Unit 01', 'Vol.1', 'U01 대명사', 24, 10],
  ['Unit 02', 'Vol.1', 'U02 품사 1 · 명사', 21, 10],
  ['Unit 03', 'Vol.1', 'U03 품사 2 · 형용사', 22, 10],
  ['Unit 04', 'Vol.1', 'U04 품사 3 · 부사', 21, 10],
  ['Unit 05', 'Vol.2', 'U05 품사 4 · 동사', 20, 10],
  ['Unit 06', 'Vol.2', 'U06 전치사 · 접속사 · 접속부사', 16, 10],
  ['Unit 07', 'Vol.2', 'U07 나머지 형용사', 18, 10],
  ['Unit 08', 'Vol.2', 'U08 나머지 대명사', 19, 10],
  ['Unit 09', 'Vol.3', 'U09 to부정사', 19, 10],
  ['Unit 10', 'Vol.3', 'U10 동명사', 18, 10],
  ['Unit 11', 'Vol.3', 'U11 등위 · 상관접속사', 17, 10],
  ['Unit 12', 'Vol.3', 'U12 관계사', 18, 9],
  ['Unit 13', 'Vol.4', 'U13 원급 · 비교급 · 최상급', 18, 7],
  ['Unit 14', 'Vol.4', 'U14 분사구문', 18, 7],
  ['Unit 15', 'Vol.4', 'U15 명사절 접속사', 15, 7],
  ['Unit 16', 'Vol.4', 'U16 가정법 · 도치', 15, 7]
];
const EXPECTED_VOLUMES = [
  ['Vol.1', 88, 40, 128],
  ['Vol.2', 73, 40, 113],
  ['Vol.3', 72, 39, 111],
  ['Vol.4', 66, 28, 94]
];

// ---------------------------------------------------------------- 1. 데이터 무결성
test('v11.7.0: tutor/student 의 grammar-wordbook-pack.json 이 바이트까지 동일하다', () => {
  assert.equal(packTutorRaw, packStudentRaw);
  assert.ok(Array.isArray(pack.words));
  assert.equal(pack.words.length, 446);
});

test('v11.7.0: 핵심 어휘 299개 + 관용표현 147개 = 446개, 단원별·Vol 별 개수가 교재 워드북 표지와 일치한다', () => {
  const vocab = pack.words.filter((w) => w.kind === 'vocab');
  const idioms = pack.words.filter((w) => w.kind === 'idiom');
  assert.equal(vocab.length, 299);
  assert.equal(idioms.length, 147);
  assert.deepEqual(pack.meta.counts, { vocab: 299, idioms: 147, total: 446 });

  for (const [unit, vol, unitTitle, vCnt, iCnt] of EXPECTED_UNITS) {
    const rows = pack.words.filter((w) => w.unit === unit);
    assert.equal(rows.length, vCnt + iCnt, `${unit} 전체`);
    assert.equal(rows.filter((w) => w.kind === 'vocab').length, vCnt, `${unit} 핵심 어휘`);
    assert.equal(rows.filter((w) => w.kind === 'idiom').length, iCnt, `${unit} 관용표현`);
    assert.ok(rows.every((w) => w.volume === vol && w.bookVol === vol), `${unit} Vol`);
    assert.ok(rows.every((w) => w.unitTitle === unitTitle && w.bookUnit === unit), `${unit} unitTitle`);
    const meta = pack.meta.units.find((u) => u.unit === unit);
    assert.deepEqual(meta, { unit, volume: vol, unitTitle, vocab: vCnt, idioms: iCnt, total: vCnt + iCnt });
  }
  for (const [vol, vCnt, iCnt, total] of EXPECTED_VOLUMES) {
    const rows = pack.words.filter((w) => w.bookVol === vol);
    assert.equal(rows.length, total, `${vol} 전체`);
    assert.equal(rows.filter((w) => w.kind === 'vocab').length, vCnt, `${vol} 핵심 어휘`);
    assert.equal(rows.filter((w) => w.kind === 'idiom').length, iCnt, `${vol} 관용표현`);
    const meta = pack.meta.volumes.find((v) => v.volume === vol);
    assert.equal(meta.total, total);
    assert.equal(meta.vocab, vCnt);
    assert.equal(meta.idioms, iCnt);
  }
  // 순서: Unit 01 → Unit 16, 각 단원 안에서는 핵심 어휘 → 관용표현
  assert.equal(pack.words[0].word, 'findings');
  assert.equal(pack.words[0].unit, 'Unit 01');
  assert.equal(pack.words[23].kind, 'vocab');
  assert.equal(pack.words[24].kind, 'idiom');
  assert.equal(pack.words[pack.words.length - 1].word, 'miss the deadline');
  assert.equal(pack.words[pack.words.length - 1].unit, 'Unit 16');
});

test('v11.7.0: 모든 항목이 요구 메타(unit·volume·unitTitle·word·pos·meaning·prepositions·collocation·exampleEn·exampleKo·category·book*)를 갖춘다', () => {
  const ids = new Set();
  for (const w of pack.words) {
    assert.match(w.id, /^wb-u\d\d-[vi]\d\d$/, `id 형식: ${w.id}`);
    assert.equal(ids.has(w.id), false, `중복 id: ${w.id}`);
    ids.add(w.id);
    for (const key of ['unit', 'volume', 'unitTitle', 'word', 'pos', 'meaning', 'category', 'bookSource', 'bookVol', 'bookUnit', 'kind']) {
      assert.equal(typeof w[key], 'string', `${w.id}.${key}`);
      assert.ok(w[key].length > 0, `${w.id}.${key} 비어 있음`);
    }
    assert.ok(Array.isArray(w.prepositions), `${w.id}.prepositions 배열`);
    assert.equal(typeof w.collocation, 'string', `${w.id}.collocation`);
    assert.equal(typeof w.exampleEn, 'string', `${w.id}.exampleEn`);
    assert.equal(typeof w.exampleKo, 'string', `${w.id}.exampleKo`);
    assert.equal(w.category, CAT);
    assert.equal(w.bookSource, 'grammar-wordbook');
    assert.equal(w.bookVol, w.volume);
    assert.equal(w.bookUnit, w.unit);
    assert.ok(['필수', '빈출', '고난도'].includes(w.difficulty));
    if (w.kind === 'vocab') {
      assert.match(w.id, /^wb-u\d\d-v\d\d$/);
      assert.ok(w.collocation.length > 0, `${w.id} 함께 외울 표현 비어 있음`);
      assert.ok(w.prepositions.length > 0, `${w.id} prepositions 비어 있음`);
    } else {
      assert.match(w.id, /^wb-u\d\d-i\d\d$/);
      assert.equal(w.pos, '관용표현');
      assert.ok(w.exampleEn.length > 0, `${w.id} exampleEn`);
      assert.ok(w.exampleKo.length > 0, `${w.id} exampleKo`);
      assert.equal(w.collocation, w.word);
    }
  }
});

test('v11.7.0: 기존 toeic-pdf-pack·INITIAL_WORDS 와 철자가 겹치는 단어가 있어도 워드북 항목은 모두 별도 id 로 남는다', () => {
  const pdfWords = new Set(pdfPack.map((r) => String(r[0] || '').trim().toLowerCase()));
  const wbWords = pack.words.filter((w) => w.kind === 'vocab').map((w) => w.word.toLowerCase());
  const overlap = wbWords.filter((w) => pdfWords.has(w));
  assert.ok(overlap.length > 0, '기존 팩과 겹치는 단어가 실제로 있어야 회귀 의미가 있다');
  for (const w of pack.words) assert.ok(w.id.startsWith('wb-'), '기존 id(w·wx·pdf)와 충돌하지 않는 wb- 접두사');
});

// ---------------------------------------------------------------- 2. 로더 동작
function buildLoaderHarness(html) {
  const a = html.indexOf('let vbWordbookPackLoaded = false;');
  assert.ok(a >= 0, 'loadGrammarWordbookPack marker not found');
  const b = html.indexOf("    if (typeof window !== 'undefined' && typeof fetch === 'function') {", a);
  assert.ok(b > a, 'loader trigger marker not found');
  // 시험에 실려 온 사본을 걷어 내는 도우미도 함께 (rebuildWordIndexes 바로 앞)
  const helper = html.slice(html.indexOf('    const vbExamWordIds = new Set();'), html.indexOf('    function rebuildWordIndexes() {'));
  assert.ok(helper.includes('function vbDropExamCopies('), 'vbDropExamCopies not found');
  const src = helper + html.slice(a, b);
  const factory = new Function(
    'state', 'wordByIdMap', 'BASE_WORDS', 'BASE_WORD_IDS', 'DIFF_LIST',
    'deriveSyllablesFromIPA', 'deriveCefrLevel', 'rebuildWordIndexes', 'render', 'fetch', 'WORDBOOK_CATEGORY',
    `${src}\nreturn loadGrammarWordbookPack;`
  );
  return { factory, triggerTail: html.slice(b, b + 400) };
}

for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`${name}: loadGrammarWordbookPack 은 철자가 겹치는 기존 단어가 있어도 워드북 446개를 전부 추가하고 재호출 시 중복하지 않는다`, async () => {
    const { factory, triggerTail } = buildLoaderHarness(html);
    const existing = [
      { id: 'w1', word: 'findings', category: 'TOEIC Part 5·6 (문법·어휘)', meaning: '조사 결과' },
      { id: 'pdf-1', word: 'submit', category: 'TOEIC Part 7 (독해·비즈니스)', meaning: '제출하다' },
      { id: 'w2', word: 'comply', category: 'TOEIC Part 5·6 (문법·어휘)', meaning: '따르다' }
    ];
    const state = { words: [...existing], deletedWordIds: [], editedWords: {} };
    const wordByIdMap = new Map(state.words.map((w) => [w.id, w]));
    const BASE_WORDS = [...state.words];
    const BASE_WORD_IDS = new Set(state.words.map((w) => w.id));
    let rendered = 0;
    const load = factory(
      state, wordByIdMap, BASE_WORDS, BASE_WORD_IDS, ['필수', '빈출', '고난도'],
      () => ({ syllables: ['x'], stressIdx: 0, accentTip: '' }), () => 'B1',
      () => { wordByIdMap.clear(); state.words.forEach((w) => wordByIdMap.set(w.id, w)); },
      () => { rendered++; },
      async () => ({ ok: true, json: async () => pack }),
      CAT
    );
    await load();
    assert.equal(state.words.length, 3 + 446);
    assert.equal(BASE_WORDS.length, 3 + 446);
    assert.equal(rendered, 1);
    const wb = state.words.filter((w) => w.bookSource === 'grammar-wordbook');
    assert.equal(wb.length, 446);
    assert.equal(wb.every((w) => w.category === CAT && w.bookVol && w.bookUnit && w.unitTitle), true);
    // 철자가 겹치는 w1(findings)·pdf-1(submit) 옆에 워드북 항목이 따로 추가됐다
    assert.equal(state.words.filter((w) => w.word === 'findings').length, 2);
    assert.ok(state.words.some((w) => w.id === 'wb-u01-v04' && w.word === 'submit'));
    // 재호출은 아무 일도 하지 않는다
    await load();
    assert.equal(state.words.length, 3 + 446);
    // PDF 팩을 먼저 불러온 뒤 워드북을 붙이는 순서
    assert.ok(triggerTail.includes('loadExtendedToeicPack().then(() => loadGrammarWordbookPack())'), '로더 순서');
  });
}

for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`${name}: 워드북 로더는 단어 텍스트 중복 건너뛰기(existingWordsLow)를 쓰지 않고 고유 id 로만 건너뛴다`, () => {
    const a = html.indexOf('async function loadGrammarWordbookPack()');
    const b = html.indexOf('    if (typeof window !== \'undefined\' && typeof fetch === \'function\') {', a);
    const src = html.slice(a, b);
    assert.equal(src.includes('existingWordsLow'), false);
    assert.ok(src.includes('wordByIdMap.has(id) || deleted.has(id)'));
    assert.ok(src.includes("fetch('./data/grammar-wordbook-pack.json'"));
    assert.ok(src.includes("bookSource: 'grammar-wordbook'"));
    assert.ok(src.includes('bookVol,') && src.includes('bookUnit,'));
  });
}

// ---------------------------------------------------------------- 3. 필터·출제 범위 로직
function loadLogic(html) {
  const a = html.indexOf("const WORDBOOK_CATEGORY = '교재 워드북 (U01~16)';");
  assert.ok(a >= 0);
  const b = html.indexOf('    const CATEGORIES = [', a);
  const constSrc = html.slice(a, b);
  const c = html.indexOf("let vbAssignScopeOverride = '';");
  const d = html.indexOf('    function openAssignModal() {', c);
  const scopeSrc = html.slice(c, d);
  return new Function('state', 'getFilteredWords', 'esc', 'wordByIdMap', `
    ${constSrc}
    ${scopeSrc}
    return { WORDBOOK_CATEGORY, WORDBOOK_VOLS, WORDBOOK_UNITS, vbWordbookUnitCode, vbWordbookMatches, vbWordbookCount, vbWordbookScopeIds, vbAssignScopeWordIds, vbAssignScopeMeta, vbAssignScopeOptionsHtml };
  `);
}

function makeFilterHarness(html, logicPackWords) {
  const sbStart = html.indexOf('    function computeSearchBlob(w) {');
  const sbEnd = html.indexOf('\n    }', sbStart) + 6;
  const computeSearchBlob = new Function(`${html.slice(sbStart, sbEnd)}; return computeSearchBlob;`)();
  const mockExisting = [
    { id: 'w1', word: 'findings', pos: '명사 (n.)', category: 'TOEIC Part 5·6 (문법·어휘)', difficulty: '필수', meaning: '조사 결과', prepositions: [], exampleEn: '' },
    { id: 'pdf-1', word: 'submit', pos: '동사 (v.)', category: 'TOEIC Part 7 (독해·비즈니스)', difficulty: '빈출', meaning: '제출하다', prepositions: [], exampleEn: '' },
    { id: 'w2', word: 'comply', pos: '동사 (v.)', category: 'TOEIC Part 5·6 (문법·어휘)', difficulty: '필수', meaning: '따르다', prepositions: [], exampleEn: '' }
  ];
  const words = [...mockExisting, ...logicPackWords];
  const state = {
    words,
    selectedWordIds: ['w1'],
    filterCategory: '전체',
    filterBookVol: '전체',
    filterBookUnit: '전체',
    filterDifficulty: '전체',
    filterDay: '전체',
    searchQuery: ''
  };
  const wordByIdMap = new Map(words.map((w) => [w.id, w]));
  const getFilteredWords = () => {
    const q = state.searchQuery.trim().toLowerCase();
    return state.words.filter((w) => {
      if (state.filterCategory !== '전체' && w.category !== state.filterCategory) return false;
      if (state.filterCategory === CAT && !logic.vbWordbookMatches(w, state.filterBookVol, state.filterBookUnit)) return false;
      if (state.filterDifficulty !== '전체' && w.difficulty !== state.filterDifficulty) return false;
      if (q) { const hay = computeSearchBlob(w); if (!hay.includes(q)) return false; }
      return true;
    });
  };
  const scopeFactory = loadLogic(html);
  const logic = scopeFactory(state, getFilteredWords, (s) => String(s), wordByIdMap);
  return { state, getFilteredWords, logic, computeSearchBlob };
}

for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`${name}: 교재 워드북 카테고리 + Vol/Unit 필터가 단원별로 빠짐없이(중복 단어 포함) 걸러 낸다`, () => {
    // 미리 logic 을 얻기 위해 임시 harness (logic 객체를 state 와 함께 쓰기 위해 한 번 더 감쌈)
    const pre = loadLogic(html)({ words: [], selectedWordIds: [], filterCategory: '전체', filterBookVol: '전체', filterBookUnit: '전체', filterDifficulty: '전체', filterDay: '전체', searchQuery: '' }, () => [], (s) => String(s), new Map());
    const h = makeFilterHarness(html, pack.words);
    h.state.filterCategory = CAT;

    // 전체
    assert.equal(h.getFilteredWords().length, 446);
    // Vol 별
    assert.equal(h.logic.vbWordbookCount(h.state.words, 'Vol.1', '전체'), 128);
    assert.equal(h.logic.vbWordbookCount(h.state.words, 'Vol.2', '전체'), 113);
    assert.equal(h.logic.vbWordbookCount(h.state.words, 'Vol.3', '전체'), 111);
    assert.equal(h.logic.vbWordbookCount(h.state.words, 'Vol.4', '전체'), 94);
    // 단원별 — 모든 단원의 워드북 id 가 빠짐없이, 정확히 한 번씩
    for (const [unit, , , vCnt, iCnt] of EXPECTED_UNITS) {
      h.state.filterBookVol = '전체';
      h.state.filterBookUnit = unit;
      const got = h.getFilteredWords().map((w) => w.id);
      const want = pack.words.filter((w) => w.bookUnit === unit).map((w) => w.id);
      assert.equal(got.length, vCnt + iCnt, `${unit} 필터 개수`);
      assert.deepEqual(got, want, `${unit} 필터 목록`);
      // 기존 단어(findings·submit)와 겹쳐도 워드북 항목이 그대로 들어 있다
      assert.ok(got.every((id) => id.startsWith('wb-')));
    }
    // Vol + Unit 조합
    h.state.filterBookVol = 'Vol.2';
    h.state.filterBookUnit = 'Unit 06';
    assert.equal(h.getFilteredWords().length, 26);
    // Vol 과 다른 Vol 의 Unit 조합은 0
    h.state.filterBookVol = 'Vol.1';
    h.state.filterBookUnit = 'Unit 16';
    assert.equal(h.getFilteredWords().length, 0);
    // Vol 칩 클리어 → 해당 Vol 전체
    h.state.filterBookVol = 'Vol.3';
    h.state.filterBookUnit = '전체';
    assert.equal(h.getFilteredWords().length, 111);
    // 검색으로 Unit 제목·단어 찾기
    h.state.filterBookVol = '전체';
    h.state.filterBookUnit = 'Unit 01';
    h.state.searchQuery = '대명사';
    assert.equal(h.getFilteredWords().length, 34);
    h.state.searchQuery = 'findings';
    assert.equal(h.getFilteredWords().length, 1);
    // 카테고리 '전체'에서는 워드북 필터를 적용하지 않는다
    h.state.filterCategory = '전체';
    h.state.filterBookUnit = 'Unit 01';
    h.state.searchQuery = '';
    assert.equal(h.getFilteredWords().length, 3 + 446);
    // WORDBOOK_UNITS 메타가 팩과 일치
    assert.equal(h.logic.WORDBOOK_UNITS.length, 16);
    for (const u of h.logic.WORDBOOK_UNITS) {
      const meta = pack.meta.units.find((x) => x.unit === u.unit);
      assert.equal(u.vol, meta.volume);
      assert.equal(u.unitTitle, meta.unitTitle);
      assert.equal(h.logic.vbWordbookUnitCode(u.unit), meta.unitTitle.split(' ')[0]);
    }
    assert.ok(pre.WORDBOOK_UNITS.length === 16);
  });

  test(`${name}: 시험 모달의 출제 범위(현재 선택·필터·워드북 전체·Vol·Unit)별 단어 수와 옵션 라벨이 즉시 계산된다`, () => {
    const h = makeFilterHarness(html, pack.words);
    const { state, logic } = h;
    assert.deepEqual(logic.vbAssignScopeWordIds('selection'), ['w1']);
    assert.equal(logic.vbAssignScopeWordIds('wordbook-all').length, 446);
    assert.equal(logic.vbAssignScopeWordIds('vol:Vol.1').length, 128);
    assert.equal(logic.vbAssignScopeWordIds('vol:Vol.4').length, 94);
    assert.equal(logic.vbAssignScopeWordIds('unit:Unit 01').length, 34);
    assert.equal(logic.vbAssignScopeWordIds('unit:Unit 16').length, 22);
    assert.equal(logic.vbAssignScopeWordIds('unit:Unit 99').length, 0);

    state.filterCategory = CAT;
    state.filterBookVol = 'Vol.1';
    state.filterBookUnit = 'Unit 03';
    assert.deepEqual(logic.vbAssignScopeWordIds('filtered'), pack.words.filter((w) => w.bookUnit === 'Unit 03').map((w) => w.id));

    const htmlOpts = logic.vbAssignScopeOptionsHtml(1);
    for (const needle of [
      '<option value="selection">직접 고른 단어 (1개)</option>',
      '<option value="filtered">찾은 단어 (32개, Vol.1 U03 품사 2 · 형용사)</option>',
      '<option value="wordbook-all">교재 워드북 전체 (446개)</option>',
      'value="vol:Vol.1">Vol.1 전체 (128개)</option>',
      'value="vol:Vol.4">Vol.4 전체 (94개)</option>',
      'value="unit:Unit 01">U01 대명사 (34개)</option>',
      'value="unit:Unit 16">U16 가정법 · 도치 (22개)</option>'
    ]) {
      assert.ok(htmlOpts.includes(needle), `옵션 누락: ${needle}`);
    }
    assert.equal(logic.vbAssignScopeMeta('unit:Unit 06').label, '교재 워드북 U06 전치사 · 접속사 · 접속부사');
    assert.equal(logic.vbAssignScopeMeta('unit:Unit 06').prefix, '교재 워드북 U06 전치사 · 접속사 · 접속부사 시험');
    assert.equal(logic.vbAssignScopeMeta('wordbook-all').label, '교재 워드북 전체');
    assert.equal(logic.vbAssignScopeMeta('selection').label, '선택한 단어');
  });
}

// ---------------------------------------------------------------- 4. HTML·빌드·버전 배선
for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`${name}: CATEGORIES·CAT_LIST 에 교재 워드북 카테고리, 단어장 Vol/Unit 칩, #assign-modal 범위 선택 UI 가 있다`, () => {
    assert.ok(html.includes("const WORDBOOK_CATEGORY = '교재 워드북 (U01~16)';"));
    assert.ok(html.includes("const CATEGORIES = [\n      '전체',\n      WORDBOOK_CATEGORY,\n      'TOEIC Part 5·6 (문법·어휘)',"), 'CATEGORIES 두 번째 칩(눈에 바로 보이게)');
    assert.ok(html.includes("      'TOEIC Part 5·6 (연결어·어법)',\n      '관용표현'\n    ];\n\n    const MODE_LABELS"), 'CATEGORIES 마지막 항목');
    assert.ok(html.includes("'LC Part 1·2 실전 패턴',\n      WORDBOOK_CATEGORY\n    ];"), 'CAT_LIST 맨 끝 항목(기존 인덱스 유지)');
    // 기존 toeic-pdf-pack r[3] 인덱스 0~10 의 의미가 바뀌면 안 된다 → 새 카테고리는 반드시 맨 끝(index 11)
    const catListMatch = html.match(/const CAT_LIST = \[([\s\S]*?)\];/);
    assert.ok(catListMatch, 'CAT_LIST');
    const catList = catListMatch[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')).filter(Boolean);
    assert.deepEqual(catList, [
      'TOEIC Part 5·6 (문법·어휘)',
      'TOEIC Part 7 (독해·비즈니스)',
      'TOEIC LC (Part 1~4 듣기)',
      'TOEIC 900+ (고급 독해)',
      'TOEIC Part 7 (기술·산업·환경)',
      'TOEIC Part 5·6 (연결어·어법)',
      '관용표현',
      'TOEIC 실전 LC/RC 리뷰',
      'TOEIC 패러프레이징 핵심쌍',
      'TOEIC 혼동어휘 1:1 비교',
      'LC Part 1·2 실전 패턴',
      'WORDBOOK_CATEGORY'
    ]);
    // toeic-pdf-pack 의 분류 인덱스가 모두 CAT_LIST 범위 안에 있다
    const maxIdx = Math.max(...pdfPack.map((r) => r[3]));
    assert.equal(maxIdx <= 10, true);
    assert.ok(html.includes('id="wordbook-unit-filter"'));
    assert.ok(html.includes('data-book-vol="전체"'));
    assert.ok(html.includes('data-book-unit="전체"'));
    assert.ok(html.includes('id="btn-wordbook-assign"'));
    assert.ok(html.includes('id="btn-select-all-filtered"'));
    assert.ok(html.includes('id="af-scope"'));
    assert.ok(html.includes('id="af-scope-preview"'));
    assert.ok(html.includes('id="af-scope-group"'));
    // 창은 머리말과 버튼 줄을 고정하고 가운데만 넘긴다
    assert.match(html, /\.u-dbody\{[^}]*overflow-y:auto/);
    // getFilteredWords 가 카테고리 + Vol/Unit 필터를 적용한다
    assert.ok(html.includes("state.filterCategory === WORDBOOK_CATEGORY && !vbWordbookMatches(w, state.filterBookVol || '전체', state.filterBookUnit || '전체')"));
    // 모달 제출은 모달의 범위 선택을 따른다
    assert.ok(html.includes("const validSel = vbAssignScopeWordIds(afScopeSel ? afScopeSel.value : 'selection');"));
    assert.ok(html.includes("afScopeEl.addEventListener('change', () => syncAssignScope(true))"));
    // 워드북 편집 시 메타 보존
    assert.ok(html.includes('if (idx >= 0) state.words[idx] = { ...state.words[idx], ...entry };'));
    // 검색이 단원 메타도 훑는다
    assert.ok(html.includes('w.unitTitle || \'\', w.bookUnit || \'\''));
  });
}

test('tutor: 중복 단어 정리에서 교재 워드북 항목은 지우지 않는다', () => {
  assert.ok(tutorHtml.includes("if (w.bookSource === 'grammar-wordbook' || vbToeic122IsWord(w)) return;"));
});

test('v11.7.0: 빌드·서비스워커·버전·문서가 일관되게 갱신됐다', () => {
  assert.equal(pkg.version, '11.8.5');
  assert.ok(pkg.scripts['test:unit'].includes('tests/unit/v117_wordbook_category.test.mjs'));
  assert.ok(buildScript.includes("'data/grammar-wordbook-pack.json'"));
  const tutorSw = read('tutor/sw.js');
  const studentSw = read('student/sw.js');
  assert.ok(tutorSw.includes("const CACHE_NAME = 'vocabridge-tutor-v11-8-4';"));
  assert.ok(studentSw.includes("const CACHE_NAME = 'vocabridge-student-v11-8-4';"));
  assert.ok(tutorSw.includes("'./data/grammar-wordbook-pack.json'"));
  assert.ok(studentSw.includes("'./data/grammar-wordbook-pack.json'"));
  const rootHtml = read('index.html');
  assert.ok(rootHtml.includes('<footer>VocaBridge v11.8.5</footer>'));
  const readme = read('README.md');
  assert.ok(readme.startsWith('# VocaBridge v11.8.5'));
  assert.ok(readme.includes('v117_wordbook_category.test.mjs'));
  const gemini = read('GEMINI.md');
  assert.ok(gemini.includes('v11.8.3'));
  assert.ok(gemini.includes('grammar-wordbook-pack.json'));
});
