// 시험을 내기 전에는 정답을 뺀 문항만 학생 기기로 보낸다.
import { vbVoiceName } from './voice-files.mjs';
// 단일 원본: 수정 후 `npm run sync` 로 tutor/student index.html 에 주입된다.
//
//  - 서버로 보낸 시험은 DB가 같은 규칙으로 가린다 (supabase/migrations/013_v1186_exam_answer_keys.sql 의 vb_mask_exam_items).
//    두 곳의 결과가 같은지는 tests/security/exam_answer_keys.sh 가 확인한다. 한쪽을 고치면 다른 쪽도 고친다.
//  - 이 파일은 실시간 수업 연결로 보낼 때와, 학생 화면이 가려진 문항을 그릴 때 쓴다.
//  - 남기는 값은 문제를 그리는 데 꼭 필요한 것뿐이다. 새 값을 더할 때는 정답을 알려 주지 않는지 먼저 본다.
//
// 순수 함수만 둔다 (tests/unit/exam_mask.test.mjs).

export const VB_EXAM_BLANK = '____';

/** 가린 문항의 번호. 단어 번호(wordId)는 단어장에서 바로 답을 찾을 수 있어 쓰지 않는다. */
export function vbExamPublicId(idx) { return `q${idx + 1}`; }

export function vbIsMaskedItem(it) { return Boolean(it && it.masked === true); }

export function vbHasMaskedItems(items) { return Array.isArray(items) && items.some(vbIsMaskedItem); }

/** 예문에서 정답 자리와 표제어의 다른 변화형(condense → condenses)을 빈칸으로 바꾼다. 정답을 못 찾으면 예문을 통째로 뺀다. */
function vbMaskExamSentence(sentence, answer, word) {
  const s = String(sentence || '');
  const pat = String(answer || '').trim().split(/\s+/).filter(Boolean)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
  if (!s || !pat) return '';
  const head = String(word || '').trim();
  const forms = /^[A-Za-z]{3,}$/.test(head) ? `|${head.replace(/[ey]$/i, '')}(?:s|es|ed|ing|e|y|ies|ied)?` : '';
  const out = s.replace(new RegExp(`(?<![A-Za-z'’-])(?:${pat}${forms})(?![A-Za-z-])`, 'gi'), VB_EXAM_BLANK);
  return out === s ? '' : out;
}

export function vbMaskExamItem(item, idx) {
  const it = item || {};
  const str = (v) => (v == null ? '' : String(v));
  const id = vbExamPublicId(idx);
  const answer = Array.isArray(it.acceptableAnswers) ? str(it.acceptableAnswers[0]).trim() : '';
  const out = {
    masked: true,
    itemId: id,
    wordId: id,
    qType: str(it.qType),
    options: Array.isArray(it.options) ? it.options.slice() : [],
    word: str(it.word),
    meaning: '',
    ipa: '',
    pos: str(it.pos),
    exampleEn: '',
    exampleKo: '',
    grammar: ''
  };
  if (out.qType === 'meaning') {
    out.ipa = str(it.ipa);
  } else if (out.qType === 'collocation') {
    out.word = '';
    out.pos = '';
    out.exampleEn = vbMaskExamSentence(it.exampleEn, answer, it.word);
    out.exampleKo = str(it.exampleKo);
  } else if (out.qType === 'spelling') {
    // 화면에 원래 보이던 힌트(첫 글자와 글자 수)만 남긴다.
    out.word = answer.slice(0, 1) + '_'.repeat(Math.max(0, answer.length - 1));
    out.meaning = str(it.meaning);
    out.voice = vbVoiceName(answer);
  } else if (out.qType === 'grammar') {
    if (idx === 0) out.unitId = str(it.unitId); // '개념 보기' 단추가 여는 단원
  }
  return out;
}

export function vbMaskExamItems(items) {
  return (Array.isArray(items) ? items : []).map(vbMaskExamItem);
}

/** 실시간 수업 연결로 보낼 시험. 정답을 다시 만들 수 있는 값(시험 코드, 문법 문항 번호)도 뺀다. */
export function vbMaskAssignmentForStudent(assignment) {
  const out = Object.assign({}, assignment, { examItemsSnapshot: vbMaskExamItems(assignment && assignment.examItemsSnapshot) });
  delete out.shareCode;
  delete out.grammarKeys;
  delete out.grammarSeed;
  return out;
}

/** 가린 예문을 빈칸 조각으로 나눈다. → [{ text, hit }] */
export function vbMaskedSegments(sentence) {
  const parts = String(sentence || '').split(VB_EXAM_BLANK);
  return parts.flatMap((text, i) => (i ? [{ text: VB_EXAM_BLANK, hit: true }] : []).concat(text ? [{ text, hit: false }] : []));
}
