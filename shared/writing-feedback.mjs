// VocaBridge v11.4 — 자체 영작 문법·철자·구문 피드백 엔진 (규칙 기반 + 사전 검사)
// 단일 원본: 수정 후 `npm run sync` 로 tutor/student index.html 에 주입된다.
//
// 왜 바꿨나:
//  - 기존에는 외부 공개 문법 검사 API 를 브라우저에서 직접 호출했다. 그 API 약관은
//    상용/자동화 사용을 금지하고 있어 유료·상용 서비스에서 그대로 쓰면 약관 위반 소지가 있다.
//    (요청 문장이 외부 서버로 전송되는 개인정보 처리 문제도 있었다.)
//  - 그래서 외부 호출 없이 앱 안에서 도는 규칙 기반 엔진으로 바꾼다. 토익 학습자에게 실제로
//    자주 나오는 오류(전치사 결합·불가산 명사·주어-동사 수 일치·철자)를 겨냥한다.
//
// 순수 함수만 둔다 (DOM/네트워크 의존 없음 → tests/unit/v114_p2p_writing_security.test.mjs).

export const VB_WRITING_ENGINE_VERSION = 'v11.4-local';

// 사전(어휘장)에 반드시 있어야 하는 기본 기능어·초급 어휘. 앱의 토익 단어장(3,500+)과 합쳐 쓴다.
export const VB_WRITING_CORE_WORDS = `a able about above accept according account across act add address after again against age ago agree air all allow almost alone along already also always am among amount an and another answer any anyone anything appear apply area around as ask at attend available away back bad bag bank base be became because become been before begin behind being believe below best better between beyond big bill board body book both break bring build business but buy by call can capital car card care carry case catch cause cell center century certain chair chance change check child choose city class clear close club cold college color come commercial committee common company compare complete concern condition conference consider contain continue control cost could country course cover create current customer cut daily data date day deal decide decision deep deliver demand department depend describe design detail develop die difference different difficult dinner direct discuss do doctor dog door down draw drive drop during each early east easy eat economy education effect effort eight either else employ employee end energy enjoy enough enter entire environment even evening event ever every everyone everything evidence exactly example except expect experience explain eye face fact fail fall family far fast father fear feel few field fight figure fill film final find fine finger finish fire firm first fish five floor fly focus follow food foot for force forget form former forward four free friend from front full fund future game general get girl give glass go goal good government great green grow guess gun guy hair half hand hang happen happy hard have he head hear heart heat heavy help her here herself high him himself his history hit hold home hope horse hospital hot hotel hour house how however huge human hundred husband idea if image imagine impact important improve in include increase indicate individual industry information inside instead interest international into involve issue it item its itself job join just keep key kid kill kind kitchen know knowledge land language large last late later laugh law lay lead learn least leave left leg less let letter level lie life light like likely line list listen little live local long look lose lot love low machine main maintain major make man manage manager many market matter may maybe mean measure media meet member mention message method middle might military million mind minute miss mission model modern moment money month more morning most mother move movie much music must my myself name nation national natural nature near nearly necessary need network never new news next nice night no none nor not note nothing notice now number occur of off offer office official often oh oil ok old on once one only open operation option or order organization other others our out outside over own owner page paper parent part particular party pass past pay people per perform perhaps period person phone pick picture piece place plan plant play player point police policy political poor popular position possible power practice prepare present president pressure pretty prevent price private probably problem process produce product program project property protect prove provide public pull purpose push put quality question quickly quite race radio raise range rate rather reach read ready real reality realize really reason receive recent record red reduce reflect region relate relationship religious remain remember remove report represent require research resource respond response responsibility rest result return reveal rich right rise risk road rock role room rule run safe same save say scene school science score sea season seat second section security see seek seem sell send sense series serious serve service set seven several shake share she shoot short should show side sign significant similar simple simply since sing single sister sit site situation six size skill skin small smile so social society soldier some someone something sometimes son song soon sort sound source south space speak special specific speech spend sport spring staff stage stand standard star start state stay step still stock stop store story strategy street strong structure student study stuff style subject success such suddenly suffer suggest summer support sure system table take talk task tax teach teacher team technology tell ten tend term test than thank that the their them themselves then theory there these they thing think third this those though thought thousand threat three through throughout throw thus time to today together tonight too top total tough toward town trade traditional travel treat trial trip trouble true truth try turn two type under understand unit until up upon us use usually value various very victim view violence visit voice vote wait walk wall want war watch water way we weapon wear week weight well west what whatever when where whether which while white who whole whom whose why wide wife will win wind window wish with within without woman wonder word work worker world worry would write writer wrong yard yeah year yes yet you young your yourself yourselves`.split(/\s+/);

// 토익·교실 문장에서 자주 틀리는 불가산 명사(복수형 금지)
export const VB_WRITING_UNCOUNTABLE = ['information', 'advice', 'equipment', 'furniture', 'luggage', 'baggage', 'knowledge', 'software', 'feedback', 'homework', 'staff', 'money', 'research', 'traffic', 'accommodation', 'progress', 'machinery', 'merchandise'];

// 규칙 목록: { id, pattern, message }  — pattern 은 정규식, sentence 전체에 test 한다.
export const VB_WRITING_RULES = [
  { id: 'discuss-about', pattern: /\bdiscuss(?:es|ed|ing)?\s+about\b/i, message: 'discuss는 완전타동사이므로 about 없이 목적어를 바로 씁니다 (discuss the issue).' },
  { id: 'mention-about', pattern: /\bmention(?:s|ed|ing)?\s+about\b/i, message: 'mention은 타동사이므로 about을 쓰지 않습니다 (mention the plan).' },
  { id: 'attend-to-event', pattern: /\battend(?:s|ed|ing)?\s+to\s+(?:the\s+)?(?:meeting|conference|class|seminar|event|workshop)\b/i, message: '행사 참석 의미의 attend는 전치사 to 없이 목적어를 바로 취합니다 (attend the meeting).' },
  { id: 'marry-with', pattern: /\bmarry(?:ing|ied|ies)?\s+with\b/i, message: 'marry는 타동사이므로 with 없이 목적어를 바로 씁니다 (marry him).' },
  { id: 'reach-to', pattern: /\breach(?:es|ed|ing)?\s+to\b/i, message: 'reach는 타동사이므로 to 없이 목적지를 바로 씁니다 (reach the station).' },
  { id: 'comply-with', pattern: /\bcomply\s+(?!with\b)[a-z]+/i, message: 'comply는 자동사이므로 뒤에 전치사 with가 필요합니다 (comply with the rules).' },
  { id: 'listen-music', pattern: /\blisten(?:s|ed|ing)?\s+(?:to\s+)?(?:music|the\s+radio)\b/i, message: 'listen은 자동사이므로 listen to music처럼 to를 붙입니다.' },
  { id: 'depend-of', pattern: /\bdepend(?:s|ed|ing)?\s+of\b/i, message: 'depend는 전치사 on(또는 upon)과 씁니다 (depend on the result).' },
  { id: 'interested-about', pattern: /\binterested\s+about\b/i, message: 'interested는 전치사 in과 씁니다 (interested in the position).' },
  { id: 'arrive-to', pattern: /\barrive(?:s|d|ing)?\s+to\s+(?:the\s+)?(?:office|school|station|airport|hotel|city)\b/i, message: '도착지에는 arrive at(장소) 또는 arrive in(도시·국가)을 씁니다.' },
  { id: 'explain-me', pattern: /\bexplain(?:s|ed|ing)?\s+me\b/i, message: 'explain은 explain the plan to me처럼 to를 씁니다.' },
  { id: 'suggest-me', pattern: /\bsuggest(?:s|ed|ing)?\s+me\b/i, message: 'suggest는 suggest a plan to me처럼 to를 씁니다.' },
  { id: 'am-agree', pattern: /\b(?:am|is|are|was|were)\s+agree\b/i, message: 'agree는 동사입니다. "I agree" 또는 "I am in agreement"로 씁니다.' },
  { id: 'comprise-of', pattern: /\bcomprise(?:s|d)?\s+of\b/i, message: 'comprise는 of 없이 목적어를 바로 취합니다 (comprise five parts).' },
  { id: 'reason-because', pattern: /\bthe\s+reason\s+(?:is|was)\s+because\b/i, message: 'the reason is that ... 형태로 씁니다 (because 중복 금지).' },
  { id: 'double-comparative', pattern: /\b(?:more|most)\s+(?:better|worse|easier|faster|slower|larger|smaller|higher|lower|bigger|longer|shorter|cheaper|harder|stronger|older|younger|earlier|later)\b/i, message: '비교급·최상급에 more/most를 겹쳐 쓰지 않습니다 (better, the easiest).' },
  { id: 'uncountable-plural', pattern: /\b(informations|advices|equipments|furnitures|luggages|baggages|knowledges|softwares|feedbacks|homeworks|researches|traffics|accommodations|merchandises|progresses)\b/i, message: '불가산 명사는 복수형으로 쓰지 않습니다 (information, advice, equipment ...).' },
  { id: 'subj-verb-he', pattern: /\b(?:he|she|it)\s+(?:have|do|go|make|take|need|want|use|work|help|show|seem|look|get|give|come|know|think|say|tell|find|keep)\b/i, message: '3인칭 단수 주어 뒤 동사에는 -s를 붙입니다 (he has, she goes).' },
  { id: 'subj-verb-each', pattern: /\b(?:each|every)\s+[a-z]+\s+have\b/i, message: 'each/every는 단수 취급이므로 has를 씁니다.' },
  { id: 'there-is-plural', pattern: /\bthere\s+is\s+(?:many|several|two|three|four|five|six|seven|eight|nine|ten|a\s+lot\s+of|lots\s+of|a\s+few)\b/i, message: '복수 명사에는 there are를 씁니다 (There are many reasons).' },
  { id: 'do-past', pattern: /\b(?:didn't|did\s+not|doesn't|does\s+not)\s+(?:went|came|saw|took|made|got|said|told|thought|knew|found|gave|bought|brought|began|wrote|spoke|ran|ate|drank|broke|chose|drove|flew|grew|kept|left|lost|met|paid|sent|sat|slept|stood|taught|understood|won|wore)\b/i, message: 'did/does 뒤에는 동사원형을 씁니다 (didn\'t go).' },
  { id: 'have-past', pattern: /\b(?:has|have|had)\s+(?:went|came|saw|took|gave|began|wrote|spoke|ran|ate|drank|broke|chose|drove|flew|grew|knew|threw|wore|forgot|did)\b/i, message: '현재완료에는 과거분사를 씁니다 (has gone, has taken).' },
  { id: 'article-a-vowel', pattern: /\ba\s+(?:[aeio]|hour|honest|honor|heir)[a-z]*\b/i, message: '모음 발음 앞에서는 부정관사 an을 씁니다 (an hour, an issue).' },
  { id: 'article-an-consonant', pattern: /\ban\s+(?:[bcdfgjklmnpqrstvwxyz]|university|useful|unit|user|European|one)[a-z]*\b/i, message: '자음 발음 앞에서는 부정관사 a를 씁니다 (a university, a user).' },
  { id: 'duplicate-word', pattern: /\b([A-Za-z]{2,})\s+\1\b/i, message: '같은 단어가 두 번 반복되었습니다.' },
  { id: 'space-before-punct', pattern: /\s+[.,!?;:]/i, message: '마침표·쉼표 앞에는 공백을 넣지 않습니다.' },
  { id: 'comma-no-space', pattern: /,[A-Za-z]/i, message: '쉼표 뒤에는 한 칸 띄어 씁니다.' },
  { id: 'double-space', pattern: /[^\s] {2,}[^\s]/i, message: '단어 사이 공백은 한 칸으로 정리해 주세요.' }
];

// 정규식 오탐 방지용 예외(문장에 이 표현이 있으면 해당 규칙은 건너뛴다)
export const VB_WRITING_RULE_EXCEPTIONS = {
  'article-a-vowel': /\ba\s+(?:one|once|uniform|unique|union|unit|university|user|usual|useful|utility|European|euro|U\.S|UFO)\b/i,
  'article-an-consonant': /\ban\s+(?:hour|honest|honor|honour|heir|MBA|FAQ|SNS|X-ray)\b/i,
  'space-before-punct': /\d\s*[.,]\s*\d/,
  'comma-no-space': /\d,\d{3}/
};

function vbWritingSafeRegex(rule) {
  try {
    return new RegExp(rule.pattern.source, rule.pattern.flags);
  } catch (e) {
    return null;
  }
}

/** 문장 → 소문자 토큰 배열 */
export function vbWritingTokens(sentence) {
  return (String(sentence || '').match(/[A-Za-z][A-Za-z'’-]*/g) || []).map((t) => t.toLowerCase());
}

/** 규칙 기반 오류 탐지. 언어·철자 사전 없이도 동작한다. */
export function vbWritingRuleIssues(sentence) {
  const s = String(sentence || '');
  const issues = [];
  const hits = [];
  VB_WRITING_RULES.forEach((rule) => {
    const re = vbWritingSafeRegex(rule);
    if (!re) return;
    const ex = VB_WRITING_RULE_EXCEPTIONS[rule.id];
    if (!re.test(s)) return;
    if (ex && ex.test(s)) return;
    issues.push(rule.message);
    hits.push(rule.id);
  });
  return { issues, hits };
}

/** Damerau-Levenshtein 거리(인접 전위 포함). 짧은 단어 철자 제안용. */
export function vbWritingDistance(a, b) {
  const s = String(a || '');
  const t = String(b || '');
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const rows = s.length + 1;
  const cols = t.length + 1;
  const d = [];
  for (let i = 0; i < rows; i += 1) { d.push(new Array(cols).fill(0)); d[i][0] = i; }
  for (let j = 0; j < cols; j += 1) d[0][j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[rows - 1][cols - 1];
}

/** 굴절형 후보: 복수·과거·진행·부사형을 원형 후보로 되돌린다. */
export function vbWritingLemmaCandidates(token) {
  const t = String(token || '').toLowerCase();
  const out = new Set([t]);
  const add = (v) => { if (v && v.length >= 3) out.add(v); };
  if (t.endsWith('ies') && t.length > 4) add(t.slice(0, -3) + 'y');
  if (t.endsWith('es') && t.length > 4) add(t.slice(0, -2));
  if (t.endsWith('s') && !t.endsWith('ss') && t.length > 3) add(t.slice(0, -1));
  if (t.endsWith('ied') && t.length > 4) add(t.slice(0, -3) + 'y');
  if (t.endsWith('ed') && t.length > 4) { add(t.slice(0, -2)); add(t.slice(0, -1)); }
  if (t.endsWith('ing') && t.length > 5) { add(t.slice(0, -3)); add(t.slice(0, -3) + 'e'); }
  if (t.endsWith('ly') && t.length > 4) add(t.slice(0, -2));
  if (t.endsWith('est') && t.length > 5) add(t.slice(0, -3));
  if (t.endsWith('er') && t.length > 4) add(t.slice(0, -2));
  if (/([bcdfgklmnprstvz])\1(ed|ing)$/.test(t)) add(t.replace(/([bcdfgklmnprstvz])\1(ed|ing)$/, '$1'));
  return Array.from(out);
}

export function vbWritingLexicon(list) {
  const set = new Set();
  if (list && typeof list.forEach === 'function') {
    list.forEach((w) => {
      const v = String(w || '').toLowerCase().trim();
      if (v) set.add(v);
    });
  }
  return set;
}

/**
 * 사전 기반 철자 검사. 편집거리 1 이내의 사전 단어가 있을 때만 '오타 가능성'으로 알린다.
 * (사전에 없는 고유명사·전문용어를 함부로 틀렸다고 표시하지 않기 위해서다.)
 */
export function vbWritingSpellIssues(sentence, lexicon, opts) {
  const words = vbWritingTokens(sentence);
  const issues = [];
  const suggestions = [];
  const target = opts && opts.targetWord ? String(opts.targetWord).toLowerCase() : '';
  const lemmaFn = opts && typeof opts.lemmas === 'function' ? opts.lemmas : null;
  const seen = new Set();
  words.forEach((w) => {
    if (w.length < 4 || seen.has(w)) return;
    seen.add(w);
    if (lexicon.has(w) || w === target) return;
    const candidates = lemmaFn ? lemmaFn(w) : vbWritingLemmaCandidates(w);
    if (candidates.some((c) => lexicon.has(String(c).toLowerCase()) || String(c).toLowerCase() === target)) return;
    let best = '';
    let bestD = 99;
    let bestPrefix = -1;
    // 길이 차가 1 이하이고 6자 이상일 때만 전위(recieved→receive)까지 허용한다.
    // (safety→safe 처럼 파생어를 오타로 오인하지 않기 위해서다.)
    const limit = 1;
    lexicon.forEach((known) => {
      if (known.length < 3) return;
      if (Math.abs(known.length - w.length) > 2) return;
      if (known[0] !== w[0]) return;
      const dist = vbWritingDistance(w, known);
      let prefix = 0;
      while (prefix < w.length && prefix < known.length && w[prefix] === known[prefix]) prefix += 1;
      if (dist < bestD || (dist === bestD && prefix > bestPrefix)) { bestD = dist; best = known; bestPrefix = prefix; }
    });
    // 목표 단어가 주어진 연습에서는, 철자가 목표 단어에 가깝다면 그 단어를 먼저 제안한다.
    if (target && target !== w && w.length >= 4) {
      const td = vbWritingDistance(w, target);
      if (td <= 2 && td <= bestD + 1) { best = target; bestD = td; }
    }
    const allowed = (w.length >= 6 && best && Math.abs(best.length - w.length) <= 1) ? 2 : limit;
    if (best && bestD <= allowed) {
      issues.push(`철자를 확인해 주세요: '${w}' → '${best}'.`);
      suggestions.push({ word: w, suggestion: best, distance: bestD });
    }
  });
  return { issues, suggestions };
}

/**
 * 영작 점검 통합 엔진.
 * @param {string} sentence 학생이 쓴 문장
 * @param {{word?:string, prepositions?:string[]}} targetWordObj 목표 단어
 * @param {{lexicon?:Set<string>|string[], lemmas?:Function}} opts
 */
export function vbCheckWriting(sentence, targetWordObj, opts) {
  const s = String(sentence || '').trim();
  const options = opts || {};
  const issues = [];
  const suggestions = [];
  const ruleIds = [];
  if (!s) {
    return { ok: false, issues: ['영문장을 먼저 입력해 주세요.'], suggestions, usedTarget: false, ruleIds, source: 'VocaBridge 자체 영작 점검 엔진 (규칙 기반)', engine: VB_WRITING_ENGINE_VERSION, checkedAt: Date.now() };
  }
  const tokens = vbWritingTokens(s);
  const targetLow = String((targetWordObj && targetWordObj.word) || '').toLowerCase().trim();
  const lemmaFn = typeof options.lemmas === 'function' ? options.lemmas : null;
  const usedTarget = Boolean(targetLow) && tokens.some((tk) => {
    if (tk === targetLow) return true;
    const cands = lemmaFn ? lemmaFn(tk) : vbWritingLemmaCandidates(tk);
    return cands.some((c) => String(c).toLowerCase() === targetLow);
  });
  if (targetLow && !usedTarget) {
    issues.push(`목표 단어 '${targetWordObj.word}'(또는 변형어)가 문장에 포함되지 않았습니다.`);
  }
  if (!/^[A-Z]/.test(s)) issues.push('문장의 첫 글자는 대문자로 시작해야 합니다.');
  if (!/[.!?]$/.test(s)) issues.push('문장 끝에 마침표(.), 물음표(?) 또는 느낌표(!)를 붙여 주세요.');
  if (tokens.length < 4) issues.push('단어의 쓰임을 익히려면 최소 4단어 이상의 완전한 문장으로 작성해 보세요.');

  const ruled = vbWritingRuleIssues(s);
  ruled.issues.forEach((msg) => issues.push(msg));
  ruled.hits.forEach((id) => ruleIds.push(id));

  let lexicon = null;
  if (options.lexicon instanceof Set) lexicon = options.lexicon;
  else if (Array.isArray(options.lexicon)) lexicon = vbWritingLexicon(options.lexicon);
  else lexicon = vbWritingLexicon(VB_WRITING_CORE_WORDS);
  if (lexicon.size < 100) VB_WRITING_CORE_WORDS.forEach((w) => lexicon.add(w));

  const spell = vbWritingSpellIssues(s, lexicon, { targetWord: targetLow, lemmas: lemmaFn });
  spell.issues.forEach((msg) => issues.push(msg));
  spell.suggestions.forEach((x) => suggestions.push(x));

  return {
    ok: issues.length === 0,
    issues,
    suggestions,
    usedTarget,
    ruleIds,
    wordCount: tokens.length,
    source: 'VocaBridge 자체 영작 점검 엔진 (규칙 기반 + 사전 검사)',
    engine: VB_WRITING_ENGINE_VERSION,
    checkedAt: Date.now()
  };
}
