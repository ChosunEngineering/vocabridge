// =========================================================================
// 단어 변화형 · 예문 빈칸 출제 (v8)
//  - 예문 속 표제어의 실제 형태(복수형, 과거형, -ing, 비교급 …)를 정확히 찾아 빈칸으로 만든다.
//  - 빈칸 보기 4개를 토익 Part 5처럼 같은 형태로 맞춘다. (postponed / canceled / …)
//  - 정답이 둘이 되는 보기(동의어 · 뜻이 겹치는 단어)는 오답 보기에서 뺀다.
// 순수 함수만 둔다. 앱 상태를 읽지 않는다. (tests/unit/v8_learning.test.mjs)
// =========================================================================

// 불규칙 동사: 원형 → [과거, 과거분사]
export const VB_IRREGULAR_VERBS = {
  arise: ['arose', 'arisen'], awake: ['awoke', 'awoken'], be: ['was', 'been'], bear: ['bore', 'borne'],
  beat: ['beat', 'beaten'], become: ['became', 'become'], begin: ['began', 'begun'], bend: ['bent', 'bent'],
  bet: ['bet', 'bet'], bid: ['bid', 'bid'], bind: ['bound', 'bound'], bite: ['bit', 'bitten'], bleed: ['bled', 'bled'],
  blow: ['blew', 'blown'], break: ['broke', 'broken'], breed: ['bred', 'bred'], bring: ['brought', 'brought'],
  broadcast: ['broadcast', 'broadcast'], build: ['built', 'built'], burst: ['burst', 'burst'], buy: ['bought', 'bought'],
  cast: ['cast', 'cast'], catch: ['caught', 'caught'], choose: ['chose', 'chosen'], cling: ['clung', 'clung'],
  come: ['came', 'come'], cost: ['cost', 'cost'], creep: ['crept', 'crept'], cut: ['cut', 'cut'], deal: ['dealt', 'dealt'],
  dig: ['dug', 'dug'], do: ['did', 'done'], draw: ['drew', 'drawn'], drink: ['drank', 'drunk'], drive: ['drove', 'driven'],
  eat: ['ate', 'eaten'], fall: ['fell', 'fallen'], feed: ['fed', 'fed'], feel: ['felt', 'felt'], fight: ['fought', 'fought'],
  find: ['found', 'found'], flee: ['fled', 'fled'], fling: ['flung', 'flung'], fly: ['flew', 'flown'],
  forbid: ['forbade', 'forbidden'], forecast: ['forecast', 'forecast'], foresee: ['foresaw', 'foreseen'],
  forget: ['forgot', 'forgotten'], forgive: ['forgave', 'forgiven'], freeze: ['froze', 'frozen'], get: ['got', 'gotten'],
  give: ['gave', 'given'], go: ['went', 'gone'], grind: ['ground', 'ground'], grow: ['grew', 'grown'], hang: ['hung', 'hung'],
  have: ['had', 'had'], hear: ['heard', 'heard'], hide: ['hid', 'hidden'], hit: ['hit', 'hit'], hold: ['held', 'held'],
  hurt: ['hurt', 'hurt'], input: ['input', 'input'], keep: ['kept', 'kept'], kneel: ['knelt', 'knelt'], know: ['knew', 'known'],
  lay: ['laid', 'laid'], lead: ['led', 'led'], leave: ['left', 'left'], lend: ['lent', 'lent'], let: ['let', 'let'],
  lie: ['lay', 'lain'], light: ['lit', 'lit'], lose: ['lost', 'lost'], make: ['made', 'made'], mean: ['meant', 'meant'],
  meet: ['met', 'met'], mislead: ['misled', 'misled'], mistake: ['mistook', 'mistaken'],
  misunderstand: ['misunderstood', 'misunderstood'], outdo: ['outdid', 'outdone'], overcome: ['overcame', 'overcome'],
  overdo: ['overdid', 'overdone'], overhear: ['overheard', 'overheard'], override: ['overrode', 'overridden'],
  overrun: ['overran', 'overrun'], oversee: ['oversaw', 'overseen'], oversleep: ['overslept', 'overslept'],
  overtake: ['overtook', 'overtaken'], overthrow: ['overthrew', 'overthrown'], pay: ['paid', 'paid'], prepay: ['prepaid', 'prepaid'],
  put: ['put', 'put'], quit: ['quit', 'quit'], read: ['read', 'read'], rebuild: ['rebuilt', 'rebuilt'], redo: ['redid', 'redone'],
  rehear: ['reheard', 'reheard'], remake: ['remade', 'remade'], repay: ['repaid', 'repaid'], reset: ['reset', 'reset'],
  resell: ['resold', 'resold'], retell: ['retold', 'retold'], rethink: ['rethought', 'rethought'], rewrite: ['rewrote', 'rewritten'],
  ride: ['rode', 'ridden'], ring: ['rang', 'rung'], rise: ['rose', 'risen'], run: ['ran', 'run'], say: ['said', 'said'],
  see: ['saw', 'seen'], seek: ['sought', 'sought'], sell: ['sold', 'sold'], send: ['sent', 'sent'], set: ['set', 'set'],
  shake: ['shook', 'shaken'], shed: ['shed', 'shed'], shine: ['shone', 'shone'], shoot: ['shot', 'shot'], show: ['showed', 'shown'],
  shrink: ['shrank', 'shrunk'], shut: ['shut', 'shut'], sing: ['sang', 'sung'], sink: ['sank', 'sunk'], sit: ['sat', 'sat'],
  sleep: ['slept', 'slept'], slide: ['slid', 'slid'], speak: ['spoke', 'spoken'], speed: ['sped', 'sped'], spend: ['spent', 'spent'],
  spin: ['spun', 'spun'], split: ['split', 'split'], spread: ['spread', 'spread'], spring: ['sprang', 'sprung'],
  stand: ['stood', 'stood'], steal: ['stole', 'stolen'], stick: ['stuck', 'stuck'], sting: ['stung', 'stung'],
  strike: ['struck', 'struck'], strive: ['strove', 'striven'], swear: ['swore', 'sworn'], sweep: ['swept', 'swept'],
  swim: ['swam', 'swum'], swing: ['swung', 'swung'], take: ['took', 'taken'], teach: ['taught', 'taught'], tear: ['tore', 'torn'],
  tell: ['told', 'told'], think: ['thought', 'thought'], throw: ['threw', 'thrown'], thrust: ['thrust', 'thrust'],
  undergo: ['underwent', 'undergone'], underlie: ['underlay', 'underlain'], understand: ['understood', 'understood'],
  undertake: ['undertook', 'undertaken'], undo: ['undid', 'undone'], upset: ['upset', 'upset'], uphold: ['upheld', 'upheld'],
  wake: ['woke', 'woken'], wear: ['wore', 'worn'], weave: ['wove', 'woven'], weep: ['wept', 'wept'], win: ['won', 'won'],
  wind: ['wound', 'wound'], withdraw: ['withdrew', 'withdrawn'], withhold: ['withheld', 'withheld'],
  withstand: ['withstood', 'withstood'], write: ['wrote', 'written'],
  // 합성 불규칙 동사 (offsetted 같은 오답 보기 방지)
  offset: ['offset', 'offset'], beset: ['beset', 'beset'], output: ['output', 'output'], undercut: ['undercut', 'undercut'],
  outbid: ['outbid', 'outbid'], sublet: ['sublet', 'sublet'], proofread: ['proofread', 'proofread'], misread: ['misread', 'misread'],
  overspend: ['overspent', 'overspent'], outgrow: ['outgrew', 'outgrown'], outsell: ['outsold', 'outsold'], outrun: ['outran', 'outrun'],
  undersell: ['undersold', 'undersold'], underpay: ['underpaid', 'underpaid'], overpay: ['overpaid', 'overpaid'], mislay: ['mislaid', 'mislaid'],
  foretell: ['foretold', 'foretold'], forgo: ['forwent', 'forgone'], forego: ['forewent', 'foregone'], rewind: ['rewound', 'rewound'],
  retake: ['retook', 'retaken'], unwind: ['unwound', 'unwound'],
  telecast: ['telecast', 'telecast'], recast: ['recast', 'recast'], typecast: ['typecast', 'typecast'],
  partake: ['partook', 'partaken'], befall: ['befell', 'befallen'], behold: ['beheld', 'beheld'], outshine: ['outshone', 'outshone'],
  slay: ['slew', 'slain'], sow: ['sowed', 'sown'], swell: ['swelled', 'swollen'], tread: ['trod', 'trodden'], wring: ['wrung', 'wrung']
};
const VB_IRREGULAR_3SG = { be: 'is', have: 'has', do: 'does', go: 'goes' };

// 불규칙 복수형: 단수 → 복수
export const VB_IRREGULAR_PLURALS = {
  analysis: 'analyses', axis: 'axes', basis: 'bases', crisis: 'crises', diagnosis: 'diagnoses', emphasis: 'emphases',
  hypothesis: 'hypotheses', parenthesis: 'parentheses', synopsis: 'synopses', thesis: 'theses', criterion: 'criteria',
  phenomenon: 'phenomena', medium: 'media', datum: 'data', curriculum: 'curricula', memorandum: 'memoranda',
  stimulus: 'stimuli', nucleus: 'nuclei', radius: 'radii', fungus: 'fungi', alumnus: 'alumni', syllabus: 'syllabi',
  appendix: 'appendices', index: 'indices', child: 'children', man: 'men', woman: 'women', person: 'people',
  foot: 'feet', tooth: 'teeth', mouse: 'mice', goose: 'geese', knife: 'knives', life: 'lives', wife: 'wives',
  half: 'halves', shelf: 'shelves', leaf: 'leaves', thief: 'thieves', wolf: 'wolves', self: 'selves', loaf: 'loaves',
  calf: 'calves', potato: 'potatoes', tomato: 'tomatoes', hero: 'heroes', echo: 'echoes', veto: 'vetoes',
  species: 'species', series: 'series', means: 'means', aircraft: 'aircraft', sheep: 'sheep', fish: 'fish',
  deer: 'deer', offspring: 'offspring', headquarters: 'headquarters', salesperson: 'salespeople',
  spokesperson: 'spokespeople', chairperson: 'chairpersons', businessman: 'businessmen', businesswoman: 'businesswomen'
};

// 복수형으로 쓰지 않는 명사 (오답 보기를 복수형으로 만들 때 제외)
export const VB_UNCOUNTABLE = new Set([
  'information', 'equipment', 'furniture', 'luggage', 'baggage', 'advice', 'research', 'feedback', 'knowledge',
  'staff', 'personnel', 'merchandise', 'machinery', 'access', 'evidence', 'news', 'software', 'hardware', 'traffic',
  'weather', 'money', 'cash', 'clothing', 'stationery', 'scenery', 'homework', 'housework', 'transportation',
  'accommodation', 'employment', 'unemployment', 'management', 'insurance', 'legislation', 'expertise', 'progress',
  'patience', 'confidence', 'assistance', 'compliance', 'attendance', 'maintenance', 'storage', 'mail', 'postage',
  'packaging', 'seating', 'parking', 'catering', 'funding', 'pricing', 'marketing', 'advertising', 'banking',
  'shopping', 'training', 'recruitment', 'productivity', 'efficiency', 'safety', 'security', 'health', 'wealth',
  'welfare', 'pollution', 'electricity', 'fuel', 'water', 'air', 'rice', 'bread', 'coffee', 'tea', 'milk',
  'sugar', 'paper', 'wood', 'steel', 'glass', 'plastic', 'cotton', 'leather', 'livestock', 'cattle', 'police',
  'poultry', 'garbage', 'trash', 'rubbish', 'litter', 'waste', 'heat', 'energy', 'music', 'art', 'fun', 'leisure',
  'hospitality', 'logistics', 'economics', 'statistics', 'physics', 'politics', 'ethics', 'athletics', 'mathematics',
  'gratitude', 'enthusiasm', 'anger', 'happiness', 'satisfaction', 'dissatisfaction', 'consent', 'approval'
]);

const VB_VOWEL_RE = /[aeiouæɑɒɔəɛɜɪʊʌɚɝ]+/g;

function vbRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// 품사 문자열 → 'v' | 'n' | 'adj' | 'adv' | 'other' | '' (모름)
export function vbPosKind(pos) {
  const p = String(pos || '').toLowerCase();
  if (!p) return '';
  if (p.includes('형용사') || /\badj\b/.test(p)) return 'adj';
  if (p.includes('부사') || /\badv\b/.test(p)) return 'adv';
  if (p.includes('동사') || /\bv\./.test(p) || /\bverb\b/.test(p)) return 'v';
  if (p.includes('명사') || /\bn\./.test(p) || /\bnoun\b/.test(p)) return 'n';
  return 'other';
}

// 마지막 음절에 1강세가 있는지 (IPA 기준). 모르면 null.
export function vbFinalStress(ipa) {
  const s = String(ipa || '').replace(/[/[\]]/g, '');
  if (!s.includes('ˈ')) return null;
  // 이중모음 뒤 약모음(ˈloʊər, ˈpaʊər)은 따로 센다.
  const after = s.split('ˈ').pop().replace(/([ɪʊ])(?=ə)/g, '$1.');
  const n = (after.match(VB_VOWEL_RE) || []).length;
  return n <= 1;
}

function vbSyllableCount(word) {
  const m = String(word).toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g);
  return m ? m.length : 1;
}

// 끝 자음을 겹쳐 쓰는지 (plan→planned, commit→committed, visit→visited, travel→traveled)
export function vbDoublesFinal(word, ipa) {
  const w = String(word).toLowerCase();
  const cvc = /(?:^|[^aeiou])[aeiou][bcdfgklmnprstvz]$/.test(w) || /qu[aeiou][bcdfgklmnprstvz]$/.test(w); // quit, equip
  if (!cvc) return false;
  if (vbSyllableCount(w) <= 1) return true;
  return vbFinalStress(ipa) === true;
}

function vbInflectToken(w, type, ipa) {
  if (type === 'base') return w;
  const irr = VB_IRREGULAR_VERBS[w];
  const dbl = vbDoublesFinal(w, ipa);
  const stem = dbl ? w + w.slice(-1) : w;
  if (type === 'past' || type === 'pp' || type === 'ed') {
    if (irr) return type === 'pp' ? irr[1] : irr[0];
    if (/e$/.test(w)) return w + 'd';
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ied';
    if (/ic$/.test(w)) return w + 'ked'; // panic → panicked
    return stem + 'ed';
  }
  if (type === 'ing') {
    if (w === 'be') return 'being';
    if (/ie$/.test(w)) return w.slice(0, -2) + 'ying';
    if (/(?:ee|oe|ye)$/.test(w)) return w + 'ing';
    if (/[^aeiou]e$/.test(w) || /[aiu]e$/.test(w)) return w.slice(0, -1) + 'ing';
    if (/ic$/.test(w)) return w + 'king';
    return stem + 'ing';
  }
  if (type === 's' || type === 'plural') {
    if (type === 's' && VB_IRREGULAR_3SG[w]) return VB_IRREGULAR_3SG[w];
    if (type === 'plural' && VB_IRREGULAR_PLURALS[w]) return VB_IRREGULAR_PLURALS[w];
    if (/(?:s|x|z|ch|sh)$/.test(w)) return w + 'es';
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
    if (type === 's' && /[^aeiou]o$/.test(w)) return w + 'es';
    return w + 's';
  }
  if (type === 'er' || type === 'est') {
    const suf = type;
    if (/e$/.test(w)) return w + suf.slice(1);
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'i' + suf;
    return stem + suf;
  }
  return w;
}

// 표제어를 주어진 형태로 바꾼다. 여러 단어 표현은 첫 단어만 바꾼다. (result in → resulted in)
export function vbInflect(word, type, ipa = '') {
  const toks = String(word || '').trim().toLowerCase().split(/\s+/);
  if (!toks[0]) return '';
  toks[0] = vbInflectToken(toks[0], type, toks.length > 1 ? '' : ipa);
  return toks.join(' ');
}

// 한 단어의 가능한 형태들 → Map(form → type). 찾기용이라 겹자음/비겹자음 둘 다 넣는다.
function vbTokenForms(w, kind, ipa) {
  const out = new Map([[w, 'base']]);
  const add = (f, t) => { if (f && !out.has(f)) out.set(f, t); };
  const verbish = kind === 'v' || kind === '';
  const nounish = kind === 'n' || kind === '';
  const adjish = kind === 'adj' || kind === '';
  if (verbish) {
    const irr = VB_IRREGULAR_VERBS[w];
    if (irr) {
      if (irr[0] === irr[1]) add(irr[0], 'ed');
      else { add(irr[0], 'past'); add(irr[1], 'pp'); }
      if (w === 'be') { ['is', 'am', 'are'].forEach((f) => add(f, 's')); add('were', 'past'); }
    } else {
      add(vbInflectToken(w, 'ed', ipa), 'ed');
      if (/(?:^|[^aeiou])[aeiou][bdgklmnprtz]$/.test(w)) { add(w + w.slice(-1) + 'ed', 'ed'); add(w + 'ed', 'ed'); }
      if (/[^aeiou]y$/.test(w)) add(w + 'ed', 'ed');
    }
    add(vbInflectToken(w, 's', ipa), 's');
    add(vbInflectToken(w, 'ing', ipa), 'ing');
    if (/(?:^|[^aeiou])[aeiou][bdgklmnprtz]$/.test(w)) { add(w + w.slice(-1) + 'ing', 'ing'); add(w + 'ing', 'ing'); }
  }
  if (nounish) {
    add(vbInflectToken(w, 'plural', ipa), 'plural');
    if (/[^aeiou]o$/.test(w)) { add(w + 's', 'plural'); add(w + 'es', 'plural'); }
    if (/[^f]f$/.test(w)) add(w.slice(0, -1) + 'ves', 'plural');
    if (/fe$/.test(w)) add(w.slice(0, -2) + 'ves', 'plural');
  }
  if (adjish && kind === 'adj') {
    add(vbInflectToken(w, 'er', ipa), 'er');
    add(vbInflectToken(w, 'est', ipa), 'est');
  }
  return out;
}

// 단어(또는 표현)의 형태 목록. [{ form, type }] 긴 것부터.
export function vbFormsOf(word, pos = '', ipa = '') {
  const toks = String(word || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  const kind = vbPosKind(pos);
  const head = vbTokenForms(toks[0], kind, toks.length > 1 ? '' : ipa);
  const rest = toks.slice(1).join(' ');
  const list = [...head.entries()].map(([f, t]) => ({ form: rest ? `${f} ${rest}` : f, type: t }));
  if (toks.length > 1 && kind === 'n') {
    // 복합 명사는 끝 단어가 복수형이 된다 (amusement parks)
    const last = toks[toks.length - 1];
    const pl = vbInflectToken(last, 'plural', '');
    const form = [...toks.slice(0, -1), pl].join(' ');
    if (pl !== last && !list.some((x) => x.form === form)) list.push({ form, type: 'plural' });
  }
  return list.sort((a, b) => b.form.length - a.form.length);
}

function vbFormRegex(word, pos, ipa) {
  const forms = vbFormsOf(word, pos, ipa);
  if (!forms.length) return null;
  const alt = forms.map(({ form }) => form.split(' ').map(vbRe).join('\\s+')).join('|');
  // 하이픈 복합어 일부(follow-up의 follow, well-being의 being)는 빈칸으로 만들지 않는다.
  return { re: new RegExp(`(?<![A-Za-z'’-])(${alt})(?![A-Za-z-])`, 'gi'), forms };
}

// 예문에서 표제어의 형태를 찾는다. → { surface, type, index } | null
export function vbFindForm(sentence, word, pos = '', ipa = '') {
  const s = String(sentence || '');
  const rx = vbFormRegex(word, pos, ipa);
  if (!s || !rx) return null;
  rx.re.lastIndex = 0;
  const m = rx.re.exec(s);
  if (!m) return null;
  const key = m[1].toLowerCase().replace(/\s+/g, ' ');
  const hit = rx.forms.find((f) => f.form === key);
  return { surface: m[1], type: hit ? hit.type : 'base', index: m.index };
}

// 예문을 표제어 형태 기준으로 조각낸다. → [{ text, hit }] | null (표제어 형태가 없으면 null)
// 하이라이트(hit → <mark>)와 빈칸(hit → ____) 모두 이 결과로 그린다.
export function vbSegments(sentence, word, pos = '', ipa = '') {
  const s = String(sentence || '');
  const rx = vbFormRegex(word, pos, ipa);
  if (!s || !rx) return null;
  const out = [];
  let last = 0;
  let m;
  rx.re.lastIndex = 0;
  while ((m = rx.re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), hit: false });
    out.push({ text: m[0], hit: true });
    last = m.index + m[0].length;
  }
  if (!out.length) return null;
  if (last < s.length) out.push({ text: s.slice(last), hit: false });
  return out;
}

// ---- 뜻·동의어 겹침 (정답이 둘이 되는 보기 막기) ---------------------------
export function vbMeaningTokens(meaning) {
  return String(meaning || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .split(/[,;/·]|\s또는\s/)
    .map((t) => t.replace(/^[~\s]+|[\s.]+$/g, '').replace(/\s+/g, ' ').replace(/^(?:~(?:을|를|에|에게|의|와|과|로|으로)\s*)/, ''))
    .filter((t) => t.length >= 2);
}

export function vbMeaningsOverlap(a, b) {
  const ta = vbMeaningTokens(a);
  const tb = vbMeaningTokens(b);
  for (const x of ta) {
    for (const y of tb) {
      if (x === y) return true;
      const [s, l] = x.length <= y.length ? [x, y] : [y, x];
      if (s.length >= 2 && l.startsWith(s) && l.length - s.length <= 2) return true;
    }
  }
  return false;
}

export function vbSynonymHeads(list) {
  const out = new Set();
  (Array.isArray(list) ? list : []).forEach((x) => {
    const t = String(x || '').replace(/\([^)]*\)/g, ' ').trim().toLowerCase();
    if (!t || /반의어|antonym/.test(String(x))) return;
    out.add(t.replace(/\s+/g, ' '));
    out.add(t.split(/\s+/)[0]);
  });
  return out;
}

// 두 단어가 같은 빈칸에 둘 다 맞을 수 있는지 (동의어 · 뜻 겹침)
/**
 * 스펠링 문제로 낼 수 있는 표제어인지. '+ 사람', 'A : B' 같은 표기나 두 표현이 한 칸에 붙은 항목
 * (retain customers retain information)은 학생이 그대로 입력할 수 없으므로 뜻 고르기로 바꿔 낸다.
 */
export function vbIsSpellable(word) {
  const w = String(word || '').trim();
  if (!/^[A-Za-z][A-Za-z'’.\- ]*$/.test(w)) return false;
  const tokens = w.split(/\s+/);
  if (tokens.length > 5 || tokens.some((t) => t === 'A' || t === 'B')) return false; // provide A with B
  const first = tokens[0].toLowerCase();
  // as soon as possible 처럼 짧은 기능어가 반복되는 정상 표현은 남기고, 내용어가 반복되면 붙은 항목으로 본다.
  return !(tokens.length >= 4 && first.length >= 4 && tokens.some((t, i) => i > 0 && t.toLowerCase() === first));
}

export function vbInterchangeable(a, b) {
  if (!a || !b) return false;
  const aw = String(a.word || '').toLowerCase();
  const bw = String(b.word || '').toLowerCase();
  if (aw === bw) return true;
  if (vbSynonymHeads(a.synonyms).has(bw) || vbSynonymHeads(b.synonyms).has(aw)) return true;
  return vbMeaningsOverlap(a.meaning, b.meaning);
}

// 단어 객체의 예문 속 형태 (객체별 캐시)
const VB_OWN_FORM = new WeakMap();
function vbOwnForm(c) {
  if (!c || typeof c !== 'object') return null;
  const key = `${c.word}|${c.pos}|${c.exampleEn}`;
  const hit = VB_OWN_FORM.get(c);
  if (hit && hit.key === key) return hit.val;
  const val = c.exampleEn ? vbFindForm(c.exampleEn, c.word, c.pos, c.ipa) : null;
  VB_OWN_FORM.set(c, { key, val });
  return val;
}

// ---- 토익 Part 5식 어휘 빈칸 문항 ---------------------------------------------
// target: 단어 객체, pool: 단어 객체 배열, confusables: 형태가 비슷한 함정 단어(우선 사용)
// → { answer, options, type } | null (예문에 표제어가 없거나 보기를 3개 못 만들면 null → 뜻 고르기로 대체)
export function vbBuildClozeItem(target, pool, opts = {}) {
  const rand = typeof opts.random === 'function' ? opts.random : Math.random;
  const count = opts.count || 3;
  if (!target || !target.exampleEn) return null;
  const kind = vbPosKind(target.pos);
  const hit = vbOwnForm(target);
  if (!hit) return null;
  const type = hit.type;
  const answer = hit.surface.toLowerCase().replace(/\s+/g, ' ');
  const isPhrase = /\s/.test(String(target.word).trim());
  const formOf = (c) => {
    const w = String(c.word || '').trim().toLowerCase();
    if (!w || /[^a-z\s'-]/.test(w)) return null;
    if (/\s/.test(w) !== isPhrase) return null;
    if (type === 'base') return w;
    // 그 단어 예문에 같은 형태가 실제로 쓰였으면 그 형태를 그대로 쓴다.
    const own = vbOwnForm(c);
    if (own && own.type === type) return own.surface.toLowerCase().replace(/\s+/g, ' ');
    // 복수형 · 비교급 · 여러 단어 표현은 실제 예문 근거가 있을 때만 (informations, importanter 같은 오답 방지)
    if (isPhrase || type === 'plural' || type === 'er' || type === 'est') return null;
    if (type === 'ed') {
      const irr = VB_IRREGULAR_VERBS[w];
      if (irr && irr[0] !== irr[1]) return null; // 과거/과거분사 구분이 필요한 동사는 피한다
      return vbInflect(w, 'ed', c.ipa);
    }
    return vbInflect(w, type, c.ipa);
  };
  const okCand = (c) => c && c.id !== target.id && c.word && c.meaning && vbPosKind(c.pos) === kind && !vbInterchangeable(target, c);
  const confs = (opts.confusables || []).filter(okCand);
  const sameCat = pool.filter((c) => okCand(c) && c.category === target.category);
  const samePos = pool.filter(okCand);
  const used = new Set([answer]);
  const picked = [];
  const pickedWords = [];
  // v11.5: 무작위로 아무 단어나 뽑으면 'revenue - venue'처럼 동떨어진 보기가 나온다.
  //   같은 파트 안에서 첫 글자·어미·길이가 비슷한 단어를 우선해 실제 Part 5 오답처럼 만든다.
  const tw = String(target.word || '').toLowerCase();
  const simScore = (c) => {
    const cw = String(c.word || '').toLowerCase();
    let sc = 0;
    if (cw.slice(0, 2) === tw.slice(0, 2)) sc += 2;
    else if (cw[0] === tw[0]) sc += 1;
    if (cw.slice(-3) === tw.slice(-3)) sc += 2;
    else if (cw.slice(-2) === tw.slice(-2)) sc += 1;
    const d = Math.abs(cw.length - tw.length);
    if (d <= 2) sc += 2;
    else if (d <= 4) sc += 1;
    return sc;
  };
  for (const src of [confs, sameCat, samePos]) {
    let tries = 0;
    while (picked.length < count && tries < 120 && src.length > 0) {
      tries += 1;
      let c = null;
      if (src === confs) {
        c = src[Math.floor(rand() * src.length)];
      } else {
        let best = -1;
        for (let k = 0; k < 20; k += 1) {
          const cand = src[Math.floor(rand() * src.length)];
          if (!cand) continue;
          if (pickedWords.some((p) => vbInterchangeable(p, cand))) continue;
          const f0 = formOf(cand);
          if (!f0 || used.has(f0)) continue;
          const sc = simScore(cand) + rand() * 0.9;
          if (sc > best) { best = sc; c = cand; }
        }
      }
      if (!c) continue;
      if (pickedWords.some((p) => vbInterchangeable(p, c))) continue;
      const f = formOf(c);
      if (!f || used.has(f)) continue;
      used.add(f);
      picked.push(f);
      pickedWords.push(c);
    }
  }
  if (picked.length < count) return null;
  const options = [answer, ...picked];
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { answer, options, type };
}

// =========================================================================
// v10.6 · 객관식 5번째 선지 '모름' (오답 처리)
//  - 4지선다 뒤에 항상 '모름'을 붙인다. 고르면 응답한 것으로 치되 오답으로 채점·기록한다.
//  - 값은 문자열 '모름' 그대로 저장한다 → 기존 채점(정답 문자열 비교)·서버 채점에서 자동으로 오답.
// =========================================================================
export const VB_DONT_KNOW = '모름';

export function vbIsDontKnow(v) {
  return v === VB_DONT_KNOW;
}

// 시험 화면(Tailwind) 용 '모름' 버튼. n = 표시 번호(보통 5)
export function vbExamDontKnowBtn(currentAns, n = 5) {
  const on = currentAns === VB_DONT_KNOW;
  return `<button type="button" data-exam-choice="${VB_DONT_KNOW}" class="u-opt dk${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${n}번 모름 (오답 · 복습 등록)"><i>${n}</i><span>모름</span></button>`;
}

// =========================================================================
// v11.2 · 단어 학습창 학습효과 강화 (오픈소스 Porter2 파생 어간 매칭 · 어원 · 토익 Part 5 품사 코칭 · 능동 인출)
//  - 참고 오픈소스: words/stemmer (MIT, Martin Porter / Titus Wormer Porter2 접미사 정규화 원리),
//    open-spaced-repetition/ts-fsrs (MIT, 기억 유지율·망각 횟수 기반 복습 코칭)
// =========================================================================

const VB_LATIN_PREFIXES = [
  ['counter', '반대·대응'], ['inter', '사이·상호'], ['trans', '건너·변화'], ['super', '위·초과'],
  ['under', '아래·부족'], ['over', '넘어·과도'], ['out', '밖·능가'], ['fore', '미리·앞'],
  ['anti', '반대'], ['mis', '잘못'], ['non', '아님'], ['pre', '미리·앞'], ['pro', '앞으로·찬성'],
  ['sub', '아래·하위'], ['dis', '분리·부정'], ['con', '함께·강조'], ['com', '함께·강조'], ['col', '함께'],
  ['cor', '함께'], ['co', '함께·공동'], ['per', '통해·완전히'], ['ex', '밖으로'], ['re', '다시·뒤로'],
  ['de', '아래로·제거'], ['in', '안으로·부정'], ['im', '안으로·부정'], ['il', '부정'], ['ir', '부정'],
  ['un', '부정·반대'], ['en', '~하게 만들다'], ['em', '~하게 만들다'], ['ad', '~쪽으로'], ['ac', '~쪽으로'],
  ['ap', '~쪽으로'], ['as', '~쪽으로'], ['at', '~쪽으로'], ['ab', '떨어져']
];

const VB_DERIV_SUFFIXES = [
  ['ification', '명사 (~화·만듦)'], ['ization', '명사 (~화·과정)'], ['isation', '명사 (~화·과정)'],
  ['ability', '명사 (~할 수 있음)'], ['ibility', '명사 (~할 수 있음)'], ['atively', '부사 (~적으로)'],
  ['iously', '부사 (~하게)'], ['ously', '부사 (~하게)'], ['ively', '부사 (~적으로)'], ['fully', '부사 (~하게)'],
  ['ation', '명사 (행위·상태)'], ['ition', '명사 (행위·상태)'], ['sion', '명사 (행위·결과)'],
  ['tion', '명사 (행위·결과)'], ['ment', '명사 (결과·수단)'], ['ance', '명사 (상태·성질)'],
  ['ence', '명사 (상태·성질)'], ['ancy', '명사 (상태·성향)'], ['ency', '명사 (상태·성향)'],
  ['ship', '명사 (자격·관계)'], ['ness', '명사 (성질·상태)'], ['ture', '명사 (결과·행위)'],
  ['able', '형용사 (~할 수 있는)'], ['ible', '형용사 (~할 수 있는)'], ['tive', '형용사 (~하는 성질)'],
  ['sive', '형용사 (~하는 성질)'], ['ive', '형용사 (~의 성향)'], ['ous', '형용사 (~이 많은)'],
  ['ious', '형용사 (~이 많은)'], ['ful', '형용사 (~이 가득한)'], ['less', '형용사 (~이 없는)'],
  ['ical', '형용사 (~적인)'], ['ial', '형용사 (~의)'], ['ual', '형용사 (~의)'], ['ary', '형용사·명사 (~에 관한)'],
  ['ory', '형용사·명사 (~하는)'], ['ant', '형용사·사람 (~하는)'], ['ent', '형용사·사람 (~하는)'],
  ['ate', '동사·형용사 (~하게 하다)'], ['ize', '동사 (~화하다)'], ['ise', '동사 (~화하다)'],
  ['ify', '동사 (~하게 만들다)'], ['ity', '명사 (성질·상태)'], ['ist', '명사 (전문가·사람)'],
  ['or', '명사 (~하는 사람·장치)'], ['er', '명사 (~하는 사람)'], ['ee', '명사 (~받는 사람)'],
  ['al', '형용사·명사 (~의·행위)'], ['ic', '형용사 (~적인)'], ['ly', '부사 (~하게)']
];

const VB_TOEIC_ROOTS = [
  ['spect', '보다·살피다'], ['spic', '보다'], ['scrib', '쓰다·기록하다'], ['script', '쓰다·기록'],
  ['port', '운반하다·옮기다'], ['duc', '이끌다'], ['duct', '이끌다'], ['mit', '보내다'], ['miss', '보내다'],
  ['fer', '나르다·옮기다'], ['pos', '놓다·두다'], ['pon', '놓다·두다'], ['tract', '끌다·당기다'],
  ['press', '누르다'], ['serv', '지키다·보존하다'], ['struct', '쌓다·세우다'], ['form', '형태를 만들다'],
  ['vis', '보다'], ['vid', '보다'], ['ven', '오다'], ['vent', '오다'], ['clud', '닫다'], ['clus', '닫다'],
  ['pend', '매달다·지불하다'], ['pens', '매달다·지불하다'], ['plic', '접다·맞추다'], ['ply', '채우다·맞추다'],
  ['pli', '맞추다·적용하다'], ['sist', '서다·유지하다'], ['stat', '서다·상태'], ['stin', '서다·정하다'],
  ['sign', '표시하다·서명하다'], ['tain', '잡다·유지하다'], ['ten', '잡다·유지하다'], ['tin', '유지하다'],
  ['quir', '구하다·묻다'], ['quis', '구하다·얻다'], ['quest', '구하다·찾다'], ['ced', '가다·양보하다'],
  ['cess', '가다·진행'], ['ceed', '나아가다'], ['ject', '던지다'], ['cur', '흐르다·달리다'],
  ['cred', '믿다·신뢰'], ['grad', '걸어가다·단계'], ['gress', '나아가다'], ['valu', '가치'], ['val', '가치·힘'],
  ['fin', '끝·경계'], ['part', '나누다·부분'], ['mand', '맡기다·지시하다'], ['mend', '고치다·권하다'],
  ['nov', '새로운'], ['rupt', '깨뜨리다'], ['pel', '밀다·몰아내다'], ['puls', '밀다'],
  ['tribut', '나누어 주다'], ['reg', '다스리다·규칙'], ['rect', '바로잡다'], ['oper', '일하다·작동'],
  ['labor', '일하다'], ['loc', '장소·배치하다'], ['log', '말·기록'], ['lect', '고르다·읽다'],
  ['leg', '법·고르다'], ['cap', '잡다·머리'], ['cept', '잡다·받다'], ['cip', '받다'], ['ceiv', '받다'],
  ['fac', '만들다·하다'], ['fect', '만들다·행하다'], ['fic', '만들다'], ['act', '행동하다·움직이다'],
  ['ag', '움직이다·행하다'], ['mob', '움직이다'], ['mot', '움직이다'], ['mov', '움직이다'],
  ['tend', '뻗다·향하다'], ['tens', '뻗다·긴장'], ['tent', '잡다·향하다'], ['vert', '돌리다'], ['vers', '돌리다'],
  ['solv', '풀다·해결하다'], ['solut', '풀다·해결'], ['bind', '묶다'], ['strict', '조이다·엄격한'],
  ['strain', '조이다'], ['estim', '평가하다'], ['preci', '값·가치'], ['count', '세다·계산'],
  ['clud', '닫다'], ['ordin', '순서·정리'], ['organ', '조직·도구'], ['auct', '늘리다'], ['auth', '만들다·권한']
];

// 불규칙 파생 어간 매핑 (철자 변형 때문에 단순 접미사 제거로 안 묶이는 토익 핵심 파생어군)
const VB_STEM_ALLOMORPHS = [
  [/^(.*?)plications?$/, '$1plic'], [/^(.*?)plicable$/, '$1plic'], [/^(.*?)pliances?$/, '$1plic'], [/^(.*?)pliant$/, '$1plic'], [/^(.*?)ply$/, '$1plic'], [/^(.*?)plied$/, '$1plic'],
  [/^(.*?)decisions?$/, '$1decid'], [/^(.*?)decisive(?:ly)?$/, '$1decid'],
  [/^(.*?)ceptions?$/, '$1ceiv'], [/^(.*?)ceptive(?:ly)?$/, '$1ceiv'], [/^(.*?)ceivable$/, '$1ceiv'], [/^(.*?)ceive[ds]?$/, '$1ceiv'],
  [/^(.*?)scriptions?$/, '$1scrib'], [/^(.*?)scriptive(?:ly)?$/, '$1scrib'], [/^(.*?)scribe[ds]?$/, '$1scrib'],
  [/^(.*?)sumptions?$/, '$1sum'], [/^(.*?)sumptive$/, '$1sum'], [/^(.*?)sume[ds]?$/, '$1sum'],
  [/^(.*?)tensions?$/, '$1tend'], [/^(.*?)tensive(?:ly)?$/, '$1tend'], [/^(.*?)tentions?$/, '$1tend'], [/^(.*?)tentive(?:ly)?$/, '$1tend'],
  [/^(.*?)pansions?$/, '$1pand'], [/^(.*?)pansive(?:ly)?$/, '$1pand'],
  [/^(.*?)clusions?$/, '$1clud'], [/^(.*?)clusive(?:ly)?$/, '$1clud'], [/^(.*?)clude[ds]?$/, '$1clud'],
  [/^(.*?)missions?$/, '$1mit'], [/^(.*?)missive$/, '$1mit'], [/^(.*?)missible$/, '$1mit'], [/^(.*?)mit(?:ted|ting|s)?$/, '$1mit'],
  [/^(.*?)cessive(?:ly)?$/, '$1ceed'], [/^(.*?)cessions?$/, '$1ceed'], [/^(.*?)ceed(?:ed|ing|s)?$/, '$1ceed'],
  [/^(.*?)ductions?$/, '$1duc'], [/^(.*?)ductive(?:ly)?$/, '$1duc'], [/^(.*?)ductory$/, '$1duc'], [/^(.*?)duce[ds]?$/, '$1duc'],
  [/^(.*?)factions?$/, '$1fac'], [/^(.*?)factory$/, '$1fac'], [/^(.*?)fications?$/, '$1fic'], [/^(.*?)ficate[ds]?$/, '$1fic'], [/^(.*?)fy$/, '$1fic'],
  [/^(.*?)quisitions?$/, '$1quir'], [/^(.*?)quisitive$/, '$1quir'], [/^(.*?)quire[ds]?$/, '$1quir'], [/^(.*?)quiry$/, '$1quir'],
  [/^(.*?)maintenance$/, '$1maintain'], [/^(.*?)sustenance$/, '$1sustain'], [/^(.*?)retention$/, '$1retain'], [/^(.*?)abstention$/, '$1abstain'],
  [/^(.*?)explanatory$/, '$1explain'], [/^(.*?)explanations?$/, '$1explain'],
  [/^(.*?)comparisons?$/, '$1compar'], [/^(.*?)comparative(?:ly)?$/, '$1compar'], [/^(.*?)comparable$/, '$1compar'],
  [/^(.*?)competitions?$/, '$1compet'], [/^(.*?)competitive(?:ly)?$/, '$1compet'], [/^(.*?)competitors?$/, '$1compet'],
  [/^(.*?)repetitions?$/, '$1repeat'], [/^(.*?)repetitive(?:ly)?$/, '$1repeat'],
  [/^(.*?)recognitions?$/, '$1recogn'], [/^(.*?)recognizable$/, '$1recogn'], [/^(.*?)recognize[ds]?$/, '$1recogn'],
  [/^(.*?)persuasion$/, '$1persuad'], [/^(.*?)persuasive(?:ly)?$/, '$1persuad'],
  [/^(.*?)division$/, '$1divid'], [/^(.*?)divisive$/, '$1divid'], [/^(.*?)provision$/, '$1provid'],
  [/^(.*?)response$/, '$1respond'], [/^(.*?)responsive(?:ly)?$/, '$1respond'], [/^(.*?)responsibility$/, '$1respond'], [/^(.*?)responsible$/, '$1respond'], [/^(.*?)responsibly$/, '$1respond'],
  [/^(.*?)analysis$/, '$1analys'], [/^(.*?)analyses$/, '$1analys'], [/^(.*?)analytic(?:al|ally)?$/, '$1analys'], [/^(.*?)analyze[ds]?$/, '$1analys'], [/^(.*?)analysts?$/, '$1analys'],
  [/^(.*?)emphasis$/, '$1emphas'], [/^(.*?)emphatic(?:ally)?$/, '$1emphas'], [/^(.*?)emphasize[ds]?$/, '$1emphas'],
  [/^(.*?)econom(?:y|ics|ical|ically|ic|ists?)$/, '$1econom'],
  [/^(.*?)strateg(?:y|ies|ic|ically|ists?)$/, '$1strateg'],
  [/^(.*?)benefi(?:t|ts|cial|cially|ciary|ciaries)$/, '$1benefi'],
  [/^(.*?)reliab(?:le|ly|ility)$/, '$1reli'], [/^(.*?)rely$/, '$1reli'],
  [/^(.*?)variab(?:le|ly|ility)$/, '$1vari'], [/^(.*?)vari(?:ous|ously|ety|ation|ations|ed)$/, '$1vari'], [/^(.*?)vary$/, '$1vari']
];

/**
 * Porter Stemmer (MIT License — Copyright (c) 2014 Titus Wormer, https://github.com/words/stemmer)
 * 영어 파생 접미사를 표준 어간으로 환원한다.
 */
const VB_PORTER_STEP2 = {
  ational: 'ate', tional: 'tion', enci: 'ence', anci: 'ance', izer: 'ize', bli: 'ble',
  alli: 'al', entli: 'ent', eli: 'e', ousli: 'ous', ization: 'ize', ation: 'ate',
  ator: 'ate', alism: 'al', iveness: 'ive', fulness: 'ful', ousness: 'ous',
  aliti: 'al', iviti: 'ive', biliti: 'ble', logi: 'log'
};
const VB_PORTER_STEP3 = { icate: 'ic', ative: '', alize: 'al', iciti: 'ic', ical: 'ic', ful: '', ness: '' };
const VB_P_C = '[^aeiou]';
const VB_P_V = '[aeiouy]';
const VB_P_CS = `(${VB_P_C}[^aeiouy]*)`;
const VB_P_VS = `(${VB_P_V}[aeiou]*)`;
const VB_P_GT0 = new RegExp(`^${VB_P_CS}?${VB_P_VS}${VB_P_CS}`);
const VB_P_EQ1 = new RegExp(`^${VB_P_CS}?${VB_P_VS}${VB_P_CS}${VB_P_VS}?$`);
const VB_P_GT1 = new RegExp(`^${VB_P_CS}?(${VB_P_VS}${VB_P_CS}){2,}`);
const VB_P_VIS = new RegExp(`^${VB_P_CS}?${VB_P_V}`);
const VB_P_CLIKE = new RegExp(`^${VB_P_CS}${VB_P_V}[^aeiouwxy]$`);
const VB_P_STEP2_RE = /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/;
const VB_P_STEP3_RE = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/;
const VB_P_STEP4_RE = /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/;

export function vbPorterStem(value) {
  let res = String(value || '').trim().toLowerCase();
  if (res.length < 3 || /[^a-z]/.test(res)) return res;
  const initY = res.charCodeAt(0) === 121;
  if (initY) res = 'Y' + res.slice(1);
  if (/^.+?(ss|i)es$/.test(res)) res = res.slice(0, -2);
  else if (/^.+?[^s]s$/.test(res)) res = res.slice(0, -1);
  let m;
  if ((m = /^(.+?)eed$/.exec(res))) {
    if (VB_P_GT0.test(m[1])) res = res.slice(0, -1);
  } else if ((m = /^(.+?)(ed|ing)$/.exec(res)) && VB_P_VIS.test(m[1])) {
    res = m[1];
    if (/(at|bl|iz)$/.test(res)) res += 'e';
    else if (/([^aeiouylsz])\1$/.test(res)) res = res.slice(0, -1);
    else if (VB_P_CLIKE.test(res)) res += 'e';
  }
  if ((m = /^(.+?)y$/.exec(res)) && VB_P_VIS.test(m[1])) res = m[1] + 'i';
  if ((m = VB_P_STEP2_RE.exec(res)) && VB_P_GT0.test(m[1])) res = m[1] + VB_PORTER_STEP2[m[2]];
  if ((m = VB_P_STEP3_RE.exec(res)) && VB_P_GT0.test(m[1])) res = m[1] + VB_PORTER_STEP3[m[2]];
  if ((m = VB_P_STEP4_RE.exec(res))) {
    if (VB_P_GT1.test(m[1])) res = m[1];
  } else if ((m = /^(.+?(s|t))(ion)$/.exec(res)) && VB_P_GT1.test(m[1])) {
    res = m[1];
  }
  if ((m = /^(.+?)e$/.exec(res)) && (VB_P_GT1.test(m[1]) || (VB_P_EQ1.test(m[1]) && !VB_P_CLIKE.test(m[1])))) res = m[1];
  if (/ll$/.test(res) && VB_P_GT1.test(res)) res = res.slice(0, -1);
  if (initY) res = 'y' + res.slice(1);
  return res;
}

/**
 * Lawrence Philips Metaphone (MIT License — Copyright (c) 2014 Titus Wormer, https://github.com/words/metaphone)
 * 토익 LC/RC 발음 유사 혼동 어휘(accept/except, complement/compliment, eligible/illegible 등)를 탐지한다.
 */
// 단어장 전체를 견줄 때 같은 셈을 되풀이하지 않게 기억해 둔다
const vbMemo = (fn) => { const got = new Map(); return (v) => { if (!got.has(v)) got.set(v, fn(v)); return got.get(v); }; };
const vbStemMemo = vbMemo((w) => vbDerivationalStem(w));
const vbSoundMemo = vbMemo((w) => vbMetaphone(w));

export function vbMetaphone(value) {
  const norm = String(value || '').toUpperCase();
  if (!norm) return '';
  const isAlpha = (ch) => { const c = ch.charCodeAt(0); return c >= 65 && c <= 90; };
  const isVowel = (ch) => ch === 'A' || ch === 'E' || ch === 'I' || ch === 'O' || ch === 'U';
  const isSoft = (ch) => ch === 'E' || ch === 'I' || ch === 'Y';
  let idx = 0;
  const at = (off) => norm.charAt(idx + off);
  while (at(0) && !isAlpha(at(0))) idx++;
  if (!at(0)) return '';
  let out = '';
  const c0 = at(0);
  if (c0 === 'A') { out += at(1) === 'E' ? 'E' : 'A'; idx += at(1) === 'E' ? 2 : 1; }
  else if ((c0 === 'G' || c0 === 'K' || c0 === 'P') && at(1) === 'N') { out += 'N'; idx += 2; }
  else if (c0 === 'W') {
    if (at(1) === 'R') { out += 'R'; idx += 2; }
    else if (at(1) === 'H' || isVowel(at(1))) { out += 'W'; idx += 2; }
  } else if (c0 === 'X') { out += 'S'; idx += 1; }
  else if (isVowel(c0)) { out += c0; idx += 1; }

  while (at(0)) {
    let skip = 1;
    const ch = at(0);
    const prev = at(-1);
    const nxt = at(1);
    if (!isAlpha(ch) || (ch === prev && ch !== 'C')) { idx += skip; continue; }
    switch (ch) {
      case 'B': if (prev !== 'M') out += 'B'; break;
      case 'C':
        if (isSoft(nxt)) { if (nxt === 'I' && at(2) === 'A') out += 'X'; else if (prev !== 'S') out += 'S'; }
        else if (nxt === 'H') { out += 'X'; skip++; }
        else out += 'K';
        break;
      case 'D':
        if (nxt === 'G' && isSoft(at(2))) { out += 'J'; skip++; }
        else out += 'T';
        break;
      case 'G':
        if (nxt === 'H') { if (!(at(-3) === 'B' || at(-3) === 'D' || at(-3) === 'H' || at(-4) === 'H')) { out += 'F'; skip++; } }
        else if (nxt === 'N') { if (!(!isAlpha(at(2)) || (at(2) === 'E' && at(3) === 'D'))) out += 'K'; }
        else if (isSoft(nxt) && prev !== 'G') out += 'J';
        else out += 'K';
        break;
      case 'H': if (isVowel(nxt) && !('CGPST'.includes(prev))) out += 'H'; break;
      case 'K': if (prev !== 'C') out += 'K'; break;
      case 'P': out += nxt === 'H' ? 'F' : 'P'; break;
      case 'Q': out += 'K'; break;
      case 'S':
        if (nxt === 'I' && (at(2) === 'O' || at(2) === 'A')) out += 'X';
        else if (nxt === 'H') { out += 'X'; skip++; }
        else out += 'S';
        break;
      case 'T':
        if (nxt === 'I' && (at(2) === 'O' || at(2) === 'A')) out += 'X';
        else if (nxt === 'H') { out += '0'; skip++; }
        else if (!(nxt === 'C' && at(2) === 'H')) out += 'T';
        break;
      case 'V': out += 'F'; break;
      case 'W': if (isVowel(nxt)) out += 'W'; break;
      case 'X': out += 'KS'; break;
      case 'Y': if (isVowel(nxt)) out += 'Y'; break;
      case 'Z': out += 'S'; break;
      case 'F': case 'J': case 'L': case 'M': case 'N': case 'R': out += ch; break;
    }
    idx += skip;
  }
  return out;
}

/** Damerau-Levenshtein 인접 글자 자리바꿈(form/from, trail/trial 등) 포함 철자 거리 */
export function vbDamerauDistance(a, b) {
  const s = String(a || '').toLowerCase();
  const t = String(b || '').toLowerCase();
  const m = s.length;
  const n = t.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    let rowMin = 99;
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > 2) return 3;
  }
  return dp[m][n];
}

/** Porter2 + 라틴 이형태 정규화 기반 파생어 공통 어간 추출 */
export function vbDerivationalStem(word) {
  const clean = String(word || '').trim().toLowerCase();
  if (!clean || /\s/.test(clean) || clean.length < 4) return clean;
  for (const [rx, rep] of VB_STEM_ALLOMORPHS) {
    if (rx.test(clean)) {
      const out = clean.replace(rx, rep);
      if (out.length >= 3) return out;
    }
  }
  const porter = vbPorterStem(clean);
  if (porter && porter.length >= 4) return porter;
  return clean;
}

/**
 * 파생어(같은 어간)는 제외하고, 발음 유사(Metaphone) 또는 철자 유사(Damerau-Levenshtein <= 2) 함정 어휘를 찾는다.
 * 반환: [{ wordObj, reason: '발음·철자 유사' | '발음 유사' | '철자 유사', score }]
 */
export function vbFindSmartConfusables(target, pool, limit = 4) {
  if (!target || !target.word) return [];
  const tLow = String(target.word).trim().toLowerCase();
  if (tLow.length < 4 || /\s/.test(tLow)) return [];
  const tStem = vbStemMemo(tLow);
  const tMeta = vbSoundMemo(tLow);
  const tConsonantMeta = tMeta.replace(/^[AEIOU]/, '');
  const hits = [];
  const seen = new Set([tLow]);

  for (let i = 0; i < (pool || []).length; i++) {
    const c = pool[i];
    if (!c || !c.word || c.id === target.id) continue;
    const cLow = String(c.word).trim().toLowerCase();
    if (cLow.length < 4 || /\s/.test(cLow) || seen.has(cLow)) continue;
    if (Math.abs(cLow.length - tLow.length) > 2) continue;
    // 같은 파생어군(comply/compliance 등)은 품사 파생어 표에서 다루므로 혼동 어휘에서는 제외
    const cStem = vbStemMemo(cLow);
    if (cStem === tStem || cLow.startsWith(tLow) || tLow.startsWith(cLow)) continue;

    const dist = vbDamerauDistance(tLow, cLow);
    const cMeta = vbSoundMemo(cLow);
    const phoneticSame = tMeta.length >= 3 && (cMeta === tMeta || (tConsonantMeta.length >= 3 && cMeta.replace(/^[AEIOU]/, '') === tConsonantMeta && dist <= 2));
    if (dist > 2 && !phoneticSame) continue;

    seen.add(cLow);
    const reason = (phoneticSame && dist <= 2) ? '발음·철자 유사' : (phoneticSame ? '발음 유사' : '철자 유사');
    const score = (phoneticSame ? 0 : 2) + dist;
    hits.push({ wordObj: c, reason, score });
  }
  hits.sort((a, b) => a.score - b.score || a.wordObj.word.localeCompare(b.wordObj.word));
  return hits.slice(0, limit);
}

/**
 * 어간이 같아도 실제 파생어가 아닌 동형 철자(comply ↔ complication, apply ↔ appliance)를 갈라 놓는 키.
 * vbDerivationalStem 은 '-ply' 계열을 모두 'plic'로 접어서 두 단어를 한 가족으로 묶어 버린다.
 */
// 앞부분만 같고 뿌리나 뜻이 다른 단어. 저마다 따로 한 가족으로 본다 (예: account 와 accountable, status 와 statue)
const VB_OWN_FAMILY = /^(compost|composite|competen|compartment|accountab|subside|reverence|oversee|oversized|overseas|inherent|residue|parade|deduce|console|consulate|illusion|antique|integrity|interval|intens|intently|intermission|liter$|solidarity|terrific|tension|startle|impossib|importan|defy|intimidat|conversation|convers(?=ely$|e$)|conver(?=t|sion)|convenien|convene|format$|invest(?!ig)|facilit(?=y|ies)|committee|commission|communit|exposition|cabin$|census|recepti|accent$|proper(?!t)|insult|disposition|terminal|professor|premises|premier$|attenti|placebo|ratio$|author$|authori|improvis|conducive|candidate|humanis|responsib|respective|surveillance|fabricat|escalator|counter$|county|induct|status$|statue$|stature$|inertia|particle|partition|celebrit|replica|proverb|foundry|alter(?!nat)|generous|generic|general|potential|publication|electric|electron|elect|happenstance|position|habitat|regular|suite$|department|treaty|lightning|informal|polite|battery|repay|virtual|trailer|audition|modern|means$|organism|organic|experiment|designat|quit$|optimis|several|principal|objectiv|quota$|emergenc|consist$)/;

export function vbFamilyKey(word) {
  const w = String(word || '').trim().toLowerCase();
  return vbKinMemo(w);
}

const vbKinMemo = vbMemo((w) => vbFamilyKeyOf(w));

function vbFamilyKeyOf(w) {
  const own = w.match(VB_OWN_FAMILY);
  if (own) return `~${own[1]}`;
  const stem = vbDerivationalStem(w);
  if (stem === 'complic') {
    if (/^compl(y|ies|ied|iance|iant)$/.test(w)) return 'comply';
    if (/^complicat/.test(w)) return 'complicate';
  }
  if (stem === 'applic' && /^applianc/.test(w)) return 'appliance';
  return stem;
}

/** 단어장 풀에서 같은 어간(Word Family)의 파생어를 찾아 품사별로 묶는다 */
export function vbGroupWordFamilyByPos(target, pool, limit = 8) {
  const empty = { n: [], v: [], adj: [], adv: [], other: [], all: [] };
  if (!target || !target.word || /\s/.test(String(target.word).trim())) return empty;
  const tLow = String(target.word).trim().toLowerCase();
  const tStem = vbFamilyKey(tLow);
  if (!tStem || tStem.length < 4) return empty;

  const matches = [];
  const seenWords = new Set([tLow]);
  for (let i = 0; i < (pool || []).length; i++) {
    const c = pool[i];
    if (!c || !c.word || c.id === target.id) continue;
    const cLow = String(c.word).trim().toLowerCase();
    if (/\s/.test(cLow) || seenWords.has(cLow)) continue;
    const cStem = vbFamilyKey(cLow);
    const sameStem = cStem === tStem
      || (tStem[0] !== '~' && cStem[0] !== '~' && tStem.length >= 5 && cStem.length >= 5 && (cStem.startsWith(tStem) || tStem.startsWith(cStem)) && Math.abs(cStem.length - tStem.length) <= 2);
    if (!sameStem) continue;
    seenWords.add(cLow);
    matches.push(c);
    if (matches.length >= limit) break;
  }

  for (const m of matches) {
    const k = vbPosKind(m.pos);
    if (k === 'n') empty.n.push(m);
    else if (k === 'v') empty.v.push(m);
    else if (k === 'adj') empty.adj.push(m);
    else if (k === 'adv') empty.adv.push(m);
    else empty.other.push(m);
    empty.all.push(m);
  }
  return empty;
}

/** 같은 단어인지 가릴 때 쓰는 이름. 대소문자, 띄어쓰기, 따옴표 모양, 끝의 (1) 번호는 보지 않는다. */
export function vbWordKey(text) {
  return String(text || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s*\(\d+\)\s*$/, '').replace(/\s+/g, ' ').trim();
}

/** 표현의 알맹이. be·관사·A/B·괄호 설명·+명사 는 빼고 견준다: 'be eligible for + 명사 (혜택)' = 'eligible for' */
export function vbPhraseCore(text) {
  return vbWordKey(text).replace(/\s+[—–]\s.*$/, '').replace(/\([^)]*\)?|[+＋].*$/g, ' ').replace(/[^a-z' -]/g, ' ')
    .replace(/\b(be|a|an|the|to do|do|something|someone|one's)\b/g, ' ').replace(/(^| )[abn](?= |$)/g, ' ').replace(/\s+/g, ' ').trim();
}

/** 글자가 같은 단어가 여러 단어장에 있어도 하나만 남긴다. skip = 다른 칸에 이미 보인 단어 이름 */
export function vbUniqueWords(list, skip = []) {
  const seen = new Set(skip);
  return (list || []).filter((w) => {
    const k = w && w.word ? vbWordKey(w.word) : '';
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const VB_LINK_SKIP = new Set('about above after again against ahead along among around away back before behind below between both down during each from have having into just less like make made more most much need none only onto other over same some such take than that their them then there they this through time toward under until upon very well what when where which while with within without your'.split(' '));

/**
 * 단어를 눌렀을 때 보여 줄 관련 단어. 자기 자신과 같은 글자의 단어는 한 번도 되풀이하지 않는다.
 * 단어 → 같은 뿌리의 단어, 그다음 그 단어가 들어간 표현. 표현 → 표현을 이루는 단어와 그 뿌리.
 * familyOf(이름) = 손으로 정리한 단어 가족(학생 앱의 word-net). 없으면 뿌리 규칙만 쓴다.
 */
export function vbRelatedWords(target, pool, { limit = 4, familyOf = null, skip = [] } = {}) {
  if (!target || !target.word) return [];
  const key = vbWordKey(target.word);
  const byKey = new Map();
  (pool || []).forEach((w) => {
    if (!w || !w.word) return;
    const k = vbWordKey(w.word);
    if (!byKey.has(k)) byKey.set(k, w);
  });
  const out = [];
  const seen = new Set([key, ...skip.map(vbWordKey)]);
  const cores = new Set([vbPhraseCore(target.word), ...skip.map(vbPhraseCore), ...(target.prepositions || []).map(vbPhraseCore)]);
  const add = (w) => {
    if (!w || out.length >= limit) return;
    const k = vbWordKey(w.word);
    const core = vbPhraseCore(w.word);
    if (seen.has(k) || (k.includes(' ') && (!core || cores.has(core)))) return;
    seen.add(k);
    cores.add(core);
    out.push(w);
  };
  const family = (k, w) => [
    ...((familyOf && familyOf(k)) || []).map((t) => byKey.get(vbWordKey(t))),
    ...vbGroupWordFamilyByPos(w || { id: '', word: k }, pool, limit + 2).all
  ];
  const heads = key.includes(' ') ? [...new Set(key.replace(/\([^)]*\)/g, ' ').match(/[a-z][a-z'-]{3,}/g) || [])].filter((t) => !VB_LINK_SKIP.has(t)) : [key];
  heads.forEach((t) => add(byKey.get(t)));
  heads.forEach((t) => family(t, byKey.get(t)).forEach(add));
  if (out.length < limit && !key.includes(' ')) {
    const mine = new Set([key, ...out.map((w) => vbWordKey(w.word))]);
    const near = [];
    byKey.forEach((w, k) => { if (k.includes(' ') && k.split(/[^a-z'-]+/).some((t) => t.length > 3 && mine.has(t))) near.push(w); });
    near.sort((a, b) => (vbWordKey(b.word).split(' ').includes(key) ? 1 : 0) - (vbWordKey(a.word).split(' ').includes(key) ? 1 : 0) || a.word.length - b.word.length).forEach(add);
  }
  return out;
}

/** 단어에 딸린 표현 칸을 나눈다: 함께 쓰는 표현, '= 다른 말', '셀 수 없는 명사' 같은 쓰임 메모. 같은 표현은 한 번만. */
export function vbSplitUsage(w) {
  const out = { exprs: [], same: [], notes: [] };
  const seen = new Map();
  ((w && w.prepositions) || []).forEach((raw) => {
    const p = String(raw || '').trim();
    if (!p) return;
    if (/^=/.test(p)) { out.same.push(p.replace(/^=\s*/, '')); return; }
    if (/^[가-힣]/.test(p) && !/[a-z]{2}/i.test(p)) { out.notes.push(p); return; }
    const core = vbPhraseCore(p) || vbWordKey(p);
    if (seen.has(core)) {
      const at = seen.get(core);
      if (!/[가-힣]/.test(out.exprs[at]) && /[가-힣]/.test(p)) out.exprs[at] = p;
      return;
    }
    seen.set(core, out.exprs.push(p) - 1);
  });
  return out;
}

/** 접두사 + 핵심 어근(45개 토익 빈출 라틴/그리스 어근) + 접미사 해부 */
export function vbAnalyzeEtymology(word) {
  const clean = String(word || '').trim().toLowerCase();
  if (!clean) return { parts: [], summary: '' };
  if (/\s/.test(clean)) {
    const tokens = clean.split(/\s+/);
    return {
      parts: tokens.map((tk, idx) => ({ role: idx === 0 ? '핵심어' : '결합어', text: tk, mean: idx === 0 ? '중심 동작·개념' : '방향·대상 연결', main: idx === 0 })),
      summary: `${tokens.length}단어가 한 덩어리로 굳어진 토익 빈출 숙어 표현입니다. 단어 하나씩 끊지 말고 통째로 소리 내어 외우세요.`
    };
  }
  let rem = clean;
  let prefix = null;
  let suffix = null;
  for (const [p, mean] of VB_LATIN_PREFIXES) {
    if (rem.startsWith(p) && rem.length - p.length >= 3) {
      prefix = { role: '접두사', text: `${p}-`, mean };
      rem = rem.slice(p.length);
      break;
    }
  }
  const afterPrefix = rem;
  for (const [sf, mean] of VB_DERIV_SUFFIXES) {
    if (rem.endsWith(sf) && rem.length - sf.length >= 3) {
      suffix = { role: '접미사', text: `-${sf}`, mean };
      rem = rem.slice(0, -sf.length);
      break;
    }
  }
  let rootHit = null;
  for (const [rt, mean] of VB_TOEIC_ROOTS) {
    if (rem.includes(rt) || afterPrefix.includes(rt) || (!prefix && clean.includes(rt))) {
      rootHit = { role: '어근', text: rt, mean, main: true };
      break;
    }
  }
  if (!rootHit && rem.length >= 2) {
    rootHit = { role: '어간', text: rem, mean: '중심 의미 뿌리', main: true };
  }
  const parts = [prefix, rootHit, suffix].filter(Boolean);
  const cues = [];
  if (prefix) cues.push(`${prefix.text}(${prefix.mean})`);
  if (rootHit && rootHit.role === '어근') cues.push(`${rootHit.text}(${rootHit.mean})`);
  if (suffix) cues.push(`${suffix.text}(${suffix.mean})`);
  const summary = cues.length >= 2
    ? `${cues.join(' + ')} 구조입니다. 앞부분으로 방향·부정을 잡고 끝 철자(${suffix ? suffix.text : '어미'})로 문장 속 품사 자리를 바로 판별하세요.`
    : (suffix ? `끝부분 ${suffix.text}(${suffix.mean}) 형태만 봐도 토익 Part 5 빈칸의 품사 자리를 3초 안에 좁힐 수 있습니다.` : '접사 변형이 적은 기본형 어휘입니다. 전치사·목적어와 결합하는 앞뒤 덩어리(함께 쓰는 표현)로 기억하세요.');
  return { parts, summary };
}

/** 예문에서 표제어 앞뒤 1~2단어를 묶어 실전 청크(덩어리 표현)로 추출 */
export function vbExtractContextChunk(sentence, word, pos = '', ipa = '') {
  const s = String(sentence || '').trim();
  const hit = vbFindForm(s, word, pos, ipa);
  if (!s || !hit) return '';
  const before = s.slice(0, hit.index).trim().split(/\s+/).filter(Boolean).slice(-2).join(' ');
  const after = s.slice(hit.index + hit.surface.length).replace(/^[.,;:!?)]+/, '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join(' ').replace(/[.,;:!?]+$/, '');
  return [before, hit.surface, after].filter(Boolean).join(' ').trim();
}

/** 능동 인출 모드용: 예문 속 표제어만 빈칸(______)으로 가린다 */
export function vbMaskSentenceCloze(sentence, word, pos = '', ipa = '') {
  const segs = vbSegments(sentence, word, pos, ipa);
  if (!segs) return String(sentence || '');
  return segs.map((sg) => (sg.hit ? '______' : sg.text)).join('');
}

/** 능동 인출 모드용: 뜻→영단어 떠올리기 철자 힌트 (예: c _ _ _ _ y · 6글자) */
export function vbMaskWordHead(word) {
  const clean = String(word || '').trim();
  if (!clean) return '';
  return clean.split(/\s+/).map((tok) => {
    if (tok.length <= 2) return `${tok[0] || ''}${'_'.repeat(Math.max(0, tok.length - 1))}`;
    return `${tok[0]} ${'_ '.repeat(tok.length - 2)}${tok[tok.length - 1]}`;
  }).join('   ');
}

/** 토익 Part 5 품사 자리·함정·기억 상태 맞춤 학습 코칭 생성 */
export function vbBuildToeicStudyNarrative(wordObj, familyGroup = null, fsrsCard = null, nowMs = Date.now()) {
  if (!wordObj) return { posTitle: '', slotTip: '', uncountableTip: '', chunk: '', memoryNote: '', isWeakCard: false };
  const wLow = String(wordObj.word || '').trim().toLowerCase();
  const kind = vbPosKind(wordObj.pos);
  const preps = Array.isArray(wordObj.prepositions) ? wordObj.prepositions.filter(Boolean) : [];
  const hasFam = familyGroup && familyGroup.all && familyGroup.all.length > 0;

  let posTitle = '토익 실전 문맥 포인트';
  let slotTip = '빈칸 앞뒤의 품사 연결과 해석이 자연스럽게 맞아떨어지는지 함께 확인하세요.';
  if (kind === 'n') {
    posTitle = '명사 자리 판별 (관사 · 소유격 · 전치사 · 타동사 뒤)';
    slotTip = hasFam
      ? '관사(a/the)·소유격·형용사 뒤나 전치사 목적어 자리에 들어갑니다. 같은 어근의 동사·형용사 보기가 함께 나올 때 빈칸 뒤 전치사 유무로 명사 자리를 먼저 확정하세요.'
      : '관사(a/the)·소유격·형용사 뒤, 또는 타동사·전치사의 목적어 자리에 놓입니다. 복합명사(명사+명사) 앞자리로 쓰이는지도 예문에서 눈여겨보세요.';
  } else if (kind === 'v') {
    posTitle = '동사 자리 판별 (주어 수일치 · 능동/수동태 · 전치사 결합)';
    slotTip = preps.length > 0
      ? `빈칸 뒤에 목적어가 바로 오는지, 함께 쓰는 전치사(${preps.slice(0, 2).join(', ')})와 함께 쓰이는지 구별하는 문제가 자주 출제됩니다. 주어와의 능동·수동 관계도 함께 확인하세요.`
      : '문장에 본동사가 없다면 시제·수일치 동사 자리이고, 이미 본동사가 있다면 분사(-ing/p.p.)나 to부정사 자리입니다. 뒤에 목적어 명사가 바로 오면 능동, 전치사구만 남으면 수동일 가능성이 높습니다.';
  } else if (kind === 'adj') {
    posTitle = '형용사 자리 판별 (명사 앞 수식 · 2형식/5형식 보어)';
    slotTip = '관사와 명사 사이(a + 빈칸 + 명사) 또는 be / become / remain / find + 목적어 뒤 보어 자리에 정답이 됩니다. 해석이 부사처럼 느껴져도 보어 자리에는 -ly 부사가 아닌 형용사를 골라야 합니다.';
  } else if (kind === 'adv') {
    posTitle = '부사 자리 판별 (동사 · 형용사 · 분사 수식)';
    slotTip = '완전한 문장 성분 사이(특히 조동사 + 빈칸 + 동사원형, be + 빈칸 + p.p./-ing, 형용사 앞)에 들어가 의미를 정교하게 꾸며 줍니다. 명사는 직접 수식할 수 없다는 점이 핵심입니다.';
  } else if (/\s/.test(wLow)) {
    posTitle = '숙어 · 전치사구 결합 포인트';
    slotTip = '토익 Part 5·6에서 빈칸 앞뒤 단어 하나를 비워 두고 고정 결합을 묻습니다. 뜻만 외우지 말고 뒤에 명사(구)가 오는지 절(주어+동사)이 오는지까지 묶어서 익히세요.';
  }

  const uncountableTip = VB_UNCOUNTABLE.has(wLow)
    ? `주의(불가산 명사): '${wordObj.word}'는 셀 수 없는 명사입니다. 앞에 부정관사 a/an을 붙이거나 끝에 복수형 -s를 붙인 보기는 토익 단골 오답 함정입니다.`
    : '';

  const chunk = vbExtractContextChunk(wordObj.exampleEn, wordObj.word, wordObj.pos, wordObj.ipa);

  let memoryNote = '';
  let isWeakCard = false;
  if (fsrsCard && Number(fsrsCard.reps) > 0) {
    const lapses = Number(fsrsCard.lapses) || 0;
    const stab = Math.round((Number(fsrsCard.stability) || 0) * 10) / 10;
    const elapsed = fsrsCard.lastReview ? Math.max(0, (nowMs - Number(fsrsCard.lastReview)) / 86400000) : 0;
    const rPct = stab > 0 ? Math.round(Math.pow(1 + (Math.pow(0.9, 1 / -0.1542) - 1) * elapsed / stab, -0.1542) * 100) : null;
    if (lapses >= 3) {
      isWeakCard = true;
      memoryNote = `반복 오답 주의(${lapses}회 다시 외움): 단어만 단독으로 보면 또 잊기 쉽습니다. 상단 '예문 빈칸 추론' 모드로 바꾸고 함께 쓰는 표현을 소리 내어 읽으며 기억 고리를 만드세요.`;
    } else if (rPct != null) {
      memoryNote = `기억 추정 유지율 ${rPct}% · 기억 안정도 약 ${stab < 1 ? '하루 미만' : `${stab}일`} (${fsrsCard.reps}회 학습)`;
    }
  }

  return { posTitle, slotTip, uncountableTip, chunk, memoryNote, isWeakCard };
}
