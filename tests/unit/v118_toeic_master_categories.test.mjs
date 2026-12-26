// VocaBridge v11.8.0 — 『토익 영단어』 122쪽 PDF 전수 추출 팩 · 전체 단어 카테고리 2단계 정리 회귀 테스트
//   팩 스키마·중복 ID 0건·빈 뜻/단어 0건·전체 카테고리 목록/집계·시험 출제 범위 선택 로직·HTML 배선 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const pkg = JSON.parse(read('package.json'));
const pack = JSON.parse(read('shared/toeic-122p-pack.json'));
const tutorHtml = read('tutor/index.html');
const studentHtml = read('student/index.html');
const buildScript = read('scripts/build.mjs');
const syncScript = read('scripts/sync-shared.mjs');

const EXPECTED_TOPICS = [
  ['01. 채용', 62, 19, 81], ['02. 규칙/법률', 77, 27, 104], ['03. 사무', 73, 30, 103], ['04. 사무', 102, 54, 156], ['05. 사무', 84, 52, 136],
  ['06. 여가,공동체', 98, 29, 127], ['07. 마케팅', 61, 21, 82], ['08. 마케팅', 74, 22, 96], ['09. 경제', 116, 34, 150], ['10. 쇼핑', 79, 36, 115],
  ['11. 제품개발', 126, 48, 174], ['12. 생산', 99, 48, 147], ['13. 고객서비스', 127, 50, 177], ['14. 여행,공항', 104, 66, 170], ['15. 계약', 122, 59, 181],
  ['16. 상거래', 121, 78, 199], ['17. 무역,배송', 104, 55, 159], ['18. 숙박,식당', 91, 29, 120], ['19. 수익', 119, 58, 177], ['20. 회계', 139, 39, 178]
];
const EXPECTED_SECTIONS = [
  ['topic', '주제별 01~20', 2832],
  ['idioms', '관용표현', 867],
  ['day', 'DAY별 주제 21~23', 507],
  ['date', '기출 날짜별', 304],
  ['review', '기출 리뷰', 305],
  ['extra', '실전 정리', 385]
];
const EXPECTED_SUBCATS = {
  day: { 'day21 회사동향': 181, 'day22 미팅': 201, 'day23 사원복지': 125 },
  date: { '보카': 35, '파트 1': 31, '파트 2': 4, '파트 5': 3, 'LC': 86, 'RC': 145 },
  review: { 'S기출 5권 RC · 1회차': 85, 'S기출 5권 RC · 2회차': 59, 'S기출 5권 RC · 4회차': 23, 'S기출 5권 RC · 6회차': 36, '출 4권 LC · 9회차': 100, '출 4권 LC · 1회차 파트 2': 2 },
  extra: { '구동사·동의어': 40, 'Collocation(연어)': 80, '혼동어휘': 6, '전치사 숙어': 90, '전치사(2) 숙어': 42, '형용사+전치사': 34, '명사+전치사': 41, '동사+전치사': 52 }
};
const ID_RE = /^tp-[vi]\d{4}$/;
const CORE_CATEGORIES = [
  'TOEIC Part 5·6 (문법·어휘)', 'TOEIC Part 7 (독해·비즈니스)', 'TOEIC LC (Part 1~4 듣기)', 'TOEIC 900+ (고급 독해)',
  'TOEIC Part 7 (기술·산업·환경)', 'TOEIC Part 5·6 (연결어·어법)', '관용표현', 'TOEIC 실전 LC/RC 리뷰',
  'TOEIC 패러프레이징 핵심쌍', 'TOEIC 혼동어휘 1:1 비교', 'LC Part 1·2 실전 패턴'
];

// ---------------------------------------------------------------- 1. 데이터 팩 무결성
test('v11.8.0: 122쪽 추출 팩이 shared 원본과 tutor/student/data 에 바이트 단위로 동일하게 들어 있다', () => {
  const shared = fs.readFileSync(path.join(root, 'shared/toeic-122p-pack.json'));
  const t = fs.readFileSync(path.join(root, 'tutor/data/toeic-122p-pack.json'));
  const s = fs.readFileSync(path.join(root, 'student/data/toeic-122p-pack.json'));
  assert.ok(shared.equals(t), 'tutor/data 팩이 shared 원본과 다릅니다');
  assert.ok(shared.equals(s), 'student/data 팩이 shared 원본과 다릅니다');
  assert.ok(fs.existsSync(path.join(root, 'scripts/build_toeic_122p_pack.py')));
  const py = read('scripts/build_toeic_122p_pack.py');
  assert.ok(py.includes('--verify') && py.includes('토익 영단어 122p'));
});

test('v11.8.0: 팩 스키마 — 4,346개(어휘 3,479 + 관용표현 867), 중복 ID 0건, 빈 단어/뜻 0건', () => {
  assert.equal(pack.meta.category, '토익 영단어 122p');
  assert.equal(pack.meta.version, '11.8.0');
  assert.deepEqual(
    { vocab: pack.meta.counts.vocab, idioms: pack.meta.counts.idioms, total: pack.meta.counts.total },
    { vocab: 3479, idioms: 867, total: 4346 }
  );
  assert.equal(Array.isArray(pack.words), true);
  assert.equal(pack.words.length, 4346);
  const ids = new Set();
  const sectionIds = new Set(EXPECTED_SECTIONS.map((x) => x[0]));
  let vocab = 0; let idioms = 0;
  for (const w of pack.words) {
    assert.ok(ID_RE.test(w.id), `id 형식: ${w.id}`);
    assert.equal(ids.has(w.id), false, `중복 id: ${w.id}`);
    ids.add(w.id);
    assert.ok(typeof w.word === 'string' && w.word.trim().length > 0, `빈 word: ${w.id}`);
    assert.ok(typeof w.meaning === 'string' && w.meaning.trim().length > 0, `빈 meaning: ${w.id}`);
    assert.ok(w.pos && w.pos.trim().length > 0, `빈 pos: ${w.id}`);
    assert.equal(w.category, '토익 영단어 122p');
    assert.equal(w.kind === 'vocab' || w.kind === 'idiom', true);
    assert.ok(sectionIds.has(w.section), `section: ${w.id} ${w.section}`);
    assert.ok(typeof w.subCategory === 'string' && w.subCategory.length > 0, `빈 subCategory: ${w.id}`);
    assert.equal(['필수', '빈출', '고난도'].includes(w.difficulty), true);
    if (w.kind === 'vocab') { vocab++; assert.notEqual(w.section, 'idioms', `관용표현 항목이 idioms 섹션 vocab 로 들어감: ${w.id}`); }
    else { idioms++; assert.equal(w.section, 'idioms'); assert.equal(w.subCategory, '관용표현'); assert.ok(EXPECTED_TOPICS.some((t) => t[0] === w.topicCategory) || /^day\d+/.test(w.topicCategory || ''), `관용표현 topicCategory: ${w.id} ${w.topicCategory}`); }
  }
  assert.equal(vocab, 3479);
  assert.equal(idioms, 867);
});

test('v11.8.0: 전체 카테고리 목록 — 주제별 01~20·관용표현·DAY 21~23·기출 날짜별·기출 리뷰·실전 정리 집계가 원본과 일치한다', () => {
  const items = pack.words;
  assert.equal(pack.meta.topics.length, 20);
  assert.deepEqual(pack.meta.topics.map((t) => t.category), EXPECTED_TOPICS.map((t) => t[0]));
  for (const [cat, vExp, iExp, tExp] of EXPECTED_TOPICS) {
    const t = pack.meta.topics.find((x) => x.category === cat);
    assert.ok(t, `주제 누락: ${cat}`);
    const v = items.filter((x) => x.section === 'topic' && x.subCategory === cat).length;
    const i = items.filter((x) => x.kind === 'idiom' && x.topicCategory === cat).length;
    assert.equal(v, vExp, `${cat} 어휘`);
    assert.equal(i, iExp, `${cat} 관용표현`);
    assert.equal(t.vocab, vExp);
    assert.equal(t.idioms, iExp);
    assert.equal(t.total, tExp);
    assert.equal(v + i, tExp);
  }
  // 섹션 순서·라벨·합계
  assert.deepEqual(pack.meta.sections.map((s) => [s.id, s.label, s.total]), EXPECTED_SECTIONS);
  for (const [id, label, total] of EXPECTED_SECTIONS) {
    assert.equal(pack.meta.sections.find((s) => s.id === id).label, label);
    assert.equal(pack.meta.sections.find((s) => s.id === id).total, total);
  }
  // 기타 섹션 세부 카테고리 집계
  for (const [sec, map] of Object.entries(EXPECTED_SUBCATS)) {
    const metaSec = pack.meta.sections.find((s) => s.id === sec);
    assert.deepEqual(metaSec.items.map((x) => x.key), Object.keys(map));
    for (const [sub, n] of Object.entries(map)) {
      const cnt = items.filter((x) => x.section === sec && x.subCategory === sub).length;
      assert.equal(cnt, n, `${sec}::${sub}`);
      assert.equal(metaSec.items.find((x) => x.key === sub).total, n);
    }
    assert.equal(metaSec.total, Object.values(map).reduce((a, b) => a + b, 0));
  }
  // 메타 categories 목록
  assert.equal(pack.meta.categories.topic.length, 20);
  assert.deepEqual(pack.meta.categories.idioms, ['관용표현']);
  assert.deepEqual(pack.meta.categories.day, Object.keys(EXPECTED_SUBCATS.day));
  assert.deepEqual(pack.meta.categories.date, Object.keys(EXPECTED_SUBCATS.date));
  assert.deepEqual(pack.meta.categories.review, Object.keys(EXPECTED_SUBCATS.review));
  assert.deepEqual(pack.meta.categories.extra, Object.keys(EXPECTED_SUBCATS.extra));
});

test('v11.8.0: 추출 품질 — 뜻이 비어 있던 원문 행을 채우고, 헤더/구분선 행과 ★ 표시를 정리했다', () => {
  const byWord = (w) => pack.words.filter((x) => x.word === w);
  assert.equal(byWord('lawn')[0].meaning, '잔디밭');
  assert.equal(byWord('leisure')[0].meaning, '여가, 여유');
  assert.equal(byWord('librarian')[0].meaning, '사서');
  assert.equal(byWord('artifact')[0].meaning, '유물, 인공물');
  assert.equal(byWord('auditorium')[0].meaning, '강당, 대강당');
  assert.equal(byWord('cheerful')[0].meaning, '쾌활한, 기운찬');
  assert.equal(pack.words.some((x) => x.word === '단어(구)' || x.word === '관용표현' || x.word === '//' || x.word === '단어'), false);
  assert.equal(pack.words.some((x) => x.word.includes('★') || x.meaning.includes('★')), false);
  assert.equal(pack.words.filter((x) => x.kind === 'idiom' && /^day/.test(x.topicCategory || '')).length, 13);
  // 주제 번호 자릿수 정규화
  assert.ok(pack.words.some((x) => x.subCategory === '06. 여가,공동체'));
  assert.ok(pack.words.some((x) => x.subCategory === '09. 경제'));
  assert.ok(pack.words.some((x) => x.subCategory === '20. 회계' && x.section === 'topic'));
});

// ---------------------------------------------------------------- 2. 앱 로직 (실제 HTML 함수 실행)
function extractFn(html, signature) {
  const a = html.indexOf(signature);
  assert.ok(a >= 0, `함수 없음: ${signature}`);
  // brace match from first { after a
  const b = html.indexOf('{', a);
  let depth = 0; let i = b;
  for (; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') { depth--; if (depth === 0) break; }
  }
  return html.slice(a, i + 1);
}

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
    return { TOEIC122_CATEGORY, CORE_CATEGORIES, TOEIC122_SECTIONS, TOEIC122_TOPICS, TOEIC122_SUBCATS,
      vbToeic122IsWord, vbToeic122Matches, vbToeic122Count, vbToeic122ScopeIds, vbToeic122ScopeFromFilter, vbCurrentFilterGroup,
      vbAssignScopeWordIds, vbAssignScopeMeta, vbAssignScopeOptionsHtml, vbAssignScopeGroupOptionsHtml, vbAssignScopeGroupFor };
  `);
}

function makeHarness(html, packItems) {
  const sbSrc = extractFn(html, 'function computeSearchBlob(w) {');
  const computeSearchBlob = new Function(`${sbSrc}; return computeSearchBlob;`)();
  const gfSrc = extractFn(html, 'function getFilteredWords() {');
  const scopeSrc = extractFn(html, 'function getWordsForCurrentScope() {');
  const mockCore = [
    { id: 'w1', word: 'findings', pos: '명사 (n.)', category: 'TOEIC Part 5·6 (문법·어휘)', difficulty: '필수', meaning: '조사 결과', prepositions: [], exampleEn: '' },
    { id: 'pdf-1', word: 'submit', pos: '동사 (v.)', category: 'TOEIC Part 7 (독해·비즈니스)', difficulty: '빈출', meaning: '제출하다', prepositions: [], exampleEn: '' },
    { id: 'w2', word: 'comply', pos: '동사 (v.)', category: 'TOEIC Part 5·6 (문법·어휘)', difficulty: '필수', meaning: '따르다', prepositions: [], exampleEn: '' }
  ];
  const mapped = packItems.map((x) => ({
    id: x.id, word: x.word, meaning: x.meaning, pos: x.pos, category: '토익 영단어 122p', bookSource: 'toeic-122p',
    difficulty: x.difficulty || '필수', kind: x.kind, section: x.section, subCategory: x.subCategory,
    topicCategory: x.topicCategory || (x.section === 'topic' ? x.subCategory : ''),
    exampleEn: x.exampleEn || '', exampleKo: x.exampleKo || '', example: x.example || '', idiom: x.idiom || '', idiomMeaning: x.idiomMeaning || '',
    prepositions: [], stressIdx: 0, syllables: []
  }));
  const words = [...mockCore, ...mapped];
  const state = {
    words, selectedWordIds: ['w1'], filterCategory: '전체', filterGroup: 'all',
    filter122Section: 'topic', filter122Topic: '전체', filter122Sub: '전체', filter122IncludeIdioms: true,
    filterBookVol: '전체', filterBookUnit: '전체', filterDifficulty: '전체', filterDay: '전체', searchQuery: ''
  };
  const wordByIdMap = new Map(words.map((w) => [w.id, w]));
  for (const w of words) w._sb = computeSearchBlob(w);
  // v11.8.1: getFilteredWords 는 getWordsForCurrentScope 안에서 검색·난이도·DAY 를 적용한다.
  let logicRef = null;
  const getWordsForCurrentScope = new Function('state', 'WORDBOOK_CATEGORY', 'vbWordbookMatches', 'vbToeic122Matches', 'CORE_CATEGORIES', `
    ${scopeSrc}
    return getWordsForCurrentScope;
  `)(state, '교재 워드북 (U01~16)', () => false, (w) => logicRef.vbToeic122Matches(w), CORE_CATEGORIES);
  const getFilteredWords = new Function('state', 'computeSearchBlob', 'WORDS_PER_DAY', 'getWordsForCurrentScope', `
    ${gfSrc}
    return getFilteredWords;
  `)(state, computeSearchBlob, 30, getWordsForCurrentScope);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const logic = loadLogic(html)(state, getFilteredWords, esc, wordByIdMap);
  logicRef = logic;
  return { state, logic, getFilteredWords, computeSearchBlob };
}

for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`${name}: 122p 카테고리 상수·필터 로직 — 주제별(관용표현 포함/제외)·관용표현·DAY·날짜별·리뷰·실전 정리가 정확히 걸러진다`, () => {
    const h = makeHarness(html, pack.words);
    const { state, logic, getFilteredWords } = h;
    assert.deepEqual(logic.TOEIC122_TOPICS, EXPECTED_TOPICS.map((t) => t[0]));
    assert.deepEqual(logic.TOEIC122_SECTIONS.map((s) => [s.id, s.label]), EXPECTED_SECTIONS.map((s) => [s[0], s[1]]));
    assert.deepEqual(logic.TOEIC122_SUBCATS.day, Object.keys(EXPECTED_SUBCATS.day));
    assert.deepEqual(logic.TOEIC122_SUBCATS.date, Object.keys(EXPECTED_SUBCATS.date));
    assert.deepEqual(logic.TOEIC122_SUBCATS.review, Object.keys(EXPECTED_SUBCATS.review));
    assert.deepEqual(logic.TOEIC122_SUBCATS.extra, Object.keys(EXPECTED_SUBCATS.extra));

    // 전체 그룹
    state.filterGroup = 'all'; state.filterCategory = '전체';
    assert.equal(getFilteredWords().length, 3 + 4346);

    // 기본 핵심 그룹
    state.filterGroup = 'core'; state.filterCategory = '전체';
    assert.equal(getFilteredWords().length, 3);
    state.filterCategory = 'TOEIC Part 5·6 (문법·어휘)';
    assert.deepEqual(getFilteredWords().map((w) => w.id), ['w1', 'w2']);
    state.filterCategory = 'TOEIC Part 7 (독해·비즈니스)';
    assert.deepEqual(getFilteredWords().map((w) => w.id), ['pdf-1']);

    // 토익 영단어 122p — 주제별 + 관용표현 포함/제외
    state.filterGroup = 'toeic122'; state.filterCategory = '토익 영단어 122p';
    state.filter122Section = 'topic'; state.filter122Topic = '전체'; state.filter122IncludeIdioms = true;
    assert.equal(getFilteredWords().length, 2832);
    state.filter122IncludeIdioms = false;
    assert.equal(getFilteredWords().length, 1978);
    state.filter122IncludeIdioms = true; state.filter122Topic = '01. 채용';
    assert.equal(getFilteredWords().length, 81);
    state.filter122IncludeIdioms = false;
    assert.equal(getFilteredWords().length, 62);
    // 검색은 뜻·관용표현·예문까지 훑는다
    state.filter122Topic = '전체'; state.filter122IncludeIdioms = true; state.searchQuery = '잔디밭';
    assert.deepEqual(getFilteredWords().map((w) => w.word), ['lawn']);
    state.searchQuery = '';

    // 관용표현 섹션
    state.filter122Section = 'idioms';
    assert.equal(getFilteredWords().length, 867);
    assert.ok(getFilteredWords().every((w) => w.kind === 'idiom'));

    // DAY · 날짜별 · 리뷰 · 실전 정리
    state.filter122Section = 'day'; state.filter122Sub = 'day22 미팅';
    const day22Idioms = pack.words.filter((w) => w.kind === 'idiom' && w.topicCategory === 'day22 미팅').length;
    assert.equal(getFilteredWords().length, 201 + day22Idioms);
    state.filter122Sub = '전체';
    assert.equal(getFilteredWords().length, 507 + 13);

    state.filter122IncludeIdioms = true;
    state.filter122Section = 'date'; state.filter122Sub = '전체';
    assert.equal(getFilteredWords().length, 304);
    state.filter122Sub = 'RC';
    assert.equal(getFilteredWords().length, 145);
    assert.ok(getFilteredWords().every((w) => w.subCategory === 'RC'));

    state.filter122Section = 'review'; state.filter122Sub = 'S기출 5권 RC · 1회차';
    assert.equal(getFilteredWords().length, 85);
    state.filter122Section = 'extra'; state.filter122Sub = '전치사 숙어';
    assert.equal(getFilteredWords().length, 90);
    state.filter122Section = 'extra'; state.filter122Sub = '전체';
    assert.equal(getFilteredWords().length, 385);
  });

  test(`${name}: 시험 출제 범위 2단계(상위 그룹 → 세부 범위)와 옵션 라벨·개수가 정확하다`, () => {
    const h = makeHarness(html, pack.words);
    const { state, logic } = h;
    // 출제 범위 ID
    assert.equal(logic.vbAssignScopeWordIds('t122-all').length, 4346);
    assert.equal(logic.vbAssignScopeWordIds('t122-idioms').length, 867);
    assert.equal(logic.vbAssignScopeWordIds('t122-topic-all').length, 2832);
    assert.equal(logic.vbAssignScopeWordIds('t122-topic-all|v').length, 1978);
    assert.equal(logic.vbAssignScopeWordIds('t122-topic:01. 채용').length, 81);
    assert.equal(logic.vbAssignScopeWordIds('t122-topic:01. 채용|v').length, 62);
    assert.equal(logic.vbAssignScopeWordIds('t122-section:date').length, 304);
    assert.equal(logic.vbAssignScopeWordIds('t122-sub:date:파트 1').length, 31);
    assert.equal(logic.vbAssignScopeWordIds('t122-sub:review:S기출 5권 RC · 6회차').length, 36);
    assert.equal(logic.vbAssignScopeWordIds('t122-sub:extra:Collocation(연어)').length, 80);
    assert.equal(logic.vbAssignScopeWordIds('t122-unknown').length, 0);
    assert.equal(logic.vbAssignScopeWordIds('core-all').length, 3);
    assert.equal(logic.vbAssignScopeWordIds('core:TOEIC Part 5·6 (문법·어휘)').length, 2);
    assert.deepEqual(logic.vbAssignScopeWordIds('selection'), ['w1']);

    // 메타 라벨
    assert.equal(logic.vbAssignScopeMeta('t122-all').label, '토익 영단어 122p 전체');
    assert.equal(logic.vbAssignScopeMeta('t122-idioms').label, '토익 영단어 122p 관용표현');
    assert.equal(logic.vbAssignScopeMeta('t122-topic:01. 채용').label, '토익 영단어 122p 01. 채용');
    assert.equal(logic.vbAssignScopeMeta('t122-topic:01. 채용|v').label, '토익 영단어 122p 01. 채용 (어휘만)');
    assert.equal(logic.vbAssignScopeMeta('t122-sub:date:RC').label, '토익 영단어 122p 기출 날짜별 · RC');
    assert.equal(logic.vbAssignScopeMeta('core-all').label, '기본 핵심 TOEIC 어휘 전체');
    assert.equal(logic.vbAssignScopeMeta('core:TOEIC Part 5·6 (문법·어휘)').label, 'Part 5·6 (문법·어휘)');
    assert.equal(logic.vbAssignScopeMeta('selection').label, '선택한 단어');

    // 그룹 판별
    assert.equal(logic.vbAssignScopeGroupFor('t122-topic:01. 채용'), 'toeic122');
    assert.equal(logic.vbAssignScopeGroupFor('core-all'), 'core');
    assert.equal(logic.vbAssignScopeGroupFor('unit:Unit 01'), 'wordbook');
    assert.equal(logic.vbAssignScopeGroupFor('selection'), 'auto');

    // 상위 그룹별 옵션 HTML
    const g122 = logic.vbAssignScopeGroupOptionsHtml('toeic122', 0);
    for (const needle of [
      'value="t122-all">토익 영단어 122p 전체 (4346개)</option>',
      'value="t122-idioms">관용표현 전체 (867개)</option>',
      'value="t122-topic-all">주제별 전체 · 관용표현 포함 (2832개)</option>',
      'value="t122-topic-all|v">주제별 전체 · 어휘만 (1978개)</option>',
      'value="t122-topic:01. 채용">01. 채용 · 관용표현 포함 (81개)</option>',
      'value="t122-topic:01. 채용|v">01. 채용 · 어휘만 (62개)</option>',
      'value="t122-sub:date:RC">RC (145개)</option>',
      'value="t122-sub:review:S기출 5권 RC · 1회차">S기출 5권 RC · 1회차 (85개)</option>',
      '<optgroup label="DAY별 주제 21~23">',
      '<optgroup label="실전 정리">'
    ]) assert.ok(g122.includes(needle), `122p 옵션 누락: ${needle}`);
    const gCore = logic.vbAssignScopeGroupOptionsHtml('core', 0);
    assert.ok(gCore.includes('value="core-all">기본 핵심 TOEIC 어휘 전체 (3개)</option>'));
    assert.ok(gCore.includes('value="core:TOEIC Part 5·6 (문법·어휘)">Part 5·6 (문법·어휘) (2개)</option>'));
    // 전체 옵션 목록에도 새 그룹이 들어가고 기존 옵션이 유지된다
    const allOpts = logic.vbAssignScopeOptionsHtml(1);
    assert.ok(allOpts.includes('<option value="selection">직접 고른 단어 (1개)</option>'));
    assert.ok(allOpts.includes('<optgroup label="기본 핵심 TOEIC 어휘">'));
    assert.ok(allOpts.includes('<optgroup label="토익 영단어 122p">'));
    assert.ok(allOpts.includes('value="t122-all">토익 영단어 122p 전체 (4346개)</option>'));

    // 필터 상태 → 기본 출제 범위 변환
    state.filterGroup = 'toeic122'; state.filter122Section = 'topic'; state.filter122Topic = '01. 채용'; state.filter122IncludeIdioms = true;
    assert.equal(logic.vbToeic122ScopeFromFilter(), 't122-topic:01. 채용');
    state.filter122IncludeIdioms = false;
    assert.equal(logic.vbToeic122ScopeFromFilter(), 't122-topic:01. 채용|v');
    state.filter122IncludeIdioms = true;
    state.filter122Section = 'date'; state.filter122Sub = 'RC';
    assert.equal(logic.vbToeic122ScopeFromFilter(), 't122-sub:date:RC');
    state.filter122Section = 'idioms';
    assert.equal(logic.vbToeic122ScopeFromFilter(), 't122-idioms');
  });
}

// ---------------------------------------------------------------- 3. HTML·빌드·배선
for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`${name}: 단어장 2단계 그룹 UI·122p 필터·#assign-modal 상위 그룹 선택·로더가 배선되어 있다`, () => {
    assert.ok(html.includes("const TOEIC122_CATEGORY = '토익 영단어 122p';"));
    assert.ok(html.includes("id=\"bank-group-tabs\""));
    assert.ok(html.includes("data-filter-group="));
    assert.ok(html.includes("id=\"toeic122-filter\""));
    assert.ok(html.includes("id=\"t122-topic-select\""));
    assert.ok(html.includes("id=\"t122-sub-select\""));
    assert.ok(html.includes("id=\"t122-include-idioms\""));
    assert.ok(html.includes("id=\"btn-toeic122-assign\""));
    assert.ok(html.includes("vbFilterPanelHtml()"));
    assert.ok(html.includes("id=\"af-scope-group\""));
    assert.ok(html.includes("vbAssignScopeGroupOptionsHtml"));
    assert.ok(html.includes("afScopeGroupEl.addEventListener('change'"));
    assert.ok(html.includes('<option value="토익 영단어 122p">토익 영단어 122p</option>'));
    // 122p 팩 로더
    assert.ok(html.includes("fetch('./data/toeic-122p-pack.json'"));
    assert.ok(html.includes("async function loadToeic122Pack()"));
    assert.ok(html.includes("bookSource: 'toeic-122p'"));
    assert.ok(html.includes('loadExtendedToeicPack().then(() => loadGrammarWordbookPack()).then(() => loadToeic122Pack())'));
    // 필터 로직
    assert.ok(html.includes("if (state.filterGroup === 'toeic122' && !vbToeic122Matches(w)) return false;"));
    assert.ok(html.includes("if (state.filterGroup === 'core' && CORE_CATEGORIES.indexOf(w.category) < 0) return false;"));
    assert.ok(html.includes("w.subCategory || '', w.topicCategory || ''"));
    // 기존 출제 범위 호환
    assert.ok(html.includes("state.filterCategory === WORDBOOK_CATEGORY && !vbWordbookMatches(w, state.filterBookVol || '전체', state.filterBookUnit || '전체')"));
    assert.ok(html.includes("const validSel = vbAssignScopeWordIds(afScopeSel ? afScopeSel.value : 'selection');"));
  });
}

test('v11.8.0: 빌드·공유 동기화·서비스워커·버전·문서가 일관되게 갱신됐다', () => {
  assert.equal(pkg.version, '11.8.5');
  assert.ok(pkg.scripts['test:unit'].includes('tests/unit/v118_toeic_master_categories.test.mjs'));
  assert.ok(buildScript.includes("'data/toeic-122p-pack.json'"));
  assert.ok(buildScript.includes('sharedPack') && buildScript.includes('toeic-122p-pack.json mismatch'));
  assert.ok(syncScript.includes("export const DATA_FILES = ['toeic-122p-pack.json', 'word-net.json', 'lc-pack.json'];"));
  assert.ok(syncScript.includes('tutor/data') && syncScript.includes('student/data'));
  const tutorSw = read('tutor/sw.js');
  const studentSw = read('student/sw.js');
  assert.ok(tutorSw.includes("const CACHE_NAME = 'vocabridge-tutor-v11-8-4';"));
  assert.ok(studentSw.includes("const CACHE_NAME = 'vocabridge-student-v11-8-4';"));
  assert.ok(tutorSw.includes("'./data/toeic-122p-pack.json'"));
  assert.ok(studentSw.includes("'./data/toeic-122p-pack.json'"));
  const rootHtml = read('index.html');
  assert.ok(rootHtml.includes('<footer>VocaBridge v11.8.5</footer>'));
  const readme = read('README.md');
  assert.ok(readme.startsWith('# VocaBridge v11.8.5'));
  assert.ok(readme.includes('v118_toeic_master_categories.test.mjs'));
  assert.ok(readme.includes('4,346'));
  const gemini = read('GEMINI.md');
  assert.ok(gemini.includes('v11.8.3'));
  assert.ok(gemini.includes('toeic-122p-pack.json'));
});
