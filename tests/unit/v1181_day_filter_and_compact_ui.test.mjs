// VocaBridge v11.8.1 — DAY 1·2·3 빈 결과 버그 수정 · 상단 카테고리 필터 컴팩트 개편 회귀 테스트
//   토익 122p · 기본 핵심 · 교재 워드북 각 스코프에서 DAY 1·2·3 이 0건이 되지 않는지,
//   #bank-day-select 옵션 수가 현재 스코프 단어 수에 맞춰 동적으로 제한되는지,
//   day-range-modal 이 현재 카테고리 스코프 기준으로 출제되는지, 컴팩트 필터 UI·품사 '기타' 숨김을 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const pkg = JSON.parse(read('package.json'));
const pack122 = JSON.parse(read('shared/toeic-122p-pack.json'));
const packWb = JSON.parse(read('tutor/data/grammar-wordbook-pack.json'));
const tutorHtml = read('tutor/index.html');
const studentHtml = read('student/index.html');

const WB_CAT = '교재 워드북 (U01~16)';
const T122_CAT = '토익 영단어 122p';

function extractFn(html, signature) {
  const a = html.indexOf(signature);
  assert.ok(a >= 0, `함수 없음: ${signature}`);
  const b = html.indexOf('{', a);
  let depth = 0;
  let i = b;
  for (; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') { depth--; if (depth === 0) break; }
  }
  return html.slice(a, i + 1);
}

function sliceBetween(html, begin, end) {
  const a = html.indexOf(begin);
  assert.ok(a >= 0, `마커 없음: ${begin.slice(0, 40)}`);
  const b = html.indexOf(end, a);
  assert.ok(b > a, `끝 마커 없음: ${end.slice(0, 40)}`);
  return html.slice(a, b);
}

// 실제 앱의 단어 배열 순서처럼 기존 핵심 단어 → 교재 워드북 → 토익 122p 순으로 쌓아 둔다.
// (v11.8.0 버그는 state.words 맨 앞 30개를 먼저 잘라내서 뒤쪽 카테고리가 DAY 1~3 전부 0건이 되었다)
function makeHarness(html) {
  const logicSrc = sliceBetween(html, "const WORDBOOK_CATEGORY = '교재 워드북 (U01~16)';", '    const CATEGORIES = [');
  const daySrc = sliceBetween(html, '    const WORDS_PER_DAY = 30;', '    function formatTime(sec) {');
  const sbSrc = extractFn(html, 'function computeSearchBlob(w) {');
  const computeSearchBlob = new Function(`${sbSrc}; return computeSearchBlob;`)();

  const coreCats = [
    'TOEIC Part 5·6 (문법·어휘)', 'TOEIC Part 7 (독해·비즈니스)', 'TOEIC LC (Part 1~4 듣기)',
    'TOEIC 900+ (고급 독해)', 'TOEIC Part 7 (기술·산업·환경)', 'TOEIC Part 5·6 (연결어·어법)',
    '관용표현', 'TOEIC 실전 LC/RC 리뷰', 'TOEIC 패러프레이징 핵심쌍', 'TOEIC 혼동어휘 1:1 비교',
    'LC Part 1·2 실전 패턴'
  ];
  const core = Array.from({ length: 120 }, (_, i) => ({
    id: 'core-' + i, word: 'coreword' + i, meaning: '핵심' + i,
    pos: i % 3 === 0 ? '기타' : '명사 (n.)',
    category: coreCats[i % coreCats.length], difficulty: ['필수', '빈출', '고난도'][i % 3],
    prepositions: [], exampleEn: ''
  }));
  const wb = packWb.words.map((x) => ({ ...x }));
  const t122 = pack122.words.map((x) => ({
    id: x.id, word: x.word, meaning: x.meaning, pos: x.pos,
    category: T122_CAT, bookSource: 'toeic-122p', difficulty: x.difficulty || '필수',
    kind: x.kind, section: x.section, subCategory: x.subCategory,
    topicCategory: x.topicCategory || (x.section === 'topic' ? x.subCategory : ''),
    exampleEn: x.exampleEn || '', exampleKo: x.exampleKo || '', example: x.example || '',
    idiom: x.idiom || '', idiomMeaning: x.idiomMeaning || '',
    prepositions: [], stressIdx: 0, syllables: []
  }));
  const words = [...core, ...wb, ...t122];
  for (const w of words) w._sb = computeSearchBlob(w);

  const state = {
    words, selectedWordIds: [], filterCategory: '전체', filterGroup: 'all',
    filter122Section: 'topic', filter122Topic: '전체', filter122Sub: '전체', filter122IncludeIdioms: true,
    filterBookVol: '전체', filterBookUnit: '전체', filterDifficulty: '전체', filterDay: '전체', searchQuery: ''
  };
  const api = new Function('state', 'computeSearchBlob', `
    ${logicSrc}
    ${daySrc}
    return { TOEIC122_CATEGORY, CORE_CATEGORIES, TOEIC122_SECTIONS, TOEIC122_TOPICS, WORDBOOK_CATEGORY,
      WORDBOOK_VOLS, WORDBOOK_UNITS, getWordsForCurrentScope, getFilteredWords, vbScopeMaxDay,
      vbNormalizeDayFilter, vbDaySelectOptionsHtml, vbDayRangePool, vbDayScopeInfo, vbHideGenericPos };
  `)(state, computeSearchBlob);
  return { state, ...api };
}

for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
  test(`${name}: 토익 122p·기본 핵심·교재 워드북 스코프에서 DAY 1·2·3 필터가 절대 0건이 아니다`, () => {
    const h = makeHarness(html);
    const { state, getFilteredWords, getWordsForCurrentScope } = h;

    // 전체
    state.filterGroup = 'all'; state.filterCategory = '전체'; state.filterDay = '전체';
    assert.equal(getWordsForCurrentScope().length, 120 + 446 + 4346);
    for (const d of ['1', '2', '3']) {
      state.filterDay = d;
      assert.equal(getFilteredWords().length, 30, `전체 DAY ${d}`);
    }

    // 토익 영단어 122p — 주제별 전체
    state.filterGroup = 'toeic122'; state.filterCategory = T122_CAT;
    state.filter122Section = 'topic'; state.filter122Topic = '전체'; state.filter122IncludeIdioms = true;
    assert.equal(getWordsForCurrentScope().length, 2832);
    for (const d of ['1', '2', '3']) {
      state.filterDay = d;
      const got = getFilteredWords();
      assert.equal(got.length, 30, `122p 주제별 전체 DAY ${d}`);
      assert.ok(got.every((w) => w.category === T122_CAT));
    }

    // 토익 영단어 122p — 세부 주제 01. 채용(81개): DAY 1=30, DAY 2=30, DAY 3=21
    state.filter122Topic = '01. 채용';
    assert.equal(getWordsForCurrentScope().length, 81);
    state.filterDay = '1'; assert.equal(getFilteredWords().length, 30, '122p 01. 채용 DAY 1');
    state.filterDay = '2'; assert.equal(getFilteredWords().length, 30, '122p 01. 채용 DAY 2');
    state.filterDay = '3'; assert.equal(getFilteredWords().length, 21, '122p 01. 채용 DAY 3');
    assert.ok(getFilteredWords().every((w) => w.topicCategory === '01. 채용' || w.subCategory === '01. 채용' || w.topicCategory === '01. 채용'));

    // 관용표현 제외(어휘만 62개): DAY 1=30, DAY 2=30, DAY 3=2
    state.filter122IncludeIdioms = false;
    assert.equal(getWordsForCurrentScope().length, 62);
    state.filterDay = '1'; assert.equal(getFilteredWords().length, 30);
    state.filterDay = '2'; assert.equal(getFilteredWords().length, 30);
    state.filterDay = '3'; assert.equal(getFilteredWords().length, 2);
    state.filter122IncludeIdioms = true;

    // 토익 영단어 122p — 관용표현 섹션
    state.filter122Section = 'idioms'; state.filter122Topic = '전체';
    assert.equal(getWordsForCurrentScope().length, 867);
    for (const d of ['1', '2', '3']) {
      state.filterDay = d;
      assert.equal(getFilteredWords().length, 30, `122p 관용표현 DAY ${d}`);
    }

    // 기본 핵심 — 핵심 단어 120개(모의 데이터)의 DAY 1·2·3
    state.filterGroup = 'core'; state.filterCategory = '전체';
    assert.equal(getWordsForCurrentScope().length, 120);
    for (const d of ['1', '2', '3']) {
      state.filterDay = d;
      assert.equal(getFilteredWords().length, 30, `기본 핵심 DAY ${d}`);
    }
    // 기본 핵심 — 단일 카테고리(11개)면 maxDay=1, DAY 3 은 자동으로 '전체'로 리셋
    state.filterCategory = 'TOEIC Part 5·6 (문법·어휘)';
    assert.equal(h.vbScopeMaxDay(), 1);
    state.filterDay = '3';
    assert.equal(h.vbNormalizeDayFilter(), '전체');
    assert.equal(state.filterDay, '전체');
    assert.equal(getFilteredWords().length, 11);

    // 교재 워드북 — 전체 446개: DAY 1·2·3 각 30개
    state.filterGroup = 'wordbook'; state.filterCategory = WB_CAT;
    state.filterBookVol = '전체'; state.filterBookUnit = '전체';
    assert.equal(getWordsForCurrentScope().length, 446);
    for (const d of ['1', '2', '3']) {
      state.filterDay = d;
      assert.equal(getFilteredWords().length, 30, `교재 워드북 DAY ${d}`);
    }
    // 교재 워드북 — Vol.1 128개: maxDay=5, DAY 5=8개
    state.filterBookVol = 'Vol.1';
    assert.equal(h.vbScopeMaxDay(), 5);
    state.filterDay = '5';
    assert.equal(getFilteredWords().length, 8, '교재 워드북 Vol.1 DAY 5');
    state.filterBookVol = '전체';
    state.filterDay = '전체';
  });

  test(`${name}: #bank-day-select 옵션 수가 현재 스코프 단어 수에 맞춰 동적으로 제한되고 초과 DAY는 리셋된다`, () => {
    const h = makeHarness(html);
    const { state, vbDaySelectOptionsHtml } = h;
    const optionCount = () => (vbDaySelectOptionsHtml().match(/<option /g) || []).length;

    // 토익 122p 주제별 전체 2832개 → ceil(2832/30)=95 → 전체 + 95 = 96개
    state.filterGroup = 'toeic122'; state.filterCategory = T122_CAT;
    state.filter122Section = 'topic'; state.filter122Topic = '전체'; state.filter122IncludeIdioms = true;
    assert.equal(h.vbScopeMaxDay(), 95);
    assert.equal(optionCount(), 96);
    assert.ok(vbDaySelectOptionsHtml().includes('>DAY 95</option>'));
    assert.equal(vbDaySelectOptionsHtml().includes('>DAY 96</option>'), false);

    // 01. 채용 81개 → ceil(81/30)=3 → 전체 + DAY 1~3 = 4개
    state.filter122Topic = '01. 채용';
    assert.equal(h.vbScopeMaxDay(), 3);
    assert.equal(optionCount(), 4);
    assert.ok(vbDaySelectOptionsHtml().includes('>DAY 3</option>'));
    assert.equal(vbDaySelectOptionsHtml().includes('>DAY 4</option>'), false);

    // 교재 워드북 전체 446개 → ceil(446/30)=15 → 16개
    state.filterGroup = 'wordbook'; state.filterCategory = WB_CAT;
    state.filterBookVol = '전체'; state.filterBookUnit = '전체';
    assert.equal(h.vbScopeMaxDay(), 15);
    assert.equal(optionCount(), 16);
    assert.ok(vbDaySelectOptionsHtml().includes('>DAY 15</option>'));
    assert.equal(vbDaySelectOptionsHtml().includes('>DAY 16</option>'), false);

    // 교재 워드북 Unit 01 (34개) → ceil(34/30)=2 → 3개, DAY 3 없음
    state.filterBookUnit = 'Unit 01';
    assert.equal(h.getWordsForCurrentScope().length, 34);
    assert.equal(h.vbScopeMaxDay(), 2);
    assert.equal(optionCount(), 3);
    assert.equal(vbDaySelectOptionsHtml().includes('>DAY 3</option>'), false);

    // 기본 핵심 120개 → 4일
    state.filterGroup = 'core'; state.filterCategory = '전체';
    assert.equal(h.vbScopeMaxDay(), 4);
    assert.equal(optionCount(), 5);

    // 선택 중인 DAY 가 범위를 넘으면 '전체'로 자동 리셋
    state.filterDay = '4';
    assert.equal(h.vbNormalizeDayFilter(), '4');
    state.filterCategory = 'TOEIC Part 5·6 (문법·어휘)'; // 11개 → maxDay 1
    state.filterDay = '4';
    assert.equal(h.vbNormalizeDayFilter(), '전체');
    assert.equal(state.filterDay, '전체');

    // HTML 은 예전처럼 state.words 전체 길이로 유령 DAY 를 만들지 않고 헬퍼를 쓴다
    assert.ok(html.includes('id="bank-day-select"'));
    assert.ok(html.includes('${vbDaySelectOptionsHtml()}'));
    assert.equal(html.includes('Math.ceil(state.words.length / WORDS_PER_DAY)'), false);
  });

  test(`${name}: day-range-modal 이 현재 선택 카테고리 스코프 기준으로 maxDay를 계산하고 그 스코프에서 DAY를 추출한다`, () => {
    const h = makeHarness(html);
    const { state } = h;

    // 토익 122p 01. 채용 81개 → maxDay 3, 모달 안내 문구에 스코프 표시
    state.filterGroup = 'toeic122'; state.filterCategory = T122_CAT;
    state.filter122Section = 'topic'; state.filter122Topic = '01. 채용'; state.filter122IncludeIdioms = true;
    let info = h.vbDayScopeInfo();
    assert.equal(info.words.length, 81);
    assert.equal(info.maxDay, 3);
    assert.ok(info.label.includes('토익 영단어 122p'));
    assert.ok(info.label.includes('01. 채용'));
    assert.equal(h.vbDayRangePool(info.words, 1, 1).length, 30);
    assert.equal(h.vbDayRangePool(info.words, 2, 3).length, 51);
    assert.ok(h.vbDayRangePool(info.words, 1, 3).every((w) => w.category === T122_CAT));
    assert.ok(h.vbDayRangePool(info.words, 1, 3).every((w) => w.subCategory === '01. 채용' || w.topicCategory === '01. 채용'));

    // 교재 워드북 Vol.1 Unit 03 (32개) → maxDay 2
    state.filterGroup = 'wordbook'; state.filterCategory = WB_CAT;
    state.filterBookVol = 'Vol.1'; state.filterBookUnit = 'Unit 03';
    info = h.vbDayScopeInfo();
    assert.equal(info.words.length, 32);
    assert.equal(info.maxDay, 2);
    assert.ok(info.label.includes('교재 워드북'));
    assert.ok(info.label.includes('U03'));
    assert.equal(h.vbDayRangePool(info.words, 1, 2).length, 32);
    assert.equal(h.vbDayRangePool(info.words, 2, 2).length, 2);

    // 기본 핵심 120개 → maxDay 4, DAY 1~3 = 90개
    state.filterGroup = 'core'; state.filterCategory = '전체';
    info = h.vbDayScopeInfo();
    assert.equal(info.words.length, 120);
    assert.equal(info.maxDay, 4);
    assert.ok(info.label.includes('기본 핵심'));
    assert.equal(h.vbDayRangePool(info.words, 1, 3).length, 90);

    // 전체 → 라벨 '전체'
    state.filterGroup = 'all'; state.filterCategory = '전체';
    info = h.vbDayScopeInfo();
    assert.equal(info.label, '전체');
    assert.equal(info.words.length, 120 + 446 + 4346);
    assert.equal(info.maxDay, Math.ceil((120 + 446 + 4346) / 30));

    // 모달 HTML·제출 로직 배선 확인
    assert.ok(html.includes('id="day-range-scope-note"'));
    assert.ok(html.includes('vbDayScopeInfo()'));
    assert.ok(html.includes('vbDayRangePool(scopeInfo.words, sDay, eDay)'));
    assert.equal(html.includes('const endIdx = Math.min(state.words.length, eDay * WORDS_PER_DAY);'), false);
    assert.ok(html.includes("출제 범위: ${scopeInfo.label}"));
  });

  test(`${name}: 상단 카테고리 필터가 3단 컴팩트 UI로 정리되고 품사 '기타' 배지를 숨긴다`, () => {
    // 그룹 탭은 네 칸을 고르게 나눈 전환 버튼 (모바일에서 잘림 없음)
    if (name === 'tutor') assert.match(html, /<div[^>]*id="bank-group-tabs"[^>]*vb-seg|<div[^>]*vb-seg[^>]*id="bank-group-tabs"/);
    else assert.ok(html.includes('id="bank-group-tabs"'));
    assert.equal(html.includes('class="vb-scroll-x items-center gap-1.5 -mx-1 px-1 py-0.5" id="bank-group-tabs"'), false);
    // 122p: 별도 6개 섹션 칩 줄 제거 → 섹션 드롭다운 + 주제/세부 드롭다운 + 관용표현 포함 + 시험 만들기
    assert.ok(html.includes('id="t122-section-select"'));
    assert.ok(html.includes('data-toeic122-section='));
    assert.equal(html.includes('data-122-section'), false);
    assert.ok(html.includes('id="t122-topic-select"'));
    assert.ok(html.includes('id="t122-sub-select"'));
    assert.ok(html.includes('id="t122-include-idioms"'));
    assert.ok(html.includes('id="btn-toeic122-assign"'));
    assert.ok(html.includes('id="toeic122-filter"'));
    // 중복 요약 문구 줄 제거
    assert.equal(html.includes("(관용표현 ${inc ? '포함' : '제외'})"), false);
    // 기본 핵심: 칩 대신 컴팩트 드롭다운
    assert.ok(html.includes('id="core-category-select"'));
    assert.ok(html.includes('data-filter-cat='));
    // 교재 워드북: Vol·Unit 드롭다운 1줄 바
    assert.ok(html.includes('id="wordbook-unit-filter"'));
    assert.ok(html.includes('id="wordbook-vol-select"'));
    assert.ok(html.includes('id="wordbook-unit-select"'));
    assert.ok(html.includes('data-book-vol="전체"'));
    assert.ok(html.includes('data-book-unit="전체"'));
    assert.ok(html.includes('id="btn-wordbook-assign"'));
    // 예전 2중 패널(섹션 칩 6개 줄 / Vol 칩 줄 / Unit 칩 줄)의 잔재가 없다
    assert.equal(html.includes('data-122-section'), false);
    assert.equal(html.includes('data-book-vol="Vol.1" class="vb-pill'), false);

    // 품사 '기타' 숨김
    const h = makeHarness(html);
    assert.equal(h.vbHideGenericPos('기타'), true);
    assert.equal(h.vbHideGenericPos('기타 '), true);
    assert.equal(h.vbHideGenericPos(''), true);
    assert.equal(h.vbHideGenericPos('명사 (n.)'), false);
    assert.equal(h.vbHideGenericPos('동사 (v.)'), false);
    assert.ok(html.includes('vbHideGenericPos(w.pos)'));
  });
}

test('v11.8.1: 빌드·버전·문서·테스트 목록이 일관되게 갱신됐다', () => {
  assert.equal(pkg.version, '11.8.5');
  assert.ok(pkg.scripts['test:unit'].includes('tests/unit/v1181_day_filter_and_compact_ui.test.mjs'));
  assert.ok(read('tutor/sw.js').includes("const CACHE_NAME = 'vocabridge-tutor-v11-8-4';"));
  assert.ok(read('student/sw.js').includes("const CACHE_NAME = 'vocabridge-student-v11-8-4';"));
  assert.ok(read('index.html').includes('<footer>VocaBridge v11.8.5</footer>'));
  const readme = read('README.md');
  assert.ok(readme.startsWith('# VocaBridge v11.8.5'));
  assert.ok(readme.includes('v1181_day_filter_and_compact_ui.test.mjs'));
  assert.ok(readme.includes('v1182_account_isolation.test.mjs'));
  const gemini = read('GEMINI.md');
  assert.ok(gemini.includes('v11.8.3'));
  assert.ok(gemini.includes('getWordsForCurrentScope'));
});
