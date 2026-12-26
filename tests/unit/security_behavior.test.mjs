// VocaBridge V2 — Executable Behavioral & Security Failure-Case Test Suite
// Tests REAL extracted Tutor/Student snapshot parity + Submit-Exam grading/anti-tampering + Billing Webhook HMAC/replay/schema.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../..');

const tutorHtml = fs.readFileSync(path.join(root, 'tutor/index.html'), 'utf8');
const studentHtml = fs.readFileSync(path.join(root, 'student/index.html'), 'utf8');
const submitTs = fs.readFileSync(path.join(root, 'supabase/functions/submit-exam/index.ts'), 'utf8');
const webhookTs = fs.readFileSync(path.join(root, 'supabase/functions/billing-webhook/index.ts'), 'utf8');

function extractFn(source, fnName) {
  const start = source.indexOf(`function ${fnName}(`);
  assert.notEqual(start, -1, `Function ${fnName} not found`);
  let depth = 0;
  let inBrace = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') { depth++; inBrace = true; }
    else if (ch === '}') {
      depth--;
      if (inBrace && depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed function ${fnName}`);
}

const sampleWords = [
  { id: 'w1', word: 'implement', pos: 'v.', meaning: '시행하다', exampleEn: 'We will implement the policy.', synonyms: ['execute', 'carry out', '반의어: cancel'] },
  { id: 'w2', word: 'comply', pos: 'v.', meaning: '준수하다', exampleEn: '', synonyms: ['obey', 'conform'] }, // missing exampleEn -> collocation fallback to meaning
  { id: 'w3', word: 'allocate', pos: 'v.', meaning: '배정하다', exampleEn: 'Allocate funds carefully.', synonyms: ['배분하다(한글만)', '반의어: withhold'] }, // no valid EN syn -> paraphrase fallback to meaning
  { id: 'w4', word: 'confirm', pos: 'v.', meaning: '확인하다', exampleEn: 'Please confirm your seat.', synonyms: ['verify', 'validate'] },
  { id: 'w5', word: 'revenue', pos: 'n.', meaning: '수익', exampleEn: 'Annual revenue grew.', synonyms: ['income', 'earnings'] },
  { id: 'w6', word: 'deficit', pos: 'n.', meaning: '적자', exampleEn: 'The budget deficit narrowed.', synonyms: ['shortfall', 'loss'] }
];

// Build isolated VM runtime with REAL extracted Tutor & Student functions
// v8: 예문 빈칸·오답 보기 규칙은 shared/vocab-forms.mjs (두 앱에 그대로 주입됨)
const vocabFormsJs = fs.readFileSync(path.join(root, 'shared/vocab-forms.mjs'), 'utf8').replace(/^export /gm, '');
const tutorFnCode = [
  vocabFormsJs,
  extractFn(tutorHtml, 'pickSamePosDistractors'),
  extractFn(tutorHtml, 'buildExamItemsSnapshot')
].join('\n');

const studentFnCode = [extractFn(studentHtml, 'vbIsMaskedItem'), extractFn(studentHtml, 'buildExamQuestions')].join('\n');

const ctx = vm.createContext({
  state: { words: sampleWords },
  wordByIdMap: new Map(sampleWords.map(w => [w.id, w])),
  resolveAssignmentWords: (asg) => asg.wordIds.map(id => sampleWords.find(w => w.id === id)).filter(Boolean),
  findConfusables: () => []
});
vm.runInContext(tutorFnCode + '\n' + studentFnCode, ctx);

// Extract & strip minimal TS types from submit-exam helpers so we execute the REAL server logic
const normalizeAnsJs = extractFn(submitTs, 'normalizeAns')
  .replace(/:\s*unknown/g, '')
  .replace(/:\s*boolean/g, '')
  .replace(/\):\s*string\s*\{/, ') {');
const validateServerItemsJs = extractFn(submitTs, 'validateServerItems')
  .replace(/:\s*unknown/g, '')
  .replace(/\):\s*ServerExamItem\[\]\s*\|\s*null\s*\{/, ') {')
  .replace(/new Set<string>\(\)/g, 'new Set()')
  .replace(/:\s*ServerExamItem(\[\])?/g, '')
  .replace(/as Array<Record<string,\s*unknown>>/g, '');

const submitCtx = vm.createContext({
  ALLOWED_QTYPES: new Set(['meaning', 'collocation', 'spelling', 'listening', 'paraphrase', 'grammar']),
  GRAMMAR_UNIT_RE: /^g\d{1,3}$/,
  GRAMMAR_KEY_RE: /^g\d{1,3}:\d{1,4}$/
});
vm.runInContext(normalizeAnsJs + '\n' + validateServerItemsJs, submitCtx);

// Extract REAL verifyHmacSha256 from billing-webhook/index.ts
const verifyHmacStart = webhookTs.indexOf('async function verifyHmacSha256(');
const verifyHmacEnd = webhookTs.indexOf('\nDeno.serve(');
const verifyHmacJs = webhookTs.slice(verifyHmacStart, verifyHmacEnd)
  .replace(/:\s*string/g, '')
  .replace(/\):\s*Promise<boolean>\s*\{/, ') {');
const webhookCtx = vm.createContext({
  crypto: webcrypto,
  TextEncoder,
  Uint8Array
});
vm.runInContext(verifyHmacJs, webhookCtx);

test('P0-B Behavioral Parity: Tutor snapshot and Student rendered questions match 100% across all 6 modes', () => {
  for (const mode of ['mixed', 'meaning', 'collocation', 'spelling', 'listening', 'paraphrase']) {
    const asg = { id: `asg-${mode}`, mode, wordIds: sampleWords.map(w => w.id) };
    const snap = ctx.buildExamItemsSnapshot(asg);

    // Server validateServerItems must accept EVERY tutor-generated snapshot
    const validated = submitCtx.validateServerItems(snap);
    assert.ok(validated !== null, `Server rejected valid tutor snapshot for mode=${mode}`);
    assert.equal(validated.length, sampleWords.length);

    // Student renders strictly from snapshot (repeated calls must be 100% deterministic, zero re-shuffle)
    asg.examItemsSnapshot = snap;
    const render1 = ctx.buildExamQuestions(asg);
    const render2 = ctx.buildExamQuestions(asg);
    assert.equal(render1.length, snap.length);
    for (let i = 0; i < snap.length; i++) {
      assert.equal(render1[i].itemId, snap[i].itemId);
      assert.equal(render1[i].qType, snap[i].qType);
      assert.deepEqual(render1[i].options, snap[i].options);
      assert.equal(render1[i].correctAnswer, snap[i].acceptableAnswers[0]);
      assert.equal(render2[i].itemId, render1[i].itemId);
      assert.deepEqual(render2[i].options, render1[i].options);
    }

    // Verify edge-case fallbacks match cleanly
    if (mode === 'collocation') {
      const w2Item = snap.find(x => x.wordId === 'w2');
      assert.equal(w2Item.qType, 'meaning', 'Word without exampleEn must fall back to meaning in collocation mode');
    }
    if (mode === 'paraphrase') {
      const w3Item = snap.find(x => x.wordId === 'w3');
      assert.equal(w3Item.qType, 'meaning', 'Word without valid EN synonyms must fall back to meaning in paraphrase mode');
    }
  }
});

test('P0-B Security Failure Cases: validateServerItems rejects malformed, duplicate, or invalid snapshots', () => {
  assert.equal(submitCtx.validateServerItems(null), null);
  assert.equal(submitCtx.validateServerItems([]), null);
  // Duplicate itemId
  assert.equal(submitCtx.validateServerItems([
    { itemId: 'dup-1', wordId: 'w1', qType: 'meaning', acceptableAnswers: ['시행하다'] },
    { itemId: 'dup-1', wordId: 'w2', qType: 'meaning', acceptableAnswers: ['준수하다'] }
  ]), null);
  // Disallowed qType
  assert.equal(submitCtx.validateServerItems([
    { itemId: 'i1', wordId: 'w1', qType: 'hacked_mode', acceptableAnswers: ['시행하다'] }
  ]), null);
  // Empty acceptableAnswers
  assert.equal(submitCtx.validateServerItems([
    { itemId: 'i1', wordId: 'w1', qType: 'meaning', acceptableAnswers: [] }
  ]), null);
  // Missing wordId
  assert.equal(submitCtx.validateServerItems([
    { itemId: 'i1', wordId: '', qType: 'meaning', acceptableAnswers: ['시행하다'] }
  ]), null);
});

test('P0-B Anti-Tampering Grading: client-forged correctAnswer/qType cannot alter server score', () => {
  const asg = { id: 'asg-tamper', mode: 'mixed', wordIds: ['w1', 'w2', 'w3'] };
  const snap = ctx.buildExamItemsSnapshot(asg);
  const serverItems = submitCtx.validateServerItems(snap);
  assert.ok(serverItems);

  // Student answers item 0 correctly, item 1 with forged correctAnswer field (wrong actual answer), item 2 blank
  const tamperedPayload = serverItems.map((it, idx) => ({
    itemId: it.itemId,
    qType: 'meaning', // forged
    correctAnswer: 'FORGED_WRONG', // forged
    userAns: idx === 0 ? it.acceptableAnswers[0] : (idx === 1 ? 'FORGED_WRONG' : ''),
    latencySec: idx === 0 ? 9.5 : 2.1
  }));

  let correctCount = 0;
  let hesitantCount = 0;
  for (const item of serverItems) {
    const sub = tamperedPayload.find(p => p.itemId === item.itemId);
    const ci = ['spelling', 'collocation', 'paraphrase'].includes(item.qType);
    const normUser = submitCtx.normalizeAns(sub.userAns, ci);
    const expected = new Set(item.acceptableAnswers.map(a => submitCtx.normalizeAns(a, ci)).filter(Boolean));
    const ok = normUser.length > 0 && expected.has(normUser);
    if (ok) {
      correctCount++;
      if (sub.latencySec >= 8.0) hesitantCount++;
    }
  }
  assert.equal(correctCount, 1, 'Only genuinely correct item 0 should score');
  assert.equal(Math.round((correctCount / serverItems.length) * 100), 33);
  assert.equal(hesitantCount, 1, 'Correct item with 9.5s latency must be flagged hesitant');
});

test('Sec7 Billing Webhook HMAC: accepts valid signature and rejects tampered body, wrong secret, or bad length', async () => {
  const secret = 'whsec_test_secret_123456';
  const payload = JSON.stringify({
    id: 'evt_1001',
    tutor_id: '11111111-1111-4111-8111-111111111111',
    plan_code: 'tutor_pro',
    status: 'active',
    provider: 'toss',
    type: 'subscription.updated',
    current_period_end: '2027-01-01T00:00:00Z'
  });

  // Compute genuine HMAC-SHA256 hex
  const enc = new TextEncoder();
  const key = await webcrypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await webcrypto.subtle.sign('HMAC', key, enc.encode(payload));
  const validSig = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, '0')).join('');

  assert.equal(await webhookCtx.verifyHmacSha256(secret, payload, validSig), true);
  assert.equal(await webhookCtx.verifyHmacSha256(secret, payload, validSig.toUpperCase()), true);
  // Failure cases
  assert.equal(await webhookCtx.verifyHmacSha256(secret, payload + ' ', validSig), false, 'Tampered payload must fail');
  assert.equal(await webhookCtx.verifyHmacSha256('wrong_secret', payload, validSig), false, 'Wrong secret must fail');
  assert.equal(await webhookCtx.verifyHmacSha256(secret, payload, 'deadbeef'), false, 'Short signature must fail');
  assert.equal(await webhookCtx.verifyHmacSha256(secret, payload, ''), false, 'Empty signature must fail');
});


test('P0-A & V3 Student Auto-Sync: ensureCloudStudentId blocks duplicates/missing and sends target/memo/target_score (never goal)', async () => {
  const ensureCode = 'async ' + extractFn(tutorHtml, 'ensureCloudStudentId');
  let fetchCalls = [];
  const mkCtx = (students) => {
    fetchCalls = [];
    const c = vm.createContext({
      state: { students },
      saveState: () => {},
      showToast: () => {},
      getAuthHeaders: () => ({ 'Content-Type': 'application/json' }),
      fetch: async (url, opts) => {
        fetchCalls.push({ url, body: JSON.parse(opts.body) });
        return { ok: true, json: async () => [{ id: 'stu-uuid-999', invite_code: 'AABBCC112233' }] };
      }
    });
    vm.runInContext(ensureCode, c);
    return c;
  };

  // Duplicate name blocked without fetch
  const cDup = mkCtx([{ name: '김민준' }, { name: '김민준' }]);
  const rDup = await cDup.ensureCloudStudentId({ studentName: '김민준' }, { url: 'https://x.supabase.co', userId: 'tut-1' });
  assert.equal(rDup.ok, false);
  assert.equal(rDup.duplicateStudentName, true);
  assert.equal(fetchCalls.length, 0);

  // Missing student blocked without fetch
  const cMiss = mkCtx([{ name: '이서연' }]);
  const rMiss = await cMiss.ensureCloudStudentId({ studentName: '박지훈' }, { url: 'https://x.supabase.co', userId: 'tut-1' });
  assert.equal(rMiss.ok, false);
  assert.equal(rMiss.missingStudentId, true);
  assert.equal(fetchCalls.length, 0);

  // Single unambiguous student syncs once with target/memo/target_score (never goal)
  const stu = { name: '이서연', goal: '토익 900점', memo: '어휘 집중', targetScore: '95' };
  const asg = { studentName: '이서연' };
  const cOk = mkCtx([stu]);
  const rOk = await cOk.ensureCloudStudentId(asg, { url: 'https://x.supabase.co', userId: 'tut-1' });
  assert.equal(rOk.ok, true);
  assert.equal(rOk.studentId, 'stu-uuid-999');
  assert.equal(stu.cloudId, 'stu-uuid-999');
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].body.target, '토익 900점');
  assert.equal(fetchCalls[0].body.memo, '어휘 집중');
  assert.equal(fetchCalls[0].body.target_score, '95');
  assert.equal('goal' in fetchCalls[0].body, false);

  // Re-calling with synced student reuses cached cloudId without duplicate POST
  const rReuse = await cOk.ensureCloudStudentId({ studentName: '이서연' }, { url: 'https://x.supabase.co', userId: 'tut-1' });
  assert.equal(rReuse.studentId, 'stu-uuid-999');
  assert.equal(fetchCalls.length, 1);
});

test('Smart Learning Studio: lemmatizeEnglish inflections + checkWritingLocal traps + 100% example coverage', () => {
  // v11.4: 영작 점검은 shared/writing-feedback.mjs(자체 엔진)로 이동했다. 앱에는 같은 코드가 주입되어 있다.
const writingEngineJs = fs.readFileSync(path.join(root, 'shared/writing-feedback.mjs'), 'utf8').replace(/^export /gm, '');
const lemCode = writingEngineJs
    + '\nconst IRREGULAR_LEMMAS = ' + studentHtml.split('const IRREGULAR_LEMMAS = ')[1].split('function lemmatizeEnglish(')[0]
    + extractFn(studentHtml, 'lemmatizeEnglish')
    + '\n' + extractFn(studentHtml, 'checkWritingLocal');
  const lCtx = vm.createContext({});
  vm.runInContext(lemCode, lCtx);

  assert.ok(lCtx.lemmatizeEnglish('complied').includes('comply'));
  assert.ok(lCtx.lemmatizeEnglish('allocating').includes('allocate'));
  assert.ok(lCtx.lemmatizeEnglish('deficits').includes('deficit'));
  assert.ok(lCtx.lemmatizeEnglish('went').includes('go'));

  const bad1 = lCtx.checkWritingLocal('We will discuss about the budget.', { word: 'discuss' });
  assert.equal(bad1.ok, false);
  const bad2 = lCtx.checkWritingLocal('We will review the report.', { word: 'comply' });
  assert.equal(bad2.usedTarget, false);
  const good = lCtx.checkWritingLocal('All departments complied with the revised policy.', { word: 'comply' });
  assert.equal(good.ok, true);
  assert.equal(good.usedTarget, true);

  const s = studentHtml.indexOf('const INITIAL_WORDS =');
  const e = studentHtml.indexOf('const WORDS_PER_DAY =', s);
  const wCtx = vm.createContext({});
  vm.runInContext(studentHtml.slice(s, e) + '\nthis._BASE_WORDS = BASE_WORDS; this._C = EXTRA_VOCAB_COMPACT; this._I = INITIAL_WORDS;', wCtx);
  // v8: 토익과 거리가 먼 단어는 null 자리로 빠졌다 (wx-N id 유지)
  assert.equal(wCtx._BASE_WORDS.length, wCtx._I.length + wCtx._C.filter(Boolean).length);
  assert.ok(wCtx._BASE_WORDS.length >= 3500, 'base bank keeps 3,500+ TOEIC words');
  const missingEx = wCtx._BASE_WORDS.filter(w => !w.exampleEn || !w.exampleEn.trim()).length;
  assert.equal(missingEx, 0, 'Every base word must have a non-empty exampleEn');
});

test('Advanced Learning Modules: CEFR tagging, pronunciation scoring, and Anki Cloze TSV export', () => {
  const s = studentHtml.indexOf('function deriveCefrLevel(');
  const e = studentHtml.indexOf('const WORDS_PER_DAY =', s);
  const wCtx = vm.createContext({});
  const initS = studentHtml.indexOf('const INITIAL_WORDS =');
  vm.runInContext(studentHtml.slice(initS, e) + '\nthis._BASE_WORDS = BASE_WORDS;', wCtx);
  assert.ok(wCtx._BASE_WORDS.length >= 3500);
  const missingCefr = wCtx._BASE_WORDS.filter(w => !['A2', 'B1', 'B2', 'C1'].includes(w.cefr)).length;
  assert.equal(missingCefr, 0, 'Every word must have valid CEFR A2-C1 level');

  const helperCode = extractFn(studentHtml, 'levenshtein')
    + '\n' + extractFn(studentHtml, 'scorePronunciationMatch')
    + '\n' + extractFn(studentHtml, 'buildAnkiDeckTsv');
  const hCtx = vm.createContext({});
  vm.runInContext(helperCode, hCtx);

  const pRes = hCtx.scorePronunciationMatch('comply with policy', 'comply with policy');
  assert.equal(pRes.score, 100);
  const pPart = hCtx.scorePronunciationMatch('comply with revised policy', 'comply with policy');
  assert.equal(pPart.score, 75);
  assert.deepEqual(Array.from(pPart.missed), ['revised']);

  const tsv = hCtx.buildAnkiDeckTsv([wCtx._BASE_WORDS[0]], 'TestDeck');
  assert.ok(tsv.includes('#separator:tab') && tsv.includes('#deck:TestDeck') && tsv.includes('{{c1::'));
});
