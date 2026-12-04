// VocaBridge V2 Shared Module: Exam State Machine & Grading Logic
export const ALLOWED_TRANSITIONS = {
  draft: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'submitted', 'expired', 'cancelled'],
  in_progress: ['submitted', 'expired'],
  submitted: [],
  expired: [],
  cancelled: []
};

export function canTransitionStatus(fromStatus, toStatus) {
  return Boolean(ALLOWED_TRANSITIONS[fromStatus] && ALLOWED_TRANSITIONS[fromStatus].includes(toStatus));
}

export function gradeExamSubmission(questions, answersMap, passScore = 80) {
  let correctCount = 0;
  const wrongWordIds = [];
  const details = questions.map((q, idx) => {
    const rawAns = answersMap ? answersMap[idx] : undefined;
    const userAns = String(rawAns ?? '').trim();
    const expected = String(q.correctAnswer ?? '').trim();
    const isCorrect = userAns.length > 0 && (q.qType === 'spelling'
      ? userAns.toLowerCase() === expected.toLowerCase()
      : userAns === expected);
    if (isCorrect) correctCount += 1;
    else if (q.wordObj && q.wordObj.id) wrongWordIds.push(q.wordObj.id);
    return { wordId: q.wordObj?.id, userAns: userAns || '(미응답)', correctAnswer: q.correctAnswer, isCorrect };
  });
  const total = questions.length;
  const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  return { total, correctCount, score, passed: score >= passScore, wrongWordIds, details };
}
