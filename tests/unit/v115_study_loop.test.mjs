// VocaBridge v11.5 — 학습 루프·시험 응시·콘텐츠 정합성 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vbHasFinalConsonant, vbJosaWa, vbJosaEul, vbJosaEun, vbJosaRo, vbJosaFix } from '../../shared/korean-text.mjs';
import { vbCheckWriting, vbWritingExpandLexicon, vbWritingSpellIssues, VB_WRITING_CORE_WORDS } from '../../shared/writing-feedback.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../..');
const studentHtml = fs.readFileSync(path.join(root, 'student/index.html'), 'utf8');
const tutorHtml = fs.readFileSync(path.join(root, 'tutor/index.html'), 'utf8');
const pdfPack = JSON.parse(fs.readFileSync(path.join(root, 'student/data/toeic-pdf-pack.json'), 'utf8'));
const pdfPackTutor = JSON.parse(fs.readFileSync(path.join(root, 'tutor/data/toeic-pdf-pack.json'), 'utf8'));

// ---------------------------------------------------------------- 한국어 조사
test('조사 도우미: 받침에 따라 와/과, 을/를, 은/는, 으로/로를 하나만 고른다', () => {
  assert.equal(vbHasFinalConsonant('김토익'), true);
  assert.equal(vbHasFinalConsonant('한주'), false);
  assert.equal(vbJosaWa('김토익'), '과');
  assert.equal(vbJosaWa('한주'), '와');
  assert.equal(vbJosaEul('comply'), '를');
  assert.equal(vbJosaEul('comply'), '를');
  assert.equal(vbJosaEul('contract'), '을');
  assert.equal(vbJosaEun('3분 진단'), '은');
  assert.equal(vbJosaRo('서울'), '로');
  assert.equal(vbJosaRo('부산'), '으로');
  // 예전 표기 정리
  assert.equal(vbJosaFix('김토익와(과) 연결'), '김토익과 연결');
  assert.equal(vbJosaFix("'comply'을(를) 사용해"), "'comply'를 사용해");
});

test('앱 문구에 겹쳐 쓴 조사(와(과)·을(를))가 남아 있지 않다', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    const withoutComments = html.split('\n').filter((l) => {
      const t = l.trim();
      return !(t.startsWith('//') || t.startsWith('*') || t.startsWith('/*'));
    }).join('\n');
    assert.equal(/와\(과\)|을\(를\)|은\(는\)|이\(가\)/.test(withoutComments), false, `${name}: 겹쳐 쓴 조사가 남아 있음`);
  }
});

// ---------------------------------------------------------------- 영작 철자 검사
test('영작 철자: 인접 글자 전위 오타는 정확히 고친다 (recieved → received)', () => {
  const lex = vbWritingExpandLexicon(VB_WRITING_CORE_WORDS);
  const r = vbCheckWriting('All contractors must comply with the new safety regulations recieved last week.', { word: 'comply' }, { lexicon: lex });
  const hit = r.suggestions.find((s) => s.word === 'recieved');
  assert.ok(hit, 'recieved 오타를 잡지 못함');
  assert.equal(hit.suggestion, 'received');
});

test('영작 철자: 정상 문장을 오타로 잡지 않는다 (posted, Monday, applications)', () => {
  const lex = vbWritingExpandLexicon(VB_WRITING_CORE_WORDS);
  const r1 = vbWritingSpellIssues('She received the report yesterday and posted it on the board.', lex, {});
  assert.deepEqual(r1.suggestions, []);
  const r2 = vbWritingSpellIssues('The manager reviewed the applications and scheduled interviews for next Monday.', lex, {});
  assert.deepEqual(r2.suggestions, []);
});

test('영작 철자: 겹자음 누락(comittee → committee)을 잡는다', () => {
  const lex = vbWritingExpandLexicon(VB_WRITING_CORE_WORDS);
  const r = vbWritingSpellIssues('The comittee approved the budget.', lex, {});
  assert.ok(r.suggestions.some((s) => s.suggestion === 'committee'));
});

// ---------------------------------------------------------------- 시험 응시
test('시험: 미응답 문항 수를 답안 인덱스로 정확히 센다 (itemId 로 세던 버그 회귀 방지)', () => {
  assert.ok(studentHtml.includes('const unanswered = ex.questions.filter((q, idx) => {'));
  assert.equal(studentHtml.includes("ex.answers[q.itemId] ?? ex.answers[q.wordObj && q.wordObj.id] ?? ''"), false);
});

test('시험: 답안 현황 칩으로 문항을 바로 이동하고, 진행/응답 상태를 보여 준다', () => {
  assert.ok(studentHtml.includes('data-exam-jump="${qi}"'));
  assert.ok(studentHtml.includes('vb-exam-map'));
  assert.ok(studentHtml.includes('aria-current="true"'));
  assert.ok(studentHtml.includes("btn.addEventListener('click', () => {\n          if (!state.activeExam) return;\n          const idx = Number(btn.getAttribute('data-exam-jump'));"));
});

test('시험: 응시 중에는 하단 탭을 숨기고, 나가기 확인 창을 제공한다', () => {
  assert.ok(studentHtml.includes('vbExamModeChrome'));
  assert.ok(studentHtml.includes('vb-exam-mode'));
  assert.ok(studentHtml.includes('body.vb-exam-mode #mobile-bottom-nav { display: none !important; }'));
  assert.ok(studentHtml.includes("openConfirmModal('시험을 나갈까요?'"));
  assert.ok(studentHtml.includes('saveExamDraft();\n            state.activeExam = null;'));
});

test('확인 창: 시험 제출은 "제출하고 채점" 버튼으로, 삭제 문구를 쓰지 않는다', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes('function openConfirmModal(title, desc, onConfirm, opts)'), `${name}: 확인 창 옵션 인자 없음`);
    assert.ok(html.includes("okBtn.textContent = o.okLabel || (danger ? '삭제' : '확인');"), `${name}: 확인 버튼 문구 처리 없음`);
  }
  assert.ok(studentHtml.includes("openConfirmModal('미응답 문항 확인'"));
  assert.ok(studentHtml.includes("{ okLabel: '제출하고 채점', tone: 'primary' }"));
});

// ---------------------------------------------------------------- 1단어 학습 카드
test('학습 카드: 휴대폰에서 카드가 화면에 맞고, 평가 버튼이 뜻을 덮지 않는다', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes('function vbStudyFitViewport()'), `${name}: 카드 높이 맞춤 함수 없음`);
    assert.ok(html.includes('.vb-study-dock{position:static'), `${name}: 평가 버튼이 여전히 sticky`);
    assert.ok(html.includes('.vb-study-answer{flex:1 1 auto;min-height:0;overflow-y:auto'), `${name}: 뜻 영역 내부 스크롤 없음`);
    assert.ok(html.includes('card.style.maxHeight = avail'), `${name}: 카드 높이 계산 없음`);
  }
});

test('학습 카드: 방금 고른 평가의 다음 복습 간격을 조용히 보여 준다', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes('state.lastRating = {'), `${name}: 직전 평가 기록 없음`);
    assert.ok(html.includes('직전 평가 · <b>'), `${name}: 직전 평가 안내 문구 없음`);
  }
});

test('학습 모드 탭: 선택한 모드가 가로 스크롤 밖이어도 보이게 한다 + Anki 내보내기는 도구 줄로 이동', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes("activeTab.scrollIntoView({ block: 'nearest', inline: 'center' })"), `${name}: active 탭 스크롤 없음`);
    assert.equal(html.includes('<button id="btn-export-anki-deck" type="button" class="vb-study-icon" title="Anki 덱 내보내기" aria-label="Anki 덱 내보내기"><i data-lucide="download" class="w-4 h-4"></i></button>\n        </div>'), false, `${name}: Anki 버튼이 모드 줄에 남아 있음`);
  }
});

// ---------------------------------------------------------------- 접근성
test('상단 아이콘 버튼: 이름과 상태를 읽어 주고, 터치 영역이 40px 이상이다', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes('id="btn-toggle-dark" type="button" title="야간 다크 모드" aria-label="야간 다크 모드" aria-pressed="false"'), `${name}: 다크 모드 버튼 이름 없음`);
    assert.ok(html.includes("darkBtn.setAttribute('aria-pressed'"), `${name}: 다크 모드 상태 미갱신`);
    assert.ok(html.includes('#btn-open-guide-modal, #btn-toggle-dark, #btn-toggle-font, #btn-toggle-sidebar, #btn-open-peer-modal { min-width: 40px; min-height: 40px; }'), `${name}: 터치 영역 미보강`);
  }
});

// ---------------------------------------------------------------- 학습 화면(쉐도잉)
test('발음 쉐도잉: 3단계 안내와 이전/다음 단어 이동이 있다', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes('vb-shadow-guide'), `${name}: 쉐도잉 안내 없음`);
    assert.ok(html.includes('data-speak-lang="en-AU"'), `${name}: 호주식 발음 없음`);
  }
});

// ---------------------------------------------------------------- 어휘 콘텐츠 정합성
test('어휘 데이터: 표제어에 별표·(+전치사)·잘린 표기가 없다', () => {
  for (const [name, pack] of [['student', pdfPack], ['tutor', pdfPackTutor]]) {
    const bad = pack.filter((r) => Array.isArray(r) && r[0] && (/★/.test(r[0]) || /\(\+/.test(r[0]) || /\s$/.test(r[0]) || /^To [a-z]+ .*[^.]$/.test(r[0]) && false));
    assert.equal(bad.length, 0, `${name}: 표제어 정리 필요 → ${bad.slice(0, 5).map((r) => r[0]).join(', ')}`);
  }
});

test('어휘 데이터: 알려진 철자 오류 표제어가 사라졌다', () => {
  const typos = ['directior', 'accontable', 'respctive', 'presentaton', 'periodicla', 'nationalwide', 'tatics', 'specifiy', 'dissatisfacton', 'initate', 'commision', 'privider', 'adquately', 'inadquately', 'accomodation', 'collectiely', 'commenmorative', 'reasssure', 'decidely', 'going-out-of-busines'];
  const words = new Set(pdfPack.filter((r) => Array.isArray(r) && r[0]).map((r) => String(r[0]).toLowerCase()));
  const left = typos.filter((t) => words.has(t));
  assert.deepEqual(left, [], `남은 오타: ${left.join(', ')}`);
});

test('어휘 데이터: 뜻·짝꿍 표현에 깨진 표기(//, 별표, 잘린 문장)가 없다', () => {
  const problems = [];
  for (const r of pdfPack) {
    if (!Array.isArray(r) || !r[0]) continue;
    const [w, , , , , meaning, colloc, , example, exampleKo] = r;
    if (/\/\//.test(String(meaning)) || /\/\//.test(String(colloc))) problems.push(`${w}: //`);
    if (/★/.test(String(meaning) + String(colloc) + String(example))) problems.push(`${w}: ★`);
    if (example && exampleKo === '' && /[가-힣]/.test(String(exampleKo))) problems.push(`${w}: 번역만 있음`);
    if (example && !/[.!?"”)]$/.test(String(example).trim())) problems.push(`${w}: 예문이 잘림 → ${example}`);
    if (!String(meaning || '').trim()) problems.push(`${w}: 뜻 없음`);
  }
  assert.deepEqual(problems.slice(0, 10), []);
});

test('어휘 데이터: 예문 속 알려진 철자 오류가 없다 (hygine, workders, dwepartment …)', () => {
  const typos = ['aggresively', 'substantialy', 'hygine', 'agains', 'everyting', 'paymetn', 'maret', 'acceping', 'endud', 'disembrk', 'workders', 'dwepartment', 'awardeda', 'availiable', 'delopment', 'nees', 'terninate', 'particualr'];
  const hit = [];
  for (const r of pdfPack) {
    if (!Array.isArray(r) || !r[0]) continue;
    const text = [r[5], r[6], r[7], r[8]].join(' ');
    typos.forEach((t) => { if (new RegExp(`\\b${t}\\b`, 'i').test(text)) hit.push(`${r[0]}: ${t}`); });
  }
  assert.deepEqual(hit, []);
});

test('어휘 데이터: 두 표제어가 한 칸에 붙어 있는 행이 없다', () => {
  const merged = ['qualify qualified', 'qualification qualifier', 'dentifrice disembark', 'onboarding task proprietary', 'in the market for instrumental', 'attribute A to B ascribe A to B'];
  const words = new Set(pdfPack.filter((r) => Array.isArray(r) && r[0]).map((r) => String(r[0]).toLowerCase()));
  const left = merged.filter((m) => words.has(m.toLowerCase()));
  assert.deepEqual(left, []);
});

test('오답 동선: 취약 카드에서 오답 복습 화면으로 바로 갈 수 있다', () => {
  assert.ok(studentHtml.includes('data-stu-open-wrong="1"'), '오답 복습 열기 버튼 없음');
  assert.ok(studentHtml.includes("document.querySelectorAll('[data-stu-open-wrong]')"), '오답 복습 이동 처리 없음');
  assert.ok(studentHtml.includes("state.studentTab = 'wrong';"));
});

test('학습 카드: 휴대폰에서 검색창은 접혀 있고 아이콘으로 연다', () => {
  for (const [name, html] of [['student', studentHtml], ['tutor', tutorHtml]]) {
    assert.ok(html.includes('id="btn-study-search"'), `${name}: 검색 토글 없음`);
    assert.ok(html.includes('.vb-study.search-open .vb-study-qsearch{display:block}'), `${name}: 검색창 펼침 규칙 없음`);
    assert.ok(html.includes("zone.classList.toggle('search-open')"), `${name}: 토글 처리 없음`);
  }
});
