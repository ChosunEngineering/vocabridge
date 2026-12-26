// v11.3 회귀: A4 인쇄 한 벌 출력 · 첫 화면 예시 데이터 제거 · 단어/문항 데이터 정제 · 라벨 대비
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GRAMMAR_UNITS } from '../../shared/grammar-engine.mjs';
import { vbFamilyKey, vbGroupWordFamilyByPos } from '../../shared/vocab-forms.mjs';
import { buildVocabPart5PrintSheetHtml as buildSheet } from '../../shared/report-ui.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const APPS = ['student/index.html', 'tutor/index.html'];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/** 앱 HTML 안의 `const NAME = [ ... ]` 리터럴을 실제 배열로 읽는다. */
function readArray(html, name) {
  const startMark = `const ${name} = [`;
  const i = html.indexOf(startMark);
  assert.ok(i >= 0, `${name} not found`);
  let j = i + startMark.length - 1;
  let depth = 0, inStr = false, q = '', esc = false;
  for (; j < html.length; j++) {
    const c = html[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === q) inStr = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = true; q = c; continue; }
    if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) { j++; break; } }
  }
  return JSON.parse(html.slice(i + startMark.length - 1, j));
}

test('print: 정답이 표제어와 같아도 해설지에 단어가 두 번 찍히지 않는다', () => {
  const pool = [
    { id: 'w1', word: 'comply', pos: '동사 (v.)', meaning: '(규정 등에) 따르다', exampleEn: 'All staff must comply with the safety rules.', exampleKo: '전 직원은 안전 수칙을 준수해야 한다.' },
    { id: 'w2', word: 'submit', pos: '동사 (v.)', meaning: '제출하다', exampleEn: 'Please submit the report by Friday.', exampleKo: '금요일까지 보고서를 제출하세요.' },
    { id: 'w3', word: 'postpone', pos: '동사 (v.)', meaning: '연기하다', exampleEn: 'They postponed the meeting.', exampleKo: '그들은 회의를 연기했다.' },
    { id: 'w4', word: 'approve', pos: '동사 (v.)', meaning: '승인하다', exampleEn: 'The director approved the plan.', exampleKo: '이사가 계획을 승인했다.' }
  ];
  const html = buildSheet({ title: '인쇄 회귀', studentName: '테스트', wordsList: [pool[0]], pool, format: 'part5_answer' });
  assert.ok(html.includes('(정답 · 해설지)'));
  assert.ok(!/comply\\s*comply/i.test(html.replace(/<[^>]+>/g, ' ')), '정답과 표제어가 중복 출력됨');
});

test('print: 공용 인쇄 모듈은 미리보기와 인쇄 영역을 한 함수로 채운다', () => {
  const shared = fs.readFileSync(path.join(ROOT, 'shared/report-ui.mjs'), 'utf8');
  assert.ok(shared.includes('export function vbShowPrintSheet('));
  assert.ok(shared.includes("document.body.classList.add('vb-printing')"));
  for (const rel of APPS) {
    const html = read(rel);
    assert.ok(html.includes('vbShowPrintSheet(sheetHtml)'), `${rel}: 인쇄 시트 주입이 한 곳으로 모이지 않음`);
    assert.ok(!html.includes("getElementById('print-sheet-area').innerHTML"), `${rel}: 인쇄 영역 직접 주입이 남아 있음`);
    assert.ok(html.includes("document.body.classList.remove('vb-printing')"));
  }
});

test('print: @media print 규칙은 앱마다 한 벌이고, 인쇄 시트만 출력한다', () => {
  for (const rel of APPS) {
    const html = read(rel);
    const blocks = html.match(/@media print\s*\{/g) || [];
    assert.equal(blocks.length, 1, `${rel}: @media print 블록이 ${blocks.length}개 (한 벌이어야 함)`);
    assert.ok(html.includes('body.vb-printing > *:not(#print-sheet-area)'));
    assert.ok(html.includes('@page { size: A4 portrait;'));
    assert.ok(!html.includes('body > *:not(#print-sheet-area) { display: none !important; }'), `${rel}: 예전 전역 숨김 규칙이 남아 있음`);
    assert.ok(!html.includes('.vb-pr{padding:0;border-radius:0}'), `${rel}: 예전 .vb-pr 인쇄 규칙이 남아 있음`);
  }
});

test('print: 인쇄 배경은 야간 모드에서도 흰색으로 고정한다', () => {
  for (const rel of APPS) {
    const html = read(rel);
    assert.ok(html.includes('body.vb-printing #print-sheet-area .bg-white'), rel);
    assert.ok(html.includes('-webkit-print-color-adjust: exact'), rel);
  }
});

test('demo: 첫 실행 상태에 예시 학생·예시 시험이 없다', () => {
  for (const rel of APPS) {
    const html = read(rel);
    assert.ok(!html.includes("studentName: '김민수 학생'"), `${rel}: 예시 시험이 남아 있음`);
    assert.ok(!html.includes("{ id: 'stu-1', name: '김민수 학생'"), `${rel}: 예시 학생이 남아 있음`);
    assert.ok(html.includes('const defaultAssignments = [];'), `${rel}: 기본 배정이 비어 있지 않음`);
    assert.ok(html.includes('const defaultStudents = [];'), `${rel}: 기본 학생 목록이 비어 있지 않음`);
    assert.ok(html.includes('activeStudentName: \'\','), `${rel}: 내 이름이 미리 채워져 있음`);
    // 예전 저장값에 남은 예시 데이터도 걷어 낸다
    assert.ok(html.includes('isLegacyDemoStudent'), `${rel}: 예시 데이터 이전 정리가 없음`);
  }
});

test('data: 확장팩 짝꿍 표현에 무관한 값·품사 표기 잔재가 없다', () => {
  const STOP = new Set('a an the to of in on for with about into from at by be and or up out off over as'.split(' '));
  for (const rel of APPS) {
    const rows = readArray(read(rel), 'EXTRA_VOCAB_COMPACT').filter(Boolean);
    assert.ok(rows.length > 3000);
    const bad = [];
    for (const r of rows) {
      const prep = String(r[6] || '').trim();
      if (!prep) continue;
      if (/\((n|v|a|adj|adv)\)/.test(prep)) bad.push([r[0], prep, 'pos-marker']);
      const head = String(r[0]).toLowerCase().split(/[ /]/)[0];
      const base = head.replace(/(e|y)$/, '').slice(0, 5);
      const tokens = prep.toLowerCase().split(/[^a-z]+/).filter(Boolean);
      const IRREGULAR_INFLECTIONS = { bind: ['bound'], ton: ['tons'], tune: ['tuned'] };
      const related = tokens.some((t) => {
        if ((IRREGULAR_INFLECTIONS[head] || []).includes(t)) return true;
        if (STOP.has(t)) return false;
        if (t === head) return true;
        if (base.length >= 4 && t.startsWith(base.slice(0, 4))) return true;
        // 굴절형(bound·tons·tuned)은 같은 어간으로 본다
        return head.length >= 3 && t.startsWith(head.slice(0, 3)) && t.length - head.length <= 3;
      });
      if (!related) bad.push([r[0], prep, 'unrelated']);
    }
    assert.deepEqual(bad, [], `${rel}: 짝꿍 표현 오류 ${bad.length}건`);
  }
});

test('data: 뜻에 a) 표기 잔재가 없고, 어원 칸에 자동 문장이 섞이지 않는다', () => {
  for (const rel of APPS) {
    const html = read(rel);
    const rows = readArray(html, 'EXTRA_VOCAB_COMPACT').filter(Boolean);
    const aPref = rows.filter((r) => /^\s*[a-z]\)\s*/.test(String(r[5] || '')));
    assert.equal(aPref.length, 0, `${rel}: a) 접두 잔재 ${aPref.length}건`);
    const template = rows.filter((r) => String(r[7] || '').includes('예문 연계 표현'));
    assert.equal(template.length, 0, `${rel}: 어원 칸 자동 문장 ${template.length}건`);
  }
});

test('data: 교재 출처 표기(ETS·day)가 데이터팩에 남아 있지 않다', () => {
  for (const rel of ['student/data/toeic-pdf-pack.json', 'tutor/data/toeic-pdf-pack.json']) {
    const rows = JSON.parse(read(rel));
    assert.equal(rows.length, 3003, `${rel}: 행 수가 바뀌면 pdf-N id 가 어긋난다`);
    const tagged = rows.filter((r) => /ETS|\bday\s*\d|Collocation\(|전치사 숙어/.test(String(r[7] || '')));
    assert.equal(tagged.length, 0, `${rel}: 출처 표기 ${tagged.length}건`);
    const aPref = rows.filter((r) => /(^|\/)\s*[a-z]\)\s/.test(String(r[5] || '')));
    assert.equal(aPref.length, 0, `${rel}: 뜻 a) 잔재 ${aPref.length}건`);
  }
});

test('data: 단어 가족표가 comply ↔ complication 을 같은 가족으로 묶지 않는다', () => {
  assert.equal(vbFamilyKey('comply'), 'comply');
  assert.equal(vbFamilyKey('compliance'), 'comply');
  assert.equal(vbFamilyKey('compliant'), 'comply');
  assert.equal(vbFamilyKey('complication'), 'complicate');
  assert.equal(vbFamilyKey('complicate'), 'complicate');
  const pool = [
    { id: 'w1', word: 'comply', pos: '동사 (v.)', meaning: '준수하다' },
    { id: 'w2', word: 'compliance', pos: '명사 (n.)', meaning: '준수' },
    { id: 'w3', word: 'compliant', pos: '형용사 (adj.)', meaning: '순응하는' },
    { id: 'w4', word: 'complication', pos: '명사 (n.)', meaning: '문제, 복잡한 사정' },
    { id: 'w5', word: 'complicate', pos: '동사 (v.)', meaning: '복잡하게 하다' }
  ];
  const fam = vbGroupWordFamilyByPos(pool[0], pool);
  assert.deepEqual(fam.all.map((x) => x.word).sort(), ['compliance', 'compliant']);
});

test('counts: 문항 수 표기(630)와 단어 수 표기가 실제 값과 맞는다', () => {
  const items = GRAMMAR_UNITS.reduce((n, u) => n + ((u.items || u.drills || []).length), 0);
  assert.equal(GRAMMAR_UNITS.length, 31);
  assert.equal(items, 630);
  for (const rel of APPS) {
    const html = read(rel);
    assert.ok(!html.includes('620문항'), `${rel}: 620문항 표기가 남아 있음`);
    assert.ok(html.includes('단원 · ${totalItems}문항'), `${rel}: 문항 수는 실제 자료에서 계산해야 함`);
    assert.ok(!html.includes('6,350단어'), `${rel}: 6,350단어 하드코딩이 남아 있음`);
    assert.ok(html.includes('state.words.length.toLocaleString()'), `${rel}: 단어 수는 실제 목록에서 계산해야 함`);
  }
});

test('a11y: 작은 회색 라벨 대비를 위한 변수와 유틸 보정이 있다', () => {
  for (const rel of APPS) {
    const html = read(rel);
    assert.ok(html.includes('--vb-label:#5F6672') || html.includes('--vb-label: #5F6672'), rel);
    assert.ok(html.includes('html.dark{--vb-label:'), rel);
    assert.ok(html.includes('.text-slate-400 { color: var(--vb-label) !important; }'), rel);
  }
});
