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
  for (const src of [confs, sameCat, samePos]) {
    let tries = 0;
    while (picked.length < count && tries < 120 && src.length > 0) {
      tries += 1;
      const c = src[Math.floor(rand() * src.length)];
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
  return `
    <button type="button" data-exam-choice="${VB_DONT_KNOW}" aria-label="${n}번 모름 (오답 · 복습 등록)" class="sm:col-span-2 w-full text-left px-4 py-3 rounded-2xl border border-dashed text-sm font-semibold transition-all flex items-center gap-3 ${on ? 'border-[#3258C4] bg-[#EEF2FB] text-[#17191E] ring-2 ring-[#C9D6F5]' : 'border-slate-300 hover:border-slate-400 text-slate-500'}">
      <span class="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${on ? 'bg-[#3258C4] text-white' : 'bg-slate-100 text-slate-500'}">${n}</span>
      <span>모름</span>
      <span class="ml-auto text-[11px] font-medium ${on ? 'text-[#3258C4]' : 'text-slate-400'}">오답 · 복습 등록</span>
    </button>
  `;
}
