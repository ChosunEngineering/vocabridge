// VocaBridge v8: 문법 엔진 v8 · 오늘의 학습 · 선생님 리포트 · 단어 변화형/예문 빈칸 · 단어 DB · 서버 채점
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  GRAMMAR_UNITS, GRAMMAR_UNIT_MAP, getGrammarItem, grammarSeedRandom, grammarShuffledOptions, recordGrammarAttempt,
  grammarUnitMastery, grammarDiagnosis, pickGrammarPracticeSet, buildGrammarMockSet, gradeGrammarSession,
  buildGrammarExamItems, grammarProgressSummary, migrateGrammarDrillAnswers, normalizeGrammarStats
} from '../../shared/grammar-engine.mjs';
import {
  planDayKey, normalizeDailyLog, bumpDailyLog, daysUntil, buildTodayPlan, buildLearningReport, sanitizeLearningReport
} from '../../shared/study-plan.mjs';
import {
  isGrammarResult, grammarAccuracyByUnit, weakestGrammarUnits, frequentWrongWords, studentSummaries, sortUnitsByWeakness
} from '../../shared/report-ui.mjs';
import {
  vbInflect, vbFindForm, vbSegments, vbPosKind, vbMeaningsOverlap, vbInterchangeable, vbBuildClozeItem, vbFormsOf
} from '../../shared/vocab-forms.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const DAY = 86400000;
const NOW = Date.parse('2026-12-01T09:00:00+09:00');

// ---------------------------------------------------------------------------
// 1. 문법 엔진 v8
// ---------------------------------------------------------------------------
const firstBlankKey = (uid) => {
  const u = GRAMMAR_UNIT_MAP[uid];
  const i = u.drills.findIndex((d) => d.type !== 'error');
  return `${uid}:${i}`;
};

test('grammar: seeded random and option shuffles are deterministic and keep every option', () => {
  const a = grammarSeedRandom('s1'); const b = grammarSeedRandom('s1'); const c = grammarSeedRandom('s2');
  const seqA = [a(), a(), a()]; const seqB = [b(), b(), b()]; const seqC = [c(), c(), c()];
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
  const it = getGrammarItem(firstBlankKey('g18'));
  const o1 = grammarShuffledOptions(it.drill, 'set-1');
  assert.deepEqual(o1, grammarShuffledOptions(it.drill, 'set-1'));
  assert.deepEqual([...o1].sort(), [...it.drill.opts].sort());
});

test('grammar: attempts → mastery → diagnosis finds the weak unit first', () => {
  let s = {};
  const g18 = GRAMMAR_UNIT_MAP.g18; const g1 = GRAMMAR_UNIT_MAP.g1;
  for (let i = 0; i < 4; i++) s = recordGrammarAttempt(s, `g18:${i}`, i === 0, NOW);
  for (let i = 0; i < 4; i++) s = recordGrammarAttempt(s, `g1:${i}`, true, NOW);
  s = recordGrammarAttempt(s, 'g999:1', true, NOW); // 없는 문항은 무시
  assert.equal(Object.keys(s).length, 8);
  const m18 = grammarUnitMastery(g18, s);
  assert.equal(m18.attempts, 4); assert.equal(m18.correct, 1); assert.equal(m18.mastered, 1);
  assert.equal(grammarUnitMastery(g1, s).accuracy, 1);
  const dx = grammarDiagnosis(s);
  assert.equal(dx.weakest[0].unitId, 'g18');
  assert.equal(dx.units.find((u) => u.unitId === 'g1').level, 'strong');
  assert.equal(dx.attempted, 2);
});

test('grammar: practice set = unseen → wrong → oldest correct, and wrongOnly keeps wrong items', () => {
  const u = GRAMMAR_UNIT_MAP.g18;
  let s = {};
  u.drills.forEach((d, i) => { if (i < u.drills.length - 2) s = recordGrammarAttempt(s, `g18:${i}`, i % 2 === 0, NOW - (i * DAY)); });
  const set = pickGrammarPracticeSet(u, s, { size: u.drills.length, seed: 'x' });
  const tier = (k) => (!s[k] ? 0 : (!s[k].ok ? 1 : 2));
  for (let i = 1; i < set.length; i++) assert.ok(tier(set[i - 1]) <= tier(set[i]), 'tiers are ordered');
  const wrong = pickGrammarPracticeSet(u, s, { size: 50, wrongOnly: true });
  assert.ok(wrong.length > 0 && wrong.every((k) => s[k] && !s[k].ok));
});

test('grammar: mock set has unique valid keys, respects size/units and is seed-stable', () => {
  const m1 = buildGrammarMockSet({}, { size: 30, seed: 'a', nowMs: NOW });
  const m2 = buildGrammarMockSet({}, { size: 30, seed: 'a', nowMs: NOW });
  assert.equal(m1.length, 30);
  assert.equal(new Set(m1).size, 30);
  assert.deepEqual(m1, m2);
  assert.ok(m1.every((k) => getGrammarItem(k)));
  const only = buildGrammarMockSet({}, { size: 10, seed: 'b', units: ['g18', 'g31'], nowMs: NOW });
  assert.ok(only.length === 10 && only.every((k) => /^g(18|31):/.test(k)));
});

test('grammar: session grading and teacher exam items (server-compatible shape)', () => {
  const keys = [firstBlankKey('g18'), firstBlankKey('g31'), firstBlankKey('g10')];
  const ans = [getGrammarItem(keys[0]).drill.ans, 'nope'];
  const g = gradeGrammarSession(keys, ans);
  assert.equal(g.total, 3); assert.equal(g.correct, 1); assert.equal(g.answered, 2);
  assert.deepEqual(g.wrongKeys, keys.slice(1));
  const items = buildGrammarExamItems(keys, 'seed');
  items.forEach((it, i) => {
    assert.equal(it.qType, 'grammar');
    assert.equal(it.wordId, keys[i]);
    assert.equal(it.unitId, keys[i].split(':')[0]);
    assert.ok(it.options.includes(it.acceptableAnswers[0]));
    assert.equal(it.word.split('______').length, 2);
  });
});

test('grammar: v7 drill answers migrate; progress summary only lists practiced units', () => {
  const u = GRAMMAR_UNIT_MAP.g5;
  const s = migrateGrammarDrillAnswers({ g5: { 0: u.drills[0].ans, 1: '__wrong__' }, gX: { 0: 'a' } }, {});
  assert.equal(s['g5:0'].ok, true); assert.equal(s['g5:1'].ok, false);
  assert.deepEqual(normalizeGrammarStats({ 'g5:0': { n: 2, c: 9 }, bogus: { n: 1 } }), { 'g5:0': { n: 2, c: 2, last: 0, ok: false } });
  const sum = grammarProgressSummary(s, { cards: {}, wrong: ['g5:1'] }, NOW);
  assert.deepEqual(sum.units.map((x) => x.u), ['g5']);
  assert.equal(sum.wrong, 1);
});

// ---------------------------------------------------------------------------
// 2. 오늘의 학습 · 학습 리포트
// ---------------------------------------------------------------------------
test('study plan: daily log resets per day and only known fields move', () => {
  const l = bumpDailyLog(bumpDailyLog(null, 'newWords', 3, NOW), 'hack', 5, NOW);
  assert.deepEqual(l, { day: planDayKey(NOW), newWords: 3, reviews: 0, grammar: 0, exams: 0 });
  assert.equal(normalizeDailyLog(l, NOW + DAY).newWords, 0);
  assert.equal(daysUntil(planDayKey(NOW + 2 * DAY), NOW), 2);
  assert.equal(daysUntil('2026/12/01', NOW), null);
});

test('study plan: rows come in teaching order with honest done flags', () => {
  const p = buildTodayPlan({
    pendingExams: [{ id: 'a2', title: 'B', dueDate: planDayKey(NOW + 3 * DAY) }, { id: 'a1', title: 'A', dueDate: planDayKey(NOW) }],
    dueWords: 12, newWordsAvailable: 100, grammarDue: 4, grammarNext: { unitId: 'g18', code: 'UNIT 18', title: '전치사' },
    log: { day: planDayKey(NOW), newWords: 20, grammar: 3 }, nowMs: NOW
  });
  assert.deepEqual(p.rows.map((r) => r.id), ['exam', 'review', 'new', 'grammarReview', 'grammar']);
  assert.equal(p.rows[0].arg, 'a1');
  assert.ok(p.rows[0].urgent);
  assert.equal(p.rows.find((r) => r.id === 'new').done, true);
  assert.equal(p.doneCount, 1);
  const empty = buildTodayPlan({ nowMs: NOW });
  assert.equal(empty.rows.find((r) => r.id === 'review').done, true);
});

test('learning report: built from FSRS cards and sanitized on the way in', () => {
  const rep = buildLearningReport({
    fsrsMap: { w1: { dueAt: NOW - 1, stability: 30, difficulty: 5, lastReview: NOW - 2 * DAY, lapses: 0 }, gone: { dueAt: NOW } },
    wordIds: ['w1'], grammar: { units: [{ u: 'g18', n: 5, c: 2, m: 1, s: 3, t: 12 }], wrong: 1, due: 0, at: NOW }, nowMs: NOW
  });
  assert.equal(rep.vocab.studied, 1); assert.equal(rep.vocab.due, 1);
  const bad = sanitizeLearningReport({ ...rep, vocab: { studied: -5, due: 'x' }, grammar: { units: [{ u: 'DROP TABLE', n: 9 }, { u: 'g18', n: 2, c: 99 }] } });
  assert.deepEqual(bad.vocab, { studied: 0, due: 0, solid: 0, leeches: 0 });
  assert.deepEqual(bad.grammar.units, [{ u: 'g18', n: 2, c: 2, m: 0, s: 0, t: 0 }]);
  assert.equal(sanitizeLearningReport('nope'), null);
});

// ---------------------------------------------------------------------------
// 3. 선생님 리포트 (순수 함수)
// ---------------------------------------------------------------------------
test('teacher report: grammar accuracy merges graded exams + practice report; weak units need evidence', () => {
  const k = firstBlankKey('g18');
  const gramRes = { kind: 'grammar', studentName: 'A', score: 40, details: [{ wordId: k, qType: 'grammar', isCorrect: false }, { wordId: k, qType: 'grammar', isCorrect: true }] };
  const vocRes = { studentName: 'A', score: 80, details: [{ wordId: 'w1', word: 'comply', meaning: '준수하다', isCorrect: false }, { wordId: 'w1', word: 'comply', isCorrect: false }] };
  assert.equal(isGrammarResult(gramRes), true);
  assert.equal(isGrammarResult(vocRes), false);
  const acc = grammarAccuracyByUnit([gramRes], { grammar: { units: [{ u: 'g18', n: 4, c: 1 }, { u: 'g1', n: 1, c: 0 }] } });
  assert.deepEqual(acc.g18, { n: 6, c: 2, exam: 2, practice: 4 });
  assert.deepEqual(weakestGrammarUnits(acc).map((x) => x.unitId), ['g18']); // g1은 1문항뿐이라 근거 부족
  assert.deepEqual(sortUnitsByWeakness(acc).map((x) => x.unitId), ['g18', 'g1']);
  assert.deepEqual(frequentWrongWords([gramRes, vocRes]).map((x) => [x.word, x.n]), [['comply', 2]]);
  const sum = studentSummaries([gramRes, vocRes], [{ studentName: 'A', status: 'pending' }], [{ name: 'A', target: '토익 900점' }]);
  assert.equal(sum[0].count, 2); assert.equal(sum[0].grammarAvg, 40); assert.equal(sum[0].vocabAvg, 80); assert.equal(sum[0].pending, 1);
});

// ---------------------------------------------------------------------------
// 4. 단어 변화형 · 토익 Part 5식 예문 빈칸
// ---------------------------------------------------------------------------
test('vocab forms: spelling rules for inflections (US spelling, stress-based doubling, irregulars)', () => {
  const cases = [
    ['plan', 'ed', '', 'planned'], ['commit', 'ing', '/kəˈmɪt/', 'committing'], ['visit', 'ed', '/ˈvɪzɪt/', 'visited'],
    ['travel', 'ed', '/ˈtrævəl/', 'traveled'], ['refer', 'ed', '/rɪˈfɜːr/', 'referred'], ['lower', 'ed', '/ˈloʊər/', 'lowered'],
    ['equip', 'ed', '/ɪˈkwɪp/', 'equipped'], ['panic', 'ed', '', 'panicked'], ['agree', 'ing', '', 'agreeing'],
    ['tie', 'ing', '', 'tying'], ['apply', 's', '', 'applies'], ['delay', 'ed', '', 'delayed'], ['go', 's', '', 'goes'],
    ['choose', 'pp', '', 'chosen'], ['offset', 'ed', '', 'offset'], ['analysis', 'plural', '', 'analyses'],
    ['big', 'er', '', 'bigger'], ['busy', 'est', '', 'busiest'], ['result in', 'ed', '', 'resulted in']
  ];
  cases.forEach(([w, t, ipa, want]) => assert.equal(vbInflect(w, t, ipa), want, `${w}+${t}`));
  assert.equal(vbPosKind('동사 (v.)'), 'v'); assert.equal(vbPosKind('형용사 (adj.)'), 'adj'); assert.equal(vbPosKind('전치사/접속사'), 'other');
  assert.ok(vbFormsOf('amusement park', '명사 (n.)').some((f) => f.form === 'amusement parks'));
});

test('vocab forms: finds the real form in a sentence, never part of another word or a hyphen compound', () => {
  assert.deepEqual(vbFindForm('The firm compensated workers for the extra hours.', 'compensate', '동사 (v.)'), { surface: 'compensated', type: 'ed', index: 9 });
  assert.equal(vbFindForm('Please let us know.', 'use', '동사 (v.)'), null);
  assert.equal(vbFindForm('We scheduled a follow-up meeting.', 'follow', '동사 (v.)'), null);
  assert.equal(vbFindForm('Sales fell short of the target.', 'fall short of', '동사 (v.)').surface, 'fell short of');
  const seg = vbSegments('Prices rose; prices then fell.', 'price', '명사 (n.)');
  assert.deepEqual(seg.filter((x) => x.hit).map((x) => x.text), ['Prices', 'prices']);
});

test('vocab cloze: options share the blank form and exclude synonyms / overlapping meanings', () => {
  const pool = [
    { id: 't', word: 'postpone', pos: '동사 (v.)', meaning: '연기하다, 미루다', exampleEn: 'The meeting was postponed until Friday.', synonyms: ['delay', 'put off'] },
    { id: 'a', word: 'delay', pos: '동사 (v.)', meaning: '지연시키다', exampleEn: 'Fog delayed the flight.' },
    { id: 'b', word: 'defer', pos: '동사 (v.)', meaning: '연기하다', exampleEn: 'We deferred payment.' },
    { id: 'c', word: 'cancel', pos: '동사 (v.)', meaning: '취소하다', exampleEn: 'They canceled the order.' },
    { id: 'd', word: 'approve', pos: '동사 (v.)', meaning: '승인하다', exampleEn: 'The board approved the plan.' },
    { id: 'e', word: 'submit', pos: '동사 (v.)', ipa: '/səbˈmɪt/', meaning: '제출하다', exampleEn: 'Submit the form.' },
    { id: 'f', word: 'budget', pos: '명사 (n.)', meaning: '예산', exampleEn: 'The budget is tight.' }
  ];
  let seed = 3; const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const it = vbBuildClozeItem(pool[0], pool, { random });
  assert.equal(it.answer, 'postponed'); assert.equal(it.type, 'ed');
  assert.deepEqual([...it.options].sort(), ['approved', 'canceled', 'postponed', 'submitted']);
  assert.equal(vbInterchangeable(pool[0], pool[2]), true, 'same Korean meaning → not a distractor');
  assert.equal(vbMeaningsOverlap('증가', '증가하다'), true);
  assert.equal(vbBuildClozeItem({ ...pool[0], exampleEn: 'No target here.' }, pool, { random }), null);
});

// ---------------------------------------------------------------------------
// 5. 기본 단어 DB (v8 정리본)
// ---------------------------------------------------------------------------
function loadBank(html) {
  const s = html.indexOf('const INITIAL_WORDS =');
  const e = html.indexOf('const WORDS_PER_DAY =', s);
  const ctx = vm.createContext({});
  vm.runInContext(html.slice(s, e) + '\nthis.B = BASE_WORDS; this.C = EXTRA_VOCAB_COMPACT; this.CATS = CAT_LIST; this.LEG = LEGACY_CAT_MAP; this.norm = normalizeCategory;', ctx);
  return ctx;
}

test('vocab DB: positional ids stay stable, removed words leave null slots, tutor = student data', () => {
  const t = read('tutor/index.html'); const s = read('student/index.html');
  const line = (h) => h.split('\n').find((l) => l.trimStart().startsWith('const EXTRA_VOCAB_COMPACT = '));
  assert.equal(line(t), line(s));
  const ctx = loadBank(s);
  assert.equal(ctx.C.length, 4160, 'compact array keeps all v7 slots');
  assert.ok(ctx.C.filter((r) => r === null).length >= 500);
  ctx.B.filter((w) => /^wx-/.test(w.id)).forEach((w) => assert.equal(ctx.C[Number(w.id.slice(3)) - 1][0], w.word));
  assert.equal(new Set(ctx.B.map((w) => w.word.toLowerCase())).size, ctx.B.length, 'no duplicate headwords');
});

test('vocab DB: TOEIC-only categories, real examples (no templates), IPA, and blanks can be made', () => {
  const ctx = loadBank(read('student/index.html'));
  const B = ctx.B;
  assert.ok(B.every((w) => ctx.CATS.includes(w.category)), 'every word is in a TOEIC category');
  assert.ok(!ctx.CATS.some((c) => c.includes('수능')));
  assert.equal(ctx.norm('수능 어법·빈칸'), 'TOEIC Part 5·6 (연결어·어법)');
  assert.ok(B.every((w) => w.exampleEn && w.exampleKo && w.ipa && w.meaning), 'example, translation, IPA, meaning on every word');
  const templ = /^(The project team decided to \S+ the revised procedure|Researchers carefully \S+ how social changes|The quarterly report highlighted a significant|Understanding the core \S+ is essential|All applicants must submit a \S+ summary|The author presents a \S+ perspective|Operating costs decreased \S+ after|The experimental results varied \S+ depending|Students should examine how ")/;
  assert.equal(B.filter((w) => templ.test(w.exampleEn)).map((w) => w.word).join(', '), '', 'template examples left');
  assert.ok(B.every((w) => !/문맥 속에서 목적어·전치사 결합과 함께 해석하세요|핵심 어휘 — 문장 내 위치와 수식 구조/.test(w.exampleKo + w.grammar)));
  assert.ok(B.every((w) => !/기본 용법|\+ 목적어 \/ 전치사구|the\/a \S+ of \+ 명사/.test((w.prepositions || []).join('|'))));
  assert.ok(B.every((w) => !/licence|labour|colour|humour|favour|centre/.test(w.exampleEn)), 'American spelling');
  const found = B.filter((w) => vbFindForm(w.exampleEn, w.word, w.pos, w.ipa)).length;
  assert.ok(found / B.length >= 0.99, `headword appears in its example (${found}/${B.length})`);
  const sample = B.filter((_, i) => i % 7 === 0);
  const built = sample.filter((w) => vbBuildClozeItem(w, B)).length;
  assert.ok(built / sample.length >= 0.97, `Part 5 blank items buildable (${built}/${sample.length})`);
});

// ---------------------------------------------------------------------------
// 6. 서버: 문법 문항 채점 · 학습 리포트 정리 · 웹훅 서명
// ---------------------------------------------------------------------------
function extractFn(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, name);
  let depth = 0; let open = false;
  for (let i = start; i < source.length; i++) {
    if (source[i] === '{') { depth++; open = true; } else if (source[i] === '}') { depth--; if (open && depth === 0) return source.slice(start, i + 1); }
  }
  throw new Error(name);
}

const submitTs = read('supabase/functions/submit-exam/index.ts');
const serverCtx = vm.createContext({});
const plain = (x) => JSON.parse(JSON.stringify(x)); // VM 결과를 이 realm 객체로
vm.runInContext([
  ...submitTs.split('\n').filter((l) => /^const (ALLOWED_QTYPES|GRAMMAR_UNIT_RE|GRAMMAR_KEY_RE) =/.test(l)),
  submitTs.split('\n').find((l) => l.startsWith('const toCount = ')).replace(/\(v: unknown\): number =>/, '(v) =>'),
  extractFn(submitTs, 'normalizeAns').replace(/:\s*unknown/g, '').replace(/:\s*boolean/g, '').replace(/\):\s*string\s*\{/, ') {'),
  extractFn(submitTs, 'validateServerItems').replace(/:\s*unknown/g, '').replace(/\):\s*ServerExamItem\[\]\s*\|\s*null\s*\{/, ') {')
    .replace(/new Set<string>\(\)/g, 'new Set()').replace(/:\s*ServerExamItem(\[\])?/g, '').replace(/as Array<Record<string,\s*unknown>>/g, ''),
  extractFn(submitTs, 'sanitizeProgressReport').replace(/\):\s*Record<string, unknown>\s*\|\s*null\s*\{/, ') {')
    .replace(/\s+as\s+Array<Record<string, unknown>>/g, '').replace(/\s+as\s+Record<string, unknown>(\s*\|\s*null)?/g, '').replace(/:\s*unknown/g, '')
].join('\n'), serverCtx);

test('server: grammar items are accepted with valid keys, graded exactly, and carry their unit', () => {
  const items = buildGrammarExamItems([firstBlankKey('g18'), firstBlankKey('g31')], 'srv');
  const v = serverCtx.validateServerItems(JSON.parse(JSON.stringify(items)));
  assert.ok(v && v.length === 2);
  assert.equal(v[0].unitId, 'g18');
  assert.equal(serverCtx.validateServerItems([{ ...items[0], wordId: 'g18' }]), null, 'bad grammar key');
  assert.equal(serverCtx.validateServerItems([{ ...items[0], unitId: 'x1' }]), null, 'bad unit id');
  const ans = items[0].acceptableAnswers[0];
  assert.equal(serverCtx.normalizeAns(`  ${ans} `, false), serverCtx.normalizeAns(ans, false));
  assert.notEqual(serverCtx.normalizeAns(ans.toUpperCase(), false), serverCtx.normalizeAns(ans, false), 'grammar answers are case-exact');
});

test('server: progress_report keeps numbers and unit codes only', () => {
  const r = plain(serverCtx.sanitizeProgressReport({ v: 99, at: 5, vocab: { studied: '7', due: -1, evil: 'x' }, grammar: { units: [{ u: 'g18', n: 3, c: 9 }, { u: '<script>', n: 1 }] }, extra: 'drop' }));
  assert.equal(r.v, 8);
  assert.equal(r.vocab.studied, 7); assert.equal(r.vocab.due, 0); assert.equal('evil' in r.vocab, false);
  assert.deepEqual(r.grammar.units, [{ u: 'g18', n: 3, c: 3, m: 0, s: 0, t: 0 }]);
  assert.equal('extra' in r, false);
  assert.equal(serverCtx.sanitizeProgressReport([1, 2]), null);
});

test('server: billing webhook signature is bound to the timestamp (no replay with a fresh header)', async () => {
  const hookTs = read('supabase/functions/billing-webhook/index.ts');
  const s = hookTs.indexOf('async function verifyHmacSha256(');
  const e = hookTs.indexOf('\nDeno.serve(');
  const ctx = vm.createContext({ crypto: webcrypto, TextEncoder, Uint8Array });
  vm.runInContext(hookTs.slice(s, e).replace(/:\s*string/g, '').replace(/\):\s*Promise<boolean>\s*\{/, ') {'), ctx);
  const secret = 'whsec_v8_test';
  const body = JSON.stringify({ id: 'evt_9', tutor_id: '11111111-1111-4111-8111-111111111111', plan_code: 'tutor_pro', status: 'active' });
  const ts = '1764547200';
  const key = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await webcrypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${ts}.${body}`));
  const sig = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, '0')).join('');
  assert.equal(ctx.webhookSignedPayload(ts, body), `${ts}.${body}`);
  assert.equal(await ctx.verifyHmacSha256(secret, ctx.webhookSignedPayload(ts, body), sig), true);
  assert.equal(await ctx.verifyHmacSha256(secret, ctx.webhookSignedPayload('1764547999', body), sig), false, 'swapped timestamp must fail');
  assert.ok(hookTs.includes("Deno.env.get('BILLING_WEBHOOK_ALLOW_LEGACY_SIG') === '1'"), 'legacy body-only signatures are opt-in');
});

test('apps: no CSAT (수능) wording left outside the legacy-category migration map', () => {
  for (const rel of ['tutor/index.html', 'student/index.html', 'tutor/manifest.webmanifest', 'student/manifest.webmanifest']) {
    const lines = read(rel).split('\n').filter((l) => l.includes('수능'));
    const allowed = lines.filter((l) => /LEGACY_CAT_MAP|^\s*'수능 [^']+': 'TOEIC|수능 분류를 토익 분류로/.test(l));
    assert.deepEqual(lines.filter((l) => !allowed.includes(l)).map((l) => l.trim().slice(0, 80)), [], rel);
  }
});
