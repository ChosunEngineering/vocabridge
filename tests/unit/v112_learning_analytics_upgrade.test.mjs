import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VB_DONT_KNOW,
  vbPorterStem,
  vbMetaphone,
  vbDerivationalStem,
  vbGroupWordFamilyByPos,
  vbFindSmartConfusables,
  vbAnalyzeEtymology,
  vbMaskSentenceCloze,
  vbMaskWordHead,
  vbBuildToeicStudyNarrative
} from '../../shared/vocab-forms.mjs';
import {
  buildStudentWeaknessSummary,
  pickSelfQuizWordIds,
  buildLearningReport
} from '../../shared/study-plan.mjs';
import {
  frequentDontKnowWords,
  collectHesitantWordIds,
  matchesStudentRecord,
  diagnoseWrongBehavior,
  computeScoreTrend,
  studentSummaries,
  buildVocabPart5PrintItems,
  buildVocabPart5PrintSheetHtml
} from '../../shared/report-ui.mjs';

const SAMPLE_POOL = [
  { id: 'w1', word: 'comply', pos: '동사 (v.)', meaning: '준수하다, 따르다', prepositions: ['comply with'], exampleEn: 'All staff must comply with safety rules.', exampleKo: '전 직원은 안전 수칙을 준수해야 한다.', category: '경영' },
  { id: 'w2', word: 'compliance', pos: '명사 (n.)', meaning: '준수, 이행', exampleEn: 'Compliance with the law is mandatory.', category: '경영' },
  { id: 'w3', word: 'compliant', pos: '형용사 (adj.)', meaning: '준수하는, 순응하는', exampleEn: 'The device is fully compliant with standards.', category: '기술' },
  { id: 'w4', word: 'complement', pos: '동사 (v.)', meaning: '보완하다', exampleEn: 'The two teams complement each other.', category: '경영' },
  { id: 'w5', word: 'compliment', pos: '동사 (v.)', meaning: '칭찬하다', exampleEn: 'Clients complimented the service.', category: '인사' },
  { id: 'w6', word: 'information', pos: '명사 (n.)', meaning: '정보', exampleEn: 'Please provide detailed information.', category: '사무' },
  { id: 'w7', word: 'postpone', pos: '동사 (v.)', meaning: '연기하다', exampleEn: 'They postponed the seminar until Monday.', category: '일정' },
  { id: 'w8', word: 'approve', pos: '동사 (v.)', meaning: '승인하다', exampleEn: 'The director approved the budget.', category: '재무' },
  { id: 'w9', word: 'submit', pos: '동사 (v.)', ipa: '/səbˈmɪt/', meaning: '제출하다', exampleEn: 'Applicants submitted their resumes.', category: '인사' }
];

test('Pillar 1: Porter stem + Latinate allomorphs group TOEIC word families by POS', () => {
  assert.equal(vbPorterStem('considerations'), 'consider');
  assert.equal(vbDerivationalStem('comply'), vbDerivationalStem('compliance'));
  assert.equal(vbDerivationalStem('comply'), vbDerivationalStem('compliant'));
  assert.equal(vbDerivationalStem('decide'), vbDerivationalStem('decisive'));
  assert.equal(vbDerivationalStem('apply'), vbDerivationalStem('applicable'));

  const fam = vbGroupWordFamilyByPos(SAMPLE_POOL[0], SAMPLE_POOL);
  assert.deepEqual(fam.n.map((x) => x.word), ['compliance']);
  assert.deepEqual(fam.adj.map((x) => x.word), ['compliant']);
  assert.equal(fam.v.length, 0);
});

test('Pillar 1: Metaphone + Damerau-Levenshtein detect sound-alike/orthographic traps while excluding same word family', () => {
  assert.equal(vbMetaphone('complement'), vbMetaphone('compliment'));
  const confs = vbFindSmartConfusables(SAMPLE_POOL[3], SAMPLE_POOL, 4); // complement
  assert.equal(confs[0].wordObj.word, 'compliment');
  assert.equal(confs[0].reason, '발음·철자 유사');

  // comply should NOT list compliance as a confusable trap (it belongs to word family)
  const complyConfs = vbFindSmartConfusables(SAMPLE_POOL[0], SAMPLE_POOL, 4);
  assert.equal(complyConfs.some((x) => x.wordObj.word === 'compliance'), false);
});

test('Pillar 1: TOEIC Part 5 narrative warns on uncountable nouns, extracts chunks, and masks recall prompts', () => {
  const uncountCoach = vbBuildToeicStudyNarrative(SAMPLE_POOL[5], null, { reps: 5, lapses: 4, stability: 2, lastReview: Date.now() - 86400000 });
  assert.ok(uncountCoach.uncountableTip.includes('셀 수 없는 명사'));
  assert.equal(uncountCoach.isWeakCard, true);

  const verbCoach = vbBuildToeicStudyNarrative(SAMPLE_POOL[0]);
  assert.ok(verbCoach.slotTip.includes('comply with'));
  assert.ok(verbCoach.chunk.includes('comply with'));

  assert.equal(vbMaskSentenceCloze('All staff must comply with rules.', 'comply', '동사 (v.)'), 'All staff must ______ with rules.');
  assert.ok(vbMaskWordHead('comply').startsWith('c ') && vbMaskWordHead('comply').endsWith('y'));
  const ety = vbAnalyzeEtymology('prescription');
  assert.ok(ety.parts.some((p) => p.role === '접두사') && ety.parts.some((p) => p.role === '어근'));
});

test('Pillar 2 & 3: buildStudentWeaknessSummary & pickSelfQuizWordIds prioritize 모름, leeches, and weak grammar', () => {
  const now = Date.now();
  const results = [
    {
      score: 60,
      details: [
        { wordId: 'w1', word: 'comply', userAns: VB_DONT_KNOW, isCorrect: false },
        { wordId: 'w7', word: 'postpone', userAns: 'approve', isCorrect: false },
        { wordId: 'w1', word: 'comply', userAns: VB_DONT_KNOW, isCorrect: false },
        { wordId: 'w8', word: 'approve', userAns: 'approve', isCorrect: true, hesitant: true, latencySec: 9.5 }
      ]
    }
  ];
  const fsrsMap = {
    w6: { reps: 6, lapses: 4, stability: 3, lastReview: now - 86400000, dueAt: now - 1000 },
    w8: { reps: 4, lapses: 0, stability: 30, lastReview: now - 86400000, dueAt: now + 86400000 * 25 }
  };
  const grammarStats = {
    'g18:0': { n: 4, c: 1, last: now, ok: false },
    'g18:1': { n: 2, c: 0, last: now, ok: false }
  };
  const sum = buildStudentWeaknessSummary({ results, fsrsMap, grammarStats, words: SAMPLE_POOL, starredIds: ['w4'], nowMs: now });
  assert.deepEqual(sum.dontKnowIds, ['w1']);
  assert.deepEqual(sum.leechIds, ['w6']);
  assert.equal(sum.topWrongWords[0].wordObj.word, 'comply');
  assert.equal(sum.topWrongWords[0].dk, 2);
  assert.equal(sum.dkRatioPct, 67);
  assert.equal(sum.weakGrammarUnits[0].unitId, 'g18');

  const quizIds = pickSelfQuizWordIds({ scope: 'weak', size: 5, words: SAMPLE_POOL, weakWordIds: sum.weakWordIds, dueWordIds: ['w6'] });
  assert.equal(quizIds.length, 5);
  assert.ok(quizIds.includes('w1'));

  // Verify solid word threshold fix (low retrievability card must NOT count as solid)
  const rep = buildLearningReport({
    fsrsMap: {
      lowR: { dueAt: now - 86400000 * 200, stability: 25, lastReview: now - 86400000 * 300, lapses: 0 },
      highR: { dueAt: now + 86400000 * 20, stability: 30, lastReview: now - 86400000, lapses: 0 }
    },
    wordIds: ['lowR', 'highR'],
    nowMs: now
  });
  assert.equal(rep.vocab.solid, 1);
});

test('Pillar 4: tutor report diagnoses 모름 vs trap errors, computes score trend, and safely separates same-name students by studentId', () => {
  const students = [
    { id: 'stu-1', name: '김민수', target: '850점' },
    { id: 'stu-2', name: '김민수', target: '700점' }
  ];
  const results = [
    {
      studentId: 'stu-1',
      studentName: '김민수(구이름)',
      score: 90,
      passed: true,
      details: [{ wordId: 'w1', word: 'comply', userAns: 'comply', isCorrect: true, latencySec: 3.2 }]
    },
    {
      studentId: 'stu-1',
      studentName: '김민수',
      score: 75,
      passed: false,
      details: [{ wordId: 'w2', word: 'compliance', userAns: VB_DONT_KNOW, isCorrect: false, latencySec: 5.0 }]
    },
    {
      studentId: 'stu-2',
      studentName: '김민수',
      score: 50,
      passed: false,
      details: [
        { wordId: 'w4', word: 'complement', userAns: 'compliment', isCorrect: false, latencySec: 6.0 },
        { wordId: 'w7', word: 'postpone', userAns: 'approve', isCorrect: false, latencySec: 7.0 },
        { wordId: 'w8', word: 'approve', userAns: 'approve', isCorrect: true, hesitant: true, latencySec: 10.2 }
      ]
    }
  ];

  assert.equal(matchesStudentRecord(results[0], students[0], students), true);
  assert.equal(matchesStudentRecord(results[0], students[1], students), false);

  const summaries = studentSummaries(results, [], students);
  assert.equal(summaries[0].count, 2);
  assert.equal(summaries[1].count, 1);
  assert.notEqual(summaries[0].filterKey, summaries[1].filterKey);

  const beh1 = diagnoseWrongBehavior(results.slice(0, 2));
  assert.equal(beh1.unlearnedPct, 100);
  const beh2 = diagnoseWrongBehavior([results[2]]);
  assert.equal(beh2.trapPct, 100);
  assert.equal(beh2.hesitantCount, 1);

  assert.deepEqual(frequentDontKnowWords(results).map((x) => x.word), ['compliance']);
  assert.deepEqual(collectHesitantWordIds(results), ['w8']);

  const tr = computeScoreTrend([{ score: 88, passed: true }, { score: 86, passed: true }, { score: 84, passed: true }, { score: 70, passed: false }, { score: 68, passed: false }]);
  assert.equal(tr.tone, 'up');
  assert.ok(tr.delta >= 15);
});

test('Pillar 5: A4 TOEIC Part 5 print sheet keeps identical seeded option order between question sheet and answer key', () => {
  const targetWords = [SAMPLE_POOL[0], SAMPLE_POOL[6], { id: 'custom1', word: 'streamline', pos: '동사 (v.)', meaning: '간소화하다, 효율화하다' }];
  const itemsA = buildVocabPart5PrintItems(targetWords, SAMPLE_POOL, 'seed-2026');
  const itemsB = buildVocabPart5PrintItems(targetWords, SAMPLE_POOL, 'seed-2026');
  assert.equal(itemsA.length, 3);
  assert.deepEqual(itemsA, itemsB, 'Question sheet and answer sheet must have identical option order');
  assert.equal(itemsA[0].num, 101);
  assert.equal(itemsA[0].kind, 'cloze');
  assert.ok(itemsA[0].prompt.includes('______'));
  assert.equal(itemsA[0].options.length, 4);
  assert.equal(itemsA[2].kind, 'meaning', 'Word without exampleEn falls back cleanly to 4-choice meaning');

  const qHtml = buildVocabPart5PrintSheetHtml({ title: '주간 테스트', studentName: '이학생', wordsList: targetWords, pool: SAMPLE_POOL, format: 'part5', dateLabel: '2026-12-06', seed: 'seed-2026' });
  const aHtml = buildVocabPart5PrintSheetHtml({ title: '주간 테스트', studentName: '이학생', wordsList: targetWords, pool: SAMPLE_POOL, format: 'part5_answer', dateLabel: '2026-12-06', seed: 'seed-2026' });
  assert.equal(qHtml.includes('정답 및 어휘 해설'), false);
  assert.equal(aHtml.includes('정답 및 어휘 해설'), true);
  assert.ok(aHtml.includes('comply with'));
});
