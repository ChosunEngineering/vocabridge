// 시험을 내기 전에는 정답이 학생 기기로 가지 않는다 (docs/exam-answer-protection.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';
import { vbHasMaskedItems, vbMaskAssignmentForStudent, vbMaskExamItems, vbMaskedSegments } from '../../shared/exam-mask.mjs';
import { vbLiveResultVerdict } from '../../shared/live-room.mjs';
import { vbVoiceName } from '../../shared/voice-files.mjs';
import { examCases } from '../security/exam_mask_cases.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const student = read('student/index.html');
const tutor = read('tutor/index.html');

const ITEMS = [
  { itemId: 'item-1-w1', wordId: 'w1', qType: 'meaning', options: ['수익', '확인하다', '적자', '준수하다'], acceptableAnswers: ['확인하다'], word: 'confirm', meaning: '확인하다', ipa: '/k/', pos: 'v.', exampleEn: 'Please confirm it.', exampleKo: '확인해 주세요.', grammar: 'confirm that' },
  { itemId: 'item-2-w2', wordId: 'w2', qType: 'collocation', options: ['condensed', 'allocated', 'verified', 'postponed'], acceptableAnswers: ['condensed'], word: 'condense', meaning: '줄이다', ipa: '/i/', pos: 'v.', exampleEn: 'We condensed it. Steam condenses into water.', exampleKo: '우리는 그것을 줄였다.', grammar: 'condense A into B' },
  { itemId: 'item-3-w3', wordId: 'w3', qType: 'spelling', options: [], acceptableAnswers: ['revenue'], word: 'revenue', meaning: '수익', ipa: '/r/', pos: 'n.', exampleEn: 'Annual revenue grew.', exampleKo: '연 수익이 늘었다.', grammar: 'annual revenue' },
  { itemId: 'g-4-g5:3', wordId: 'g5:3', qType: 'grammar', options: ['a', 'an', 'the', 'one'], acceptableAnswers: ['an'], word: 'She is _____ engineer.', meaning: 'UNIT 05 관사', unitId: 'g5', exp: '모음 앞에는 an' }
];

test('가린 문항에는 정답, 단어 번호, 해설이 없다', () => {
  const masked = vbMaskExamItems(ITEMS);
  const text = JSON.stringify(masked);
  for (const leak of ['acceptableAnswers', 'item-', 'w1', 'w2', 'w3', 'g5:3', 'revenue', '"condense"', '줄이다', 'confirm that', '모음 앞', 'UNIT 05']) assert.ok(!text.includes(leak), leak);
  assert.deepEqual(masked.map((m) => m.itemId), ['q1', 'q2', 'q3', 'q4']);
  assert.equal(masked[1].exampleEn, 'We ____ it. Steam ____ into water.');
  assert.equal(masked[2].word, 'r______');
  assert.equal(masked[2].meaning, '수익');
  assert.equal(masked[2].voice, vbVoiceName('revenue'));
  assert.deepEqual(masked[0].options, ITEMS[0].options);
  assert.deepEqual(vbMaskedSegments('____ a ____.').map((s) => s.hit), [true, false, true, false]);
});

test('앱의 모든 단어로 만든 시험에서 예문·철자 문항에 정답 글자가 남지 않는다', () => {
  let n = 0;
  for (const items of examCases()) {
    vbMaskExamItems(items).forEach((m, i) => {
      const it = items[i];
      n += 1;
      assert.ok(!('acceptableAnswers' in m) && m.wordId === m.itemId);
      if (it.qType === 'collocation') {
        assert.ok(m.exampleEn.includes('____'), it.word);
        const left = m.exampleEn.toLowerCase().split(/[^a-z'’-]+/);
        for (const a of [it.acceptableAnswers[0], it.word]) if (!/\s/.test(a)) assert.ok(!left.includes(a.toLowerCase()), `${it.word}: ${m.exampleEn}`);
      }
      if (it.qType === 'spelling') assert.match(m.word, /^._*$/u);
    });
  }
  assert.ok(n > 30000);
});

test('실시간 수업으로 보내는 시험도 가리고, 선생님 기기가 다시 채점한다', () => {
  const a = { id: 'test-1', studentName: '가', passScore: 50, examItemsSnapshot: ITEMS, shareCode: 'VB-x', grammarKeys: ['g5:3'], grammarSeed: 's' };
  const sent = vbMaskAssignmentForStudent(a);
  assert.ok(vbHasMaskedItems(sent.examItemsSnapshot) && !('shareCode' in sent) && !('grammarKeys' in sent) && !('grammarSeed' in sent));
  assert.equal(a.shareCode, 'VB-x', '선생님 쪽 원본은 그대로');
  assert.ok(tutor.includes("type: 'ASSIGNMENT', payload: vbMaskAssignmentForStudent(assignObj)"));
  const answers = ['확인하다', 'verified', 'REVENUE', 'an'];
  for (const id of [(it, i) => `q${i + 1}`, (it) => it.itemId]) {
    const v = vbLiveResultVerdict({ assignment: a, studentName: '가', result: { studentName: '가', ungraded: true, details: ITEMS.map((it, i) => ({ itemId: id(it, i), userAns: answers[i], latencySec: 9 })) } });
    assert.equal(v.result.correctCount, 3);
    assert.deepEqual(v.result.wrongWordIds, ['w2']);
    assert.deepEqual(v.result.details.map((d) => [d.wordId, d.isCorrect, d.correctAnswer]), [['w1', true, '확인하다'], ['w2', false, 'condensed'], ['w3', true, 'revenue'], ['g5:3', true, 'an']]);
  }
});

// ---- submit-exam 을 그대로 실행한다. Supabase 만 가짜다. ----
function submitExam({ snapshot, key, keyError, status = 'assigned' }) {
  let handler = null;
  let saved = null;
  const row = { id: 'A', student_id: 'S', student_name: '가', title: 't', pass_score: 50, status, exam_items_snapshot: snapshot };
  const createClient = (_u, k) => ({
    auth: { getUser: async () => ({ data: { user: { id: 'U' } } }) },
    from: (table) => {
      const chain = { select: () => chain, eq: () => chain, update: () => chain, single: async () => ({ data: row }), maybeSingle: async () => {
        assert.equal(table, 'exam_answer_keys');
        assert.equal(k, 'service', '정답은 서버 권한으로만 읽는다');
        return keyError ? { data: null, error: keyError } : { data: key ? { items: key } : null, error: null };
      } };
      return chain;
    },
    rpc: async (_n, p) => { saved = p; return { data: { ok: true, duplicate: false, result_id: 'R', score: p.p_score, passed: p.p_passed } }; }
  });
  const src = stripTypeScriptTypes(read('supabase/functions/submit-exam/index.ts')).replace(/^import .*$/m, '');
  vm.runInNewContext(src, {
    createClient, Response, console: { error() {} },
    Deno: { serve: (h) => { handler = h; }, env: { get: (n) => ({ SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service' }[n] || 'https://x') } }
  });
  return async (answers) => {
    const res = await handler(new Request('https://x', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify({ assignment_id: 'A', answers }) }));
    return { status: res.status, body: await res.json(), saved };
  };
}
const byId = (id) => ['확인하다', 'verified', 'Revenue', 'an'].map((userAns, i) => ({ itemId: id(i), userAns, latencySec: 1 }));
const PUBLIC = byId((i) => `q${i + 1}`);
const ORIGINAL = byId((i) => ITEMS[i].itemId);

test('submit-exam: 013 적용 뒤 새 화면과 옛 화면의 답을 모두 채점한다', async () => {
  for (const answers of [PUBLIC, ORIGINAL]) {
    const r = await submitExam({ snapshot: vbMaskExamItems(ITEMS), key: ITEMS })(answers);
    assert.equal(r.status, 200);
    assert.equal(r.saved.p_correct_count, 3);
    assert.deepEqual(Array.from(r.saved.p_wrong_word_ids), ['w2']);
    assert.equal(r.saved.p_details[1].correctAnswer, 'condensed');
  }
});

test('submit-exam: 013 적용 전과 되돌린 뒤에도 채점한다', async () => {
  for (const code of ['PGRST205', '42P01']) assert.equal((await submitExam({ snapshot: ITEMS, keyError: { code, message: '' } })(ORIGINAL)).saved.p_correct_count, 3);
  assert.equal((await submitExam({ snapshot: ITEMS, key: null })(ORIGINAL)).saved.p_correct_count, 3);
});

test('submit-exam: 정답을 잠시 못 읽으면 다시 보낼 수 있게 5xx, 빠진 답은 400, 낸 시험은 409', async () => {
  assert.equal((await submitExam({ snapshot: vbMaskExamItems(ITEMS), keyError: { code: '57014', message: '' } })(PUBLIC)).status, 503);
  assert.equal((await submitExam({ snapshot: vbMaskExamItems(ITEMS), key: ITEMS })([...PUBLIC.slice(1), { itemId: 'q9', userAns: '' }])).status, 400);
  assert.equal((await submitExam({ snapshot: ITEMS, key: ITEMS, status: 'submitted' })(PUBLIC)).status, 409);
});

test('schema.sql 과 되돌리는 파일이 마이그레이션과 맞는다', () => {
  const schema = read('supabase/schema.sql');
  for (const f of ['012_v1185_fix_invite_functions_search_path', '013_v1186_exam_answer_keys']) assert.ok(schema.includes(read(`supabase/migrations/${f}.sql`)), f);
  assert.ok(read('supabase/rollback/013_v1186_exam_answer_keys_down.sql').includes('set exam_items_snapshot = k.items'));
});

test('학생 앱: 가린 문항은 이 기기에서 채점하지 않고 결과를 기다린다', () => {
  assert.ok(student.includes('if (ex.questions.some(q => q.masked)) { submitMaskedExam(ex); return; }'));
  assert.ok(student.includes('awaitingGrades: state.awaitingGrades'), '앱을 닫아도 답안이 남는다');
});
