// VocaBridge Shared Module: 학생 '단어' 탭 (주제별 기본·관용표현·심화, 단어 가족, 전치사)
// ---------------------------------------------------------------------------
// 학생 앱에만 들어간다 (scripts/sync-shared.mjs). 자료: student/data/word-net.json (원본 shared/word-net.json)
//  - 기본   = 『토익 영단어』 단어장의 단어, 심화 = 같은 주제로 묶은 앱의 나머지 단어
//  - 묶음   = 모양만 바뀐 단어(qualify · qualified · qualification)를 하나로 본 것. 한 번에 20개를 배운다(word-learn).
//  - 배움   = 묶음 안의 단어 하나라도 복습 기록이 있으면 배운 것으로 센다. 파생어·전치사·관용표현은 네 단계를 마친 단어만 연다.
// ---------------------------------------------------------------------------

export const VB_SET_SIZE = 20;

export const VB_WORD_TOPICS = [
  ['01', '채용', '지원서를 쓰고 면접을 준비할 때'],
  ['02', '규칙·법률', '규정을 읽고 지켜야 할 것을 가려낼 때'],
  ['03', '사무 1', '일을 맡고 지시를 주고받을 때'],
  ['04', '사무 2', '동료와 의견을 나누고 협력할 때'],
  ['05', '사무 3', '자료를 만들고 보고할 때'],
  ['06', '여가·공동체', '공연과 행사에 참여할 때'],
  ['07', '마케팅 1', '시장을 조사하고 경쟁사와 비교할 때'],
  ['08', '마케팅 2', '광고를 만들고 고객을 끌 때'],
  ['09', '경제', '경기 흐름을 다룬 기사를 읽을 때'],
  ['10', '쇼핑', '물건을 고르고 환불받을 때'],
  ['11', '제품개발', '새 제품을 기획하고 소개할 때'],
  ['12', '생산', '공장 설비와 안전을 이야기할 때'],
  ['13', '고객서비스', '불만을 듣고 해결해 줄 때'],
  ['14', '여행·공항', '비행기를 타고 일정을 짤 때'],
  ['15', '계약', '조건을 협상하고 계약서를 쓸 때'],
  ['16', '상거래', '주문하고 대금을 치를 때'],
  ['17', '무역·배송', '물건을 보내고 받을 때'],
  ['18', '숙박·식당', '호텔과 식당을 이용할 때'],
  ['19', '수익', '매출이 오르내린 까닭을 설명할 때'],
  ['20', '회계', '예산을 짜고 비용을 정리할 때']
];

const VB_WORD_EXTRA = [
  ['health', '건강·의료'], ['nature', '자연·과학'], ['society', '학문·사회'], ['feeling', '감정·성격'],
  ['action', '동작·사물 (Part 1)'], ['general', '일반 어휘', ['general', 'para', 'idiom', 'review']], ['lc', 'LC 표현'], ['book', '문법 교재 어휘']
];

const VB_WORD_APPENDIX = [
  ['day:21', '회사 동향', '기업 소식과 실적을 전할 때', 'day', /^day21/],
  ['day:22', '회의', '안건을 논의하고 결정할 때', 'day', /^day22/],
  ['day:23', '사원 복지', '근무 조건과 혜택을 안내할 때', 'day', /^day23/],
  ['extra:prep', '전치사 숙어', '명사·동사·형용사와 짝을 이루는 전치사', 'extra', /전치사/],
  ['extra:pair', '연어와 구동사', '함께 쓰여 하나의 뜻이 되는 말', 'extra', /^(?!.*전치사)/],
  ['date:all', '파트별 어휘', 'LC와 RC 파트에서 만난 단어', 'date', /./],
  ['review:all', '실전 어휘', '문제 풀이에서 만난 단어', 'review', /./]
];

export const VB_PREP_IMAGE = [
  ['to', '닿는 곳, 대상'], ['for', '목적, 대가'], ['with', '함께하는 상대'], ['of', '속한 것, 내용'],
  ['in', '안, 분야'], ['on', '붙어 있음, 주제'], ['from', '출발, 분리'], ['at', '지점, 시점'],
  ['about', '관련된 내용'], ['by', '수단, 차이'], ['into', '안으로, 변화'], ['against', '맞섬, 대비'],
  ['over', '위로, 넘어섬'], ['out', '밖으로, 끝까지'], ['up', '위로, 완전히'], ['off', '떨어짐, 중단'],
  ['back', '되돌림'], ['down', '아래로, 줄어듦'], ['as', '자격, 역할'], ['under', '아래, 진행 중'], ['without', '없이'], ['within', '범위 안'],
  ['to do', '앞으로 할 일'], ['그 밖에', '사이, 통과, 뒤']
];

export function vbNetKey(text) {
  return String(text || '').toLowerCase().replace(/\s*\(\d\)\s*$/, '').replace(/\s+/g, ' ').trim();
}

/** 전치사 꼴 → 실제 표현. '~' 자리에 단어가 들어간다: ('honor','in ~ of') → 'in honor of' */
export function vbNetPhrase(head, form) {
  return form.includes('~') ? form.replace('~', head) : `${head} ${form}`;
}

/** 이 꼴을 어느 전치사 아래에 둘지 */
export function vbNetPrepOf(form) {
  if (form === 'to do') return 'to do';
  const names = VB_PREP_IMAGE.map((x) => x[0]);
  return form.split(' ').find((t) => names.includes(t)) || '그 밖에';
}

const VB_POS_SHORT = [[/^명사/, '명사'], [/^동사/, '동사'], [/^형용사/, '형용사'], [/^부사/, '부사'], [/^전치사/, '전치사'], [/^접속/, '접속사']];
/** 품사 표시. 자료에 없으면 확실한 어미일 때만 알려 주고, 아니면 비워 둔다. */
export function vbNetPos(text, pos) {
  const hit = VB_POS_SHORT.find(([re]) => re.test(pos || ''));
  if (hit) return hit[1];
  const t = vbNetKey(text);
  if (/[^a-z]/.test(t)) return '';
  if (/(tion|sion|ment|ness|ity|ance|ence|ship)$/.test(t) && t.length > 6) return '명사';
  if (/(ous|ful|able|ible)$/.test(t) && t.length > 6) return '형용사';
  if (/(ify|ize)$/.test(t) && t.length > 5) return '동사';
  return '';
}

/** 단어 목록 + 연결 자료 → 단어 탭이 쓰는 색인. 화면과 무관한 순수 함수. */
export function vbNetBuild(words, net) {
  const byId = new Map();
  const byKey = new Map();
  const famOf = new Map();
  (net.families || []).forEach((g, i) => g.forEach((t) => famOf.set(t, i)));
  words.forEach((w) => {
    if (!w || !w.id || !w.word) return;
    byId.set(w.id, w);
    const k = vbNetKey(w.word);
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(w);
  });
  const isBook = (w) => String(w.id).startsWith('tp-');
  byKey.forEach((list) => list.sort((a, b) => (isBook(b) ? 1 : 0) - (isBook(a) ? 1 : 0)));
  const groupKey = (text) => { const k = vbNetKey(text); return famOf.has(k) ? `f${famOf.get(k)}` : k; };
  const rank = (w) => { const k = vbNetKey(w.word); return famOf.has(k) ? net.families[famOf.get(k)].indexOf(k) : 0; };
  /** 같은 가족·같은 철자를 한 묶음으로. 순서는 단어장에 처음 나온 순서. */
  const bundle = (list) => {
    const map = new Map();
    list.forEach((w) => {
      const key = groupKey(w.word);
      if (!map.has(key)) map.set(key, { key, items: [] });
      map.get(key).items.push(w);
    });
    return [...map.values()].map((b) => ({ key: b.key, items: b.items, lead: b.items.reduce((a, c) => (rank(c) < rank(a) ? c : a)) }));
  };
  const units = [];
  // 같은 단어(가족)는 한 곳에서만 배운다. 먼저 나온 자리가 갖는다.
  const placed = new Set();
  const spot = (key) => key.replace(/^be /, '').replace(/\b(a|an|the) /g, ''); // be qualified for = qualified for
  const take = ([tab, label, list]) => {
    const bundles = bundle(list.filter((w) => !/ vs\. /.test(w.word))).filter((b) => !placed.has(spot(b.key)) && placed.add(spot(b.key)));
    return { tab, label, words: bundles.reduce((n, b) => n + new Set(b.items.map((w) => vbNetKey(w.word))).size, 0), bundles };
  };
  const unit = (id, group, name, hint, tabs) => {
    const made = tabs.map(take).filter((t) => t.words);
    if (made.length) units.push({ id, group, name, hint, tabs: made });
  };
  const book = words.filter((w) => w && isBook(w));
  const extra = (code) => ((net.topics || {})[code] || []).map((id) => byId.get(id)).filter(Boolean);
  VB_WORD_TOPICS.forEach(([no, name, hint]) => {
    const mine = (w) => String(w.topicCategory || w.subCategory || '').startsWith(`${no}.`);
    unit(no, 'topic', name, hint, [
      ['base', '기본', book.filter((w) => w.kind !== 'idiom' && w.section === 'topic' && mine(w))],
      ['idiom', '관용표현', book.filter((w) => w.kind === 'idiom' && mine(w))]
    ]);
  });
  // 심화는 단어장의 기본·관용표현이 모두 자리를 잡은 뒤에 채운다
  VB_WORD_TOPICS.forEach(([no]) => {
    const u = units.find((x) => x.id === no);
    const deep = take(['deep', '심화', extra(no)]);
    if (u && deep.words) u.tabs.push(deep);
  });
  // 단어장 뒤쪽의 부록. 몇 개짜리 목록이 흩어지지 않게 성격이 같은 것끼리 모은다.
  VB_WORD_APPENDIX.forEach(([id, name, hint, section, re]) => {
    const mine = book.filter((w) => w.section === section && re.test(w.subCategory));
    unit(id, '단어장 부록', name, hint, [
      ['base', '기본', mine],
      ['idiom', '관용표현', section === 'day' ? book.filter((w) => w.kind === 'idiom' && re.test(w.topicCategory)) : []]
    ]);
  });
  VB_WORD_EXTRA.forEach(([code, name, from]) => unit(`x:${code}`, '심화 어휘', name, '', [['deep', '심화', (from || [code]).flatMap(extra)]]));

  // 여러 낱말로 된 표현을 낱말로 찾는 색인
  const phrases = new Map();
  const seen = new Set();
  [...words].sort((a, b) => (isBook(b) ? 1 : 0) - (isBook(a) ? 1 : 0)).forEach((w) => {
    const k = vbNetKey(w.word);
    if (!k.includes(' ') || k.length > 48 || k.includes(' vs. ') || seen.has(k)) return;
    seen.add(k);
    new Set(k.match(/[a-z][a-z'-]+/g) || []).forEach((t) => {
      if (t.length < 3) return;
      if (!phrases.has(t)) phrases.set(t, []);
      phrases.get(t).push(w);
    });
  });
  const confuse = new Map();
  (net.confuse || []).forEach(([a, x, b, y]) => {
    confuse.set(a, (confuse.get(a) || []).concat({ word: b, meaning: y }));
    confuse.set(b, (confuse.get(b) || []).concat({ word: a, meaning: x }));
  });
  return { net, byId, byKey, famOf, units, phrases, groupKey, isBook, confuse };
}

const vbCorePhrase = (t) => vbNetKey(t).replace(/\([^)]*\)|\+.*$/g, '').replace(/\b(be|a|an|the|to do|something|someone|one's)\b|~/g, ' ').replace(/\b[ab]\b|\bn\b/g, ' ').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

/** 단수·복수와 '~ -ing' 자리만 다른 표현을 같은 것으로 본다: customs regulation(s), object to (-ing) */
const vbLoosePhrase = (t) => vbCorePhrase(t).split(' ').filter((x) => x !== 'ing').map((x) => (x.length > 4 ? x.replace(/([^s])s$/, '$1') : x)).join(' ');

/** 비슷한 말 'conform to' 또는 'compliance (n. 준수)' → { word, meaning } */
function vbNetSynonym(ix, text) {
  const m = String(text).match(/^([^(]+?)\s*(?:\((.*)\))?$/);
  if (!m) return null;
  const known = ix.byKey.get(vbNetKey(m[1]));
  const own = String(m[2] || '').replace(/^\s*(n|v|adj|adv|a|ad)\.\s*/i, '').trim();
  return { word: m[1].trim(), meaning: known ? known[0].meaning : /[가-힣]/.test(own) ? own : '' };
}

/** 단어 하나에서 뻗는 것: 파생어, 전치사별 뜻, 관용표현, 비슷한 말, 구별할 단어, 쓰임 */
export function vbNetOf(ix, word) {
  const key = vbNetKey(word.word);
  const members = ix.famOf.has(key) ? ix.net.families[ix.famOf.get(key)] : [key];
  const confuse = ix.confuse.get(key) || [];
  // 한 단어는 한 칸에만: '구별할 단어'에 나오는 말은 파생어 칸에서 뺀다 (예: historic ↔ historical)
  const apart = new Set(confuse.map((x) => vbNetKey(x.word)));
  const family = members.filter((t) => t !== key && !apart.has(t) && ix.byKey.has(t)).map((t) => ix.byKey.get(t)[0]);
  const preps = [];
  [key, ...members.filter((t) => t !== key)].forEach((t) => (ix.net.preps[t] || []).forEach(([form, mean]) => preps.push({ head: t, form, prep: vbNetPrepOf(form), text: vbNetPhrase(t, form), mean })));
  const shown = new Set([word.word, ...preps.map((p) => p.text)].map(vbLoosePhrase));
  const bare = (t) => vbLoosePhrase(t).replace(/ to$/, '');
  const toMean = new Map(preps.map((p) => [bare(p.text), p.mean]));
  // 'strive to do'와 'strive to'처럼 뜻까지 같은 짝은 한 번만
  const own = new Set(family.map((w) => vbNetKey(w.word)));
  const repeated = (text, meaning) => own.has(vbNetKey(text)) || shown.has(vbLoosePhrase(text)) || (/ to$/.test(vbNetKey(text)) && toMean.get(bare(text)) === meaning);
  let look = members;
  if (key.includes(' ')) {
    const last = (key.replace(/\(.*?\)|\/.*$/g, '').match(/[a-z][a-z'-]+/g) || []).pop() || '';
    look = last.length >= 5 && !VB_PREP_IMAGE.some(([p]) => p === last) ? [last] : [];
  }
  const exprs = [];
  look.forEach((t) => (ix.phrases.get(t) || []).forEach((w) => {
    if (w.id === word.id || !w.meaning || repeated(w.word, w.meaning)) return;
    shown.add(vbLoosePhrase(w.word));
    exprs.push(w);
  }));
  exprs.sort((a, b) => a.word.length - b.word.length);
  const same = ix.byKey.get(key) || [word];
  same.forEach((w) => (w.also || []).slice().reverse().forEach(([text, meaning]) => {
    if (repeated(text, meaning)) return;
    shown.add(vbLoosePhrase(text));
    exprs.unshift({ id: '', word: text, meaning });
  }));
  const used = new Set([key, ...members, ...confuse.map((x) => x.word)]);
  const synonyms = [];
  same.flatMap((w) => w.synonyms || []).forEach((s) => {
    const x = vbNetSynonym(ix, s);
    if (!x || !x.meaning || used.has(vbNetKey(x.word)) || synonyms.length >= 4) return;
    used.add(vbNetKey(x.word));
    synonyms.push(x);
  });
  return { family, preps, exprs, synonyms, confuse, note: String((same.find((w) => w.grammar) || {}).grammar || '') };
}

/** 뜻갈래 목록. 자료에서는 ' / '가 뜻갈래, ', '가 같은 갈래의 다른 말이다. 같은 철자의 항목은 하나로 합친다. */
export function vbNetMeanings(ix, bundle) {
  const key = vbNetKey(bundle.lead.word);
  const all = [...new Set(bundle.items.filter((w) => vbNetKey(w.word) === key).flatMap((w) => String(w.meaning || '').split(' / ')).map((x) => x.trim()).filter(Boolean))];
  const parts = (m) => m.split(/[,;/]/).map((x) => x.trim()).filter(Boolean);
  // '확장하다'가 '확장하다, 확대하다'에 이미 들어 있으면 한 번만 보여 준다
  return all.filter((m) => !all.some((o) => o !== m && o.length > m.length && parts(m).every((x) => parts(o).includes(x))));
}

/** 자료에 빠진 발음·품사·예문은 같은 철자의 다른 항목에서 빌려 온다 */
export function vbNetInfo(ix, word) {
  const same = ix.byKey.get(vbNetKey(word.word)) || [];
  const pick = (f) => word[f] || (same.find((w) => w[f]) || {})[f] || '';
  const ex = word.exampleEn ? word : same.find((w) => w.exampleEn) || {};
  // pdf-* 자료는 품사가 모두 '명사'로 채워져 있어 믿지 않는다
  const pos = same.filter((w) => !String(w.id).startsWith('pdf-')).map((w) => vbNetPos('', w.pos)).find(Boolean) || vbNetPos(word.word, '');
  return { ipa: pick('ipa'), pos, exampleEn: ex.exampleEn || '', exampleKo: ex.exampleKo || '' };
}

export function vbSets(bundles, size = VB_SET_SIZE) {
  const out = [];
  for (let i = 0; i < bundles.length; i += size) out.push(bundles.slice(i, i + size));
  // 마지막에 몇 개만 남으면 앞 세트와 고르게 나눈다
  if (out.length > 1 && out[out.length - 1].length < size / 4) {
    const rest = out.splice(-2).flat();
    const half = Math.ceil(rest.length / 2);
    out.push(rest.slice(0, half), rest.slice(half));
  }
  return out;
}

// ---------------------------------------------------------------- 상태
const vbWord = { net: null, ix: null, ixLen: -1, ixRef: null, shelf: 'topic', mode: 'home', unit: '', tab: 'base', prep: '', run: null, learn: null, grow: null, clock: null, inStudy: false, tapped: false, use: null, q: '', focus: null, stack: [] };

async function vbWordLoadNet() {
  if (vbWord.net || typeof fetch !== 'function') return;
  try {
    const res = await fetch('./data/word-net.json', { cache: 'default' });
    if (!res || !res.ok) return;
    const data = await res.json();
    if (!data || !data.topics || !data.preps) return;
    vbWord.net = data;
    if (state.studentTab === 'study' && typeof render === 'function') render();
  } catch (err) { /* 오프라인 첫 실행: 예전 카드 화면으로 계속 쓴다 */ }
}

function vbWordIndex() {
  if (!vbWord.net || !state.words.some((w) => w && String(w.id).startsWith('tp-'))) return null;
  if (!vbWord.ix || vbWord.ixLen !== state.words.length || vbWord.ixRef !== state.words) {
    vbWord.ix = vbNetBuild(state.words, vbWord.net);
    vbWord.ixLen = state.words.length;
    vbWord.ixRef = state.words;
  }
  return vbWord.ix;
}

function vbWordLearned(ix) {
  const out = new Set();
  Object.keys(getFsrsMap()).forEach((id) => { const w = ix.byId.get(id); if (w) out.add(ix.groupKey(w.word)); });
  return out;
}

const vbDoneCount = (bundles, learned) => bundles.reduce((n, b) => n + (learned.has(b.key) ? 1 : 0), 0);
const vbUnitOf = (ix, id) => ix.units.find((u) => u.id === id);
const vbTabOf = (u, tab) => u.tabs.find((t) => t.tab === tab) || u.tabs[0];

/** 배웠거나, 막혀서 따로 모아 둔 단어. 다음 학습에서는 둘 다 지나간다. */
const vbWordPassed = (ix, learned) => new Set([...learned, ...vbHardWords(ix).map((b) => b.key)]);

/** 다음에 배울 세트: 주제 01 기본부터 차례로. 모두 배웠으면 관용표현, 심화 순서. */
function vbWordNext(ix, learned, from) {
  const topics = ix.units.filter((u) => u.group === 'topic');
  const passed = vbWordPassed(ix, learned);
  const plan = [];
  ['base', 'idiom', 'deep'].forEach((tab) => topics.forEach((u) => { const t = u.tabs.find((x) => x.tab === tab); if (t) plan.push([u, t]); }));
  ix.units.filter((u) => u.group !== 'topic').forEach((u) => plan.push([u, u.tabs[0]]));
  if (from) { const i = plan.findIndex(([u, t]) => u.id === from.unit && t.tab === from.tab); if (i > 0) plan.unshift(plan[i]); }
  for (const [u, t] of plan) {
    const sets = vbSets(t.bundles);
    const no = sets.findIndex((s) => s.some((b) => !passed.has(b.key)));
    if (no >= 0) return { unit: u, tab: t, no, total: sets.length, set: sets[no] };
  }
  return null;
}

// ---------------------------------------------------------------- 이동
function vbWordGo(mode, patch) {
  vbWord.stack.push({ mode: vbWord.mode, unit: vbWord.unit, tab: vbWord.tab, prep: vbWord.prep });
  Object.assign(vbWord, { mode }, patch || {});
  vbWord.tapped = true;
  state.studentTab = 'study';
  render();
}

/** 단어 탭 안에서 한 단계 뒤로. 더 돌아갈 곳이 없으면 false */
function vbWordBack() {
  if (state.role === 'tutor' || state.studentTab !== 'study' || !vbWordIndex() || !vbWord.stack.length) return false;
  const was = vbWord.mode;
  if (was === 'old') vbWordLeaveLab();
  if (was === 'use' || was === 'learn') vbUseStopListening();
  Object.assign(vbWord, vbWord.stack.pop());
  // 끝난 학습·표현 확장 화면으로 되돌아가지 않고 단원으로 간다
  while (['use', 'grow'].includes(was) && ['learn', 'grow'].includes(vbWord.mode) && vbWord.stack.length) Object.assign(vbWord, vbWord.stack.pop());
  vbNav.viewBack = true;
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  render();
  return true;
}

/** 연습 화면을 떠날 때: 다음 복습은 늘 단어 카드로 시작한다 */
function vbWordLeaveLab() {
  state.studySubMode = 'card';
  state.shadowListening = false;
}

/** 하단 '단어' 탭을 눌렀을 때. 보고 있던 탭을 다시 누르면 첫 화면으로 간다. */
function vbWordOnTab(again) {
  vbWord.tapped = true;
  if (again || vbWord.mode === 'old') { if (vbWord.mode === 'old') vbWordLeaveLab(); vbWord.mode = 'home'; vbWord.stack = []; vbWord.run = null; }
}

/** top = 배운 기록과 관계없이 1단계부터 새로 시작 */
function vbWordOpenSet(unit, tab, no, redo, top) {
  const ix = vbWordIndex();
  const u = ix && vbUnitOf(ix, unit);
  if (!u) return false;
  const t = vbTabOf(u, tab);
  const set = vbSets(t.bundles)[no];
  if (!set) return false;
  const learned = vbWordLearned(ix);
  const passed = vbWordPassed(ix, learned);
  const fresh = set.filter((b) => !passed.has(b.key));
  const again = redo || top || !fresh.length;
  if (vbWord.mode === 'use' || vbWord.mode === 'grow') { vbUseStopListening(); vbWord.mode = 'learn'; while (vbWord.stack.length && ['learn', 'grow'].includes(vbWord.stack[vbWord.stack.length - 1].mode)) vbWord.stack.pop(); }
  if (vbWord.mode === 'home' || vbWord.mode === 'old') { vbWord.stack = [{ mode: 'home', unit: '', tab: 'base', prep: '' }]; Object.assign(vbWord, { mode: 'unit', unit: u.id, tab: t.tab }); }
  vbLearnOpen(again ? set : fresh, { unit: u.id, tab: t.tab, no, name: u.name }, again, false, top);
  return true;
}

/** '오늘 할 일'의 새 단어, 홈의 이어서 배우기 */
function vbWordStartNext(from) {
  const ix = vbWordIndex();
  if (!ix) return false;
  const next = vbWordNext(ix, vbWordLearned(ix), from);
  return next ? vbWordOpenSet(next.unit.id, next.tab.tab, next.no) : false;
}

/** 미리보기 창의 '이 단어 학습하기': 예전 카드 화면으로 연다 */
function vbWordOpenOld() {
  if (vbWord.mode !== 'old') vbWord.stack = vbWord.inStudy ? vbWord.stack.concat({ mode: vbWord.mode, unit: vbWord.unit, tab: vbWord.tab, prep: vbWord.prep }) : [];
  vbWord.mode = 'old';
  vbWord.tapped = true;
}

/** 카드의 '발음 연습': 지금 단어로 말하기 화면을 연다. 뒤로 가면 보던 카드로 온다. */
function vbWordOpenLab() {
  const c = vbWord.grow && vbWord.grow.cards[vbWord.grow.i];
  if (c) { state.studyListIds = [c.b.lead.id]; state.studyIndex = 0; }
  vbWordOpenOld();
  state.studySubMode = 'shadow';
  state.shadowMode = 'word';
  state.shadowResult = null;
  render();
}

/** 화면 구분값: 스크롤 위치 관리(nav-ui)가 쓴다 */
function vbWordSig() {
  if (vbWord.mode === 'learn') return `learn:${vbWord.learn ? `${vbWord.learn.phase}:${vbWord.learn.q[0]}:${vbWord.learn.flash ? 1 : 0}` : ''}`;
  if (vbWord.mode === 'grow') return `grow:${vbWord.grow ? vbWord.grow.i : ''}`;
  if (vbWord.mode === 'unit') return `unit:${vbWord.unit}:${vbWord.tab}`;
  if (vbWord.mode === 'prep') return `prep:${vbWord.prep}`;
  if (vbWord.mode === 'use') return `use:${vbWord.use ? vbWord.use.i : ''}`;
  return vbWord.mode;
}

/** render() 시작에서 호출: 다른 화면에서 카드로 바로 들어온 경우(복습·약점 등)는 예전 카드 화면을 쓴다 */
function vbWordEnter(restoring) {
  const el = document.activeElement;
  vbWord.focus = el && (el.id === 'vb-use-in' || el.id === 'vb-wh-q') ? { id: el.id, sig: vbWordSig(), a: el.selectionStart, b: el.selectionEnd } : null;
  if (state.role === 'tutor' || state.studentTab !== 'study') { vbUseStopListening(); vbWord.inStudy = false; vbWord.tapped = false; return; }
  if (!vbWord.inStudy && !vbWord.tapped && !restoring && vbWord.booted) { vbWordLeaveLab(); vbWord.mode = 'old'; vbWord.stack = []; }
  vbWord.inStudy = true;
  vbWord.tapped = false;
}

/** render() 끝에서 호출: 쓰던 칸의 커서와 찾기 결과를 되살린다 (뒤에서 동기화가 화면을 다시 그려도 끊기지 않게) */
function vbWordAfter() {
  const f = vbWord.focus;
  vbWord.focus = null;
  vbLearnAfter();
  const q = document.getElementById('vb-wh-q');
  if (q && vbWord.q) { q.value = vbWord.q; vbWordOnSearch({ target: q }); }
  if (!f || f.sig !== vbWordSig()) return;
  const el = document.getElementById(f.id);
  if (!el) return;
  el.focus({ preventScroll: true });
  try { el.setSelectionRange(f.a, f.b); } catch (err) { /* 일부 입력칸은 지원하지 않음 */ }
}

// ---------------------------------------------------------------- 화면
const vbNum = (n) => Number(n).toLocaleString('ko-KR');
const vbBar = (done, total) => `<i class="vb-wh-bar" aria-hidden="true"><i style="width:${total ? Math.round((done / total) * 100) : 0}%"></i></i>`;
/** 학습 화면 공통 도구 줄: [동작, 이름, 아이콘, 못 누름] */
const vbTools = (list) => `<div class="vb-wl-tools">${list.map(([act, label, icon, off]) => `<button type="button" data-wh="${act}" ${off ? 'disabled' : ''}><i data-lucide="${icon}" class="w-4 h-4"></i>${label}</button>`).join('')}</div>`;
const vbBackBtn = (label) => `<button type="button" class="vb-wh-back" data-wh="back"><span aria-hidden="true">‹</span> ${esc(label)}</button>`;

function vbRenderWordTab() {
  const ix = vbWordIndex();
  if (!ix || vbWord.mode === 'old') return (ix ? `<div class="vb-wh vb-wh-oldbar"><button type="button" class="vb-wh-back" data-wh="back"><span aria-hidden="true">‹</span> ${vbWord.stack.length && vbWord.stack[vbWord.stack.length - 1].mode === 'grow' ? '표현 확장' : '단어장'}</button></div>` : '') + renderSingleWordScreen();
  const learned = vbWordLearned(ix);
  if (vbWord.mode === 'learn' && vbWord.learn) return vbRenderLearn(ix);
  if (vbWord.mode === 'grow' && vbWord.grow) return vbRenderGrow(ix);
  if (vbWord.mode === 'unit' && vbUnitOf(ix, vbWord.unit)) return vbRenderWordUnit(ix, learned);
  if (vbWord.mode === 'prep') return vbRenderPreps(ix);
  if (vbWord.mode === 'use' && vbWord.use) return vbRenderUse(ix, learned);
  return vbRenderWordHome(ix, learned);
}

const vbTurnName = (u, t, no) => `${u.name}${t.tab === 'base' ? '' : ` ${t.label}`} ${no + 1}회`;

/** 단어장과 별도로 쓰는 연습. 이름은 선생님 앱의 수업 화면과 같다. */
const VB_LABS = [
  ['shadow', '발음 연습', '듣고 따라 말하면 소리마다 점수를 보여 줍니다'],
  ['writing', '영작 첨삭', '직접 쓴 문장을 고쳐 줍니다'],
  ['lute', '지문 독해', '지문을 읽으며 모르는 단어를 찾습니다'],
  ['diag', '3분 진단', '지금 아는 단어의 수준을 확인합니다'],
  ['card', '전체 단어 카드', '모든 단어를 한 장씩 넘겨 봅니다']
];

function vbRenderWordHome(ix, learned) {
  const next = vbWordNext(ix, learned);
  const due = getFsrsDueWordIds().length;
  const hard = vbHardWords(ix);
  const won = vbHardWon();
  const passed = vbWordPassed(ix, learned);
  const fresh = next ? next.set.filter((b) => !passed.has(b.key)) : [];
  const begun = fresh.some((b) => vbWordStep(ix, b.lead) > 0) || fresh.length < (next ? next.set.length : 0);
  const topics = ix.units.filter((u) => u.group === 'topic');
  const base = topics.reduce((a, u) => { const t = vbTabOf(u, 'base'); return { all: a.all + t.bundles.length, done: a.done + vbDoneCount(t.bundles, learned) }; }, { all: 0, done: 0 });
  const row = (u) => {
    const all = u.tabs.reduce((n, t) => n + t.bundles.length, 0);
    const done = u.tabs.reduce((n, t) => n + vbDoneCount(t.bundles, learned), 0);
    return `<li><button type="button" data-wh="unit" data-unit="${esc(u.id)}">${u.group === 'topic' ? `<em>${u.id}</em>` : ''}<span><b>${esc(u.name)}</b>${u.hint ? `<small>${esc(u.hint)}</small>` : ''}</span><i class="vb-wh-count">${done ? `<strong>${vbNum(done)}</strong> / ` : ''}${vbNum(all)}</i></button></li>`;
  };
  const shelves = [['topic', '주제별'], ['prep', '전치사별'], ['more', '부록·심화'], ['lab', '연습']];
  const shelf = shelves.some(([k]) => k === vbWord.shelf) ? vbWord.shelf : 'topic';
  const groups = [...new Set(ix.units.map((u) => u.group))].filter((g) => g !== 'topic');
  const list = shelf === 'topic' ? `<ol class="vb-wh-units">${topics.map(row).join('')}</ol>`
    : shelf === 'prep' ? `<div class="vb-wh-preps">${VB_PREP_IMAGE.map(([p, img]) => `<button type="button" data-wh="prep" data-prep="${p}"><b>${p}</b><small>${esc(img)}</small></button>`).join('')}</div>`
      : shelf === 'lab' ? `<ol class="vb-wh-units">${VB_LABS.map(([k, name, hint]) => `<li><button type="button" data-wh="lab" data-lab="${k}"><span><b>${name}</b><small>${hint}</small></span></button></li>`).join('')}</ol>`
      : `${groups.map((g) => `<h3 class="vb-wh-sub">${esc(g)}</h3><ol class="vb-wh-units">${ix.units.filter((u) => u.group === g).map(row).join('')}</ol>`).join('')}`;
  return `
    <div class="vb-wh">
      <section class="vb-wh-hero">
        ${next ? `
        <p>다음 학습</p>
        <h2>${esc(vbTurnName(next.unit, next.tab, next.no))}</h2>
        <p>${fresh.slice(0, 3).map((b) => esc(b.lead.word)).join(', ')}${fresh.length > 3 ? ` 외 ${fresh.length - 3}단어` : ''}</p>` : `<h2>전체 단어 학습 완료</h2><p>복습 시기가 된 단어만 확인하면 됩니다.</p>`}
        <div class="vb-wh-acts">${next ? `<button type="button" class="vb-wh-main" data-wh="next">${begun ? '이어서 학습' : '학습 시작'}</button>` : ''}${due ? `<button type="button" class="${next ? 'vb-wh-second' : 'vb-wh-main'}" data-wh="due">복습 ${vbNum(due)}단어</button>` : ''}</div>
        <div class="vb-wh-total"><span>기본 단어 진도</span><span>${vbNum(base.done)} / ${vbNum(base.all)}</span>${vbBar(base.done, base.all)}</div>
      </section>
      ${hard.length || won ? `<section class="vb-wh-hard"><div><h3>집중 복습${hard.length ? ` ${vbNum(hard.length)}단어` : ''}</h3>
        <p>${hard.length >= VB_HARD_OPEN ? '두 번 기억나지 않은 단어를 모아 다시 학습합니다.' : `${VB_HARD_OPEN}단어가 모이면 시작할 수 있습니다.`} 본인에게만 보입니다.${won ? `<br>익힌 단어 ${vbNum(won)}` : ''}</p></div>
        ${hard.length >= VB_HARD_OPEN ? `<button type="button" class="vb-wh-second" data-wh="conquer">시작</button>` : ''}</section>` : ''}
      <div class="vb-wh-search">
        <input id="vb-wh-q" type="search" autocomplete="off" placeholder="단어 또는 뜻 검색" aria-label="단어 또는 뜻 검색" />
        <div id="vb-wh-found" aria-live="polite"></div>
      </div>
      <div class="vb-wh-tabs" role="tablist" aria-label="단어장 보기">${shelves.map(([k, label]) => `<button type="button" role="tab" aria-selected="${k === shelf}" class="${k === shelf ? 'on' : ''}" data-wh="shelf" data-shelf="${k}">${label}</button>`).join('')}</div>
      ${list}
    </div>`;
}

function vbRenderWordUnit(ix, learned) {
  const u = vbUnitOf(ix, vbWord.unit);
  const t = vbTabOf(u, vbWord.tab);
  const sets = vbSets(t.bundles);
  const passed = vbWordPassed(ix, learned);
  const firstOpen = sets.findIndex((s) => s.some((b) => !passed.has(b.key)));
  return `
    <div class="vb-wh">
      ${vbBackBtn('단어장')}
      <div class="vb-wh-title"><h2>${esc(u.name)}</h2>${u.hint ? `<p>${esc(u.hint)}</p>` : ''}</div>
      ${u.tabs.length > 1 ? `<div class="vb-wh-tabs" role="tablist" aria-label="단어 종류">${u.tabs.map((x) => `<button type="button" role="tab" aria-selected="${x === t}" class="${x === t ? 'on' : ''}" data-wh="tab" data-tab="${x.tab}">${x.label}<small>${x.bundles.length}</small></button>`).join('')}</div>` : ''}
      ${t.bundles.length < t.words ? `<p class="vb-wh-about">파생어를 묶어 ${vbNum(t.words)}단어를 ${vbNum(t.bundles.length)}개 항목으로 정리했습니다.</p>` : ''}
      <ol class="vb-wh-sets">
        ${sets.map((s, i) => {
          const done = vbDoneCount(s, learned);
          const open = vbOpenBundles(ix, s).length;
          const over = s.every((b) => passed.has(b.key));
          const begun = s.some((b) => passed.has(b.key) || vbWordStep(ix, b.lead) > 0);
          return `<li><details${i === firstOpen ? ' open' : ''}>
            <summary><em>${i + 1}회</em><b>${s.slice(0, 3).map((b) => esc(b.lead.word)).join(', ')}</b><span class="${done === s.length ? 'done' : ''}">${done === s.length ? '완료' : `${done} / ${s.length}`}</span></summary>
            <div class="vb-wh-acts"><button type="button" class="vb-wh-main" data-wh="set" data-no="${i}">${over ? '다시 학습' : begun ? '이어서 학습' : '학습 시작'}</button>${begun ? `<button type="button" class="vb-wh-second" data-wh="settop" data-no="${i}">처음부터</button>` : ''}${open ? `<button type="button" class="vb-wh-second" data-wh="growset" data-no="${i}">표현 확장</button><button type="button" class="vb-wh-second" data-wh="use" data-no="${i}">실전 연습</button>` : ''}</div>
            <ul>${s.map((b) => {
              const more = vbWordStep(ix, b.lead) < 4 ? [] : [...new Set(b.items.map((w) => w.word))].filter((x) => vbNetKey(x) !== vbNetKey(b.lead.word));
              return `<li class="${learned.has(b.key) ? 'done' : ''}"><button type="button" data-peek-word="${esc(b.lead.id)}" data-peek-kind="family"><b>${esc(b.lead.word)}</b><span>${esc(vbNetMeanings(ix, b).join(' / '))}</span>${more.length ? `<small>${more.map(esc).join(', ')}</small>` : ''}</button></li>`;
            }).join('')}</ul>
          </details></li>`;
        }).join('')}
      </ol>
      <button type="button" class="vb-wh-text" data-wh="test">시험으로 확인하기 (선택)</button>
    </div>`;
}

const vbPrepMark = (p) => {
  const [a, b] = p.form.includes('~') ? p.form.split('~') : ['', ` ${p.form}`];
  return `${a ? `<mark>${esc(a.trim())}</mark> ` : ''}${esc(p.head)}${b.trim() ? ` <mark>${esc(b.trim())}</mark>` : ''}`;
};

/** 단어 하나에서 뻗는 연결망. part: 'form' 파생어·전치사·비교, 'expr' 관용표현만, 없으면 전부. 모든 줄이 같은 꼴(영어, 뜻)이다. */
function vbRenderWordNet(ix, w, part) {
  const n = vbNetOf(ix, w);
  const line = (text, html, mean, tag) => `<li><button type="button" data-speak-word="${esc(text)}" data-speak-lang="en-US"><b>${html}${tag ? `<i>${esc(tag)}</i>` : ''}</b><span>${esc(mean)}</span></button></li>`;
  const plain = (x) => line(x.word, esc(x.word), x.meaning);
  const box = (title, rows, top) => (rows.length ? `<section><h3>${title}</h3><ul>${rows.slice(0, top).join('')}</ul>${rows.length > top ? `<details><summary>${rows.length - top}개 더 보기</summary><ul>${rows.slice(top).join('')}</ul></details>` : ''}</section>` : '');
  const note = n.note ? `<section><h3>${n.note.startsWith('어근') ? '어원' : '쓰임'}</h3><p>${esc(n.note)}</p></section>` : '';
  const parts = [
    ...(part === 'expr' ? [] : [
      box('파생어', n.family.map((x) => line(x.word, esc(x.word), x.meaning, vbNetInfo(ix, x).pos)), 8),
      box('함께 쓰는 전치사', n.preps.map((p) => line(p.text, vbPrepMark(p), p.mean)), 7)
    ]),
    part === 'form' ? '' : box('관용표현', n.exprs.slice(0, 16).map(plain), part === 'expr' ? 8 : 4),
    ...(part === 'expr' ? [] : [box('비슷한 말', n.synonyms.map(plain), 4), box('구별할 단어', n.confuse.map(plain), 4), note])
  ].filter(Boolean);
  return parts.length ? `<div class="vb-wn">${parts.join('')}</div>` : '';
}

/** 예전 카드 화면(복습·약점 등)의 설명 맨 앞에 붙는 연결망 */
function vbWordNetSection(w) {
  const ix = vbWordIndex();
  if (!ix) return '';
  if (vbWordStep(ix, w) >= 4) return vbRenderWordNet(ix, w);
  return `<div class="vb-wn"><p>네 단계 학습을 마치면 파생어, 전치사, 관용표현이 열립니다.</p><button type="button" class="vb-wh-text" data-wh="one" data-id="${esc(w.id)}">이 단어 학습하기</button></div>`;
}

/** 손으로 정리한 단어 가족과 헷갈리는 짝. 단어 창(nav-ui)의 관련 단어가 쓴다. 연결 자료를 아직 못 읽었으면 빈 목록. */
function vbNetFamilyOf(key) {
  const ix = vbWordIndex();
  return ix && ix.famOf.has(key) ? ix.net.families[ix.famOf.get(key)] : [];
}

function vbNetConfuseOf(w) {
  const ix = vbWordIndex();
  return ix ? (ix.confuse.get(vbNetKey(w.word)) || []).map((x) => (ix.byKey.get(vbNetKey(x.word)) || [])[0]).filter(Boolean) : [];
}

/** 연결망에 이미 나온 단어와 표현. 카드 아래 칸에서 되풀이하지 않으려고 쓴다. */
function vbNetShown(w) {
  const ix = vbWordIndex();
  if (!ix) return null;
  const n = vbNetOf(ix, w);
  return {
    words: new Set([...n.family, ...n.synonyms, ...n.confuse].map((x) => vbWordKey(x.word))),
    cores: new Set([...n.preps.map((p) => p.text), ...n.exprs.slice(0, 16).map((x) => x.word)].map(vbPhraseCore)),
    note: n.note
  };
}

/** 파생어 정보를 보여도 되는 단어인지 (복습 카드의 파생어 표도 이 규칙을 따른다) */
function vbWordUnlocked(w) {
  const ix = vbWordIndex();
  return !ix || vbWordStep(ix, w) >= 4;
}

function vbRenderPreps(ix) {
  const p = vbWord.prep;
  const img = (VB_PREP_IMAGE.find((x) => x[0] === p) || ['', ''])[1];
  const rows = [];
  Object.keys(ix.net.preps).sort().forEach((h) => ix.net.preps[h].forEach(([form, mean]) => { if (vbNetPrepOf(form) === p) rows.push({ head: h, form, mean, text: vbNetPhrase(h, form) }); }));
  return `
    <div class="vb-wh">
      ${vbBackBtn('단어장')}
      <div class="vb-wh-title"><h2>${esc(p)}</h2><p>${esc(img)}</p></div>
      <div class="vb-wh-pick" aria-label="다른 전치사">${VB_PREP_IMAGE.map(([x]) => `<button type="button" data-wh="prepsame" data-prep="${x}" class="${x === p ? 'on' : ''}" ${x === p ? 'aria-current="true"' : ''}>${x}</button>`).join('')}</div>
      <p class="vb-wh-about">${rows.length}개 표현. 누르면 발음을 들을 수 있습니다.</p>
      <div class="vb-wn"><ul>${rows.map((r) => `<li><button type="button" data-speak-word="${esc(r.text)}" data-speak-lang="en-US"><b>${vbPrepMark(r)}</b><span>${esc(r.mean)}</span></button></li>`).join('')}</ul></div>
    </div>`;
}

// ---------------------------------------------------------------- 실전 연습: 빈칸 추론 · 말하기 · 문장 쓰기 (점수와 시간 제한 없음)
const vbBlankOf = (word) => `${word[0]}${'_'.repeat(Math.max(2, word.length - 1))}`;

/** 단어마다 한 가지씩, 빈칸 → 말하기 → 쓰기를 번갈아 준다 */
export function vbUseTasks(ix, set) {
  return set.map((b, i) => {
    const w = b.lead;
    const n = vbNetOf(ix, w);
    const mean = vbNetMeanings(ix, b).join(' / ');
    const own = n.preps.filter((p) => p.head === vbNetKey(w.word));
    const best = own[0] || n.preps[0];
    const say = best ? { text: best.text, mean: best.mean } : n.exprs.length && !/[가-힣+/]/.test(n.exprs[0].word) ? { text: n.exprs[0].word, mean: n.exprs[0].meaning } : { text: w.word, mean };
    if (i % 3 === 1) return { kind: 'say', word: w, ...say };
    if (i % 3 === 2) return { kind: 'write', word: w, mean, hint: say.text };
    const prep = own.find((p) => /^[a-z]+$/.test(p.form)) || n.preps.find((p) => /^[a-z]+$/.test(p.form));
    if (prep) return { kind: 'blank', word: w, before: `${prep.head} `, after: '', answer: prep.form, full: prep.text, mean: prep.mean, hint: '' };
    const parts = w.word.split(' ');
    const last = parts[parts.length - 1];
    if (parts.length > 1 && /^[a-z-]{3,}$/i.test(last)) return { kind: 'blank', word: w, before: `${parts.slice(0, -1).join(' ')} `, after: '', answer: last, full: w.word, mean, hint: vbBlankOf(last) };
    const ex = n.exprs.find((x) => !/[가-힣+/]/.test(x.word) && x.word.toLowerCase().split(' ').includes(vbNetKey(w.word)));
    if (ex) {
      const t = ex.word.split(' ');
      const at = t.findIndex((x) => x.toLowerCase() === vbNetKey(w.word));
      return { kind: 'blank', word: w, before: at ? `${t.slice(0, at).join(' ')} ` : '', after: at < t.length - 1 ? ` ${t.slice(at + 1).join(' ')}` : '', answer: t[at], full: ex.word, mean: ex.meaning, hint: vbBlankOf(t[at]) };
    }
    return { kind: 'blank', word: w, before: '', after: '', answer: w.word, full: w.word, mean, hint: vbBlankOf(w.word) };
  });
}

/** 들린 말에 목표 표현의 낱말이 들어 있는지 낱말별로 돌려준다 */
export function vbHeardWords(target, heard) {
  const got = vbNetKey(heard).replace(/[^a-z' ]/g, ' ').split(/\s+/);
  return String(target).split(/\s+/).map((t) => ({ text: t, hit: got.includes(t.toLowerCase().replace(/[^a-z']/g, '')) }));
}

const VB_USE_MAX = 9;

/** 이어진 말이 많은 단어부터 9개까지만. 길어지면 집중이 풀린다. */
function vbUseStart(all, unit) {
  const ix = vbWordIndex();
  const size = (b) => { const n = vbNetOf(ix, b.lead); return n.family.length + n.preps.length * 2 + Math.min(4, n.exprs.length); };
  const pick = new Set(vbOpenBundles(ix, all).sort((a, b) => size(b) - size(a)).slice(0, VB_USE_MAX));
  const set = all.filter((b) => pick.has(b));
  if (!set.length) { showToast('네 단계 학습을 마친 단어부터 연습할 수 있습니다.', 'info'); return; }
  vbWord.use = { tasks: vbUseTasks(ix, set), i: 0, value: '', checked: false, heard: null, peek: false, listening: false, tips: null, wrote: [], unit };
  vbVoiceReady(vbWord.use.tasks.map((t) => t.text));
  vbWordGo('use');
}

function vbUseMove(to) {
  vbUseStopListening();
  Object.assign(vbWord.use, { i: Math.max(0, to), value: '', checked: false, heard: null, pron: null, peek: false, tips: null });
  render();
}

function vbUseStopListening() {
  [vbWord.use, vbWord.learn].forEach((u) => {
    if (!u) return;
    if (u.recog) { try { u.recog.abort(); } catch (err) { /* 이미 끝남 */ } u.recog = null; }
    u.listening = false;
  });
}

/** 마이크로 듣고 u.heard(낱말별 일치)·u.said(들린 말)에 남긴다. 후보 가운데 가장 가까운 것을 고른다. */
function vbListenFor(u, mode, target) {
  if (u.listening) { if (u.recog && u.recog.result) u.recog.stop(); return; }
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  // 발음 채점기를 받아 둔 기기에서는 소리로 채점한다 (pron-ui.mjs)
  const same = (rec) => vbWord[mode] === u && u.recog === rec;
  const rec = vbPronTry(target, (step) => { if (same(rec)) { u.listening = step; if (vbWord.mode === mode) render(); } });
  if (rec) {
    Object.assign(u, { recog: rec, listening: 'open', heard: null, pron: null, said: '' });
    render();
    rec.result.then((pron) => {
      if (!same(rec)) return;
      Object.assign(u, { recog: null, listening: false });
      if (pron) Object.assign(u, { pron, heard: vbHeardWords(target, pron.words.filter((x) => pron.unsure || (!pron.off && x.score >= 60)).map((x) => x.text).join(' ')) });
      if (vbWord.mode === mode) render();
    });
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  const recog = new SR();
  recog.lang = 'en-US';
  recog.interimResults = false;
  recog.maxAlternatives = 5;
  const mine = () => vbWord[mode] === u && u.recog === recog;
  recog.onresult = (ev) => {
    if (!mine()) return;
    const said = Array.from(ev.results[0]).map((x) => x.transcript || '');
    const score = (t) => vbHeardWords(target, t).filter((x) => x.hit).length;
    const best = said.reduce((a, b) => (score(b) > score(a) ? b : a), said[0] || '');
    u.heard = vbHeardWords(target, best);
    u.said = best;
  };
  recog.onerror = (ev) => { if (mine() && ev.error !== 'aborted') showToast(ev.error === 'not-allowed' ? '마이크 사용을 허용하면 발음을 확인할 수 있습니다.' : '음성이 인식되지 않았습니다. 다시 말해 주세요.', 'info'); };
  recog.onend = () => { if (mine()) { u.recog = null; u.listening = false; if (vbWord.mode === mode) render(); } };
  u.recog = recog;
  u.listening = true;
  u.heard = null;
  u.pron = null;
  try { recog.start(); } catch (err) { u.recog = null; u.listening = false; }
  render();
}

const vbCanHear = () => vbPronReady() || Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
const vbMicLabel = (step) => (step === 'judge' ? '채점하는 중' : step === 'open' ? '준비하는 중' : '듣는 중');

function vbUseListen() {
  const u = vbWord.use;
  if (u) vbListenFor(u, 'use', u.tasks[u.i].text);
}

function vbUseCheck() {
  const u = vbWord.use;
  const task = u.tasks[u.i];
  if (task.kind === 'blank') { u.checked = true; render(); return; }
  if (task.kind !== 'write') return;
  const text = u.value.trim();
  if (!text) { showToast('문장을 입력해 주세요.', 'info'); return; }
  const target = task.word.word.includes(' ') ? { ...task.word, word: '' } : task.word;
  u.tips = typeof checkWritingLocal === 'function' ? checkWritingLocal(text, target).issues : [];
  u.checked = true;
  if (!state.wordNotes || typeof state.wordNotes !== 'object') state.wordNotes = {};
  state.wordNotes[`s:${task.word.id}`] = text;
  u.wrote = u.wrote.filter((x) => x.id !== task.word.id).concat({ id: task.word.id, text });
  saveState();
  render();
}

function vbRenderUse(ix, learned) {
  const u = vbWord.use;
  const next = vbWordNext(ix, learned, vbWord.run || undefined);
  if (u.i >= u.tasks.length) {
    return `<div class="vb-wh vb-wc">
      <div class="vb-wc-top">${vbBackBtn(u.unit)}</div>
      ${vbTools([['uprev', '이전 문항', 'undo-2'], ['utop', '처음부터', 'rotate-ccw']])}
      <div class="vb-wh-hero"><h2>실전 연습 완료</h2>${u.wrote.length ? '<p>작성한 문장은 해당 단어의 표현 확장에서 다시 볼 수 있습니다.</p>' : ''}
        <div class="vb-wh-acts">${next ? `<button type="button" class="vb-wh-main" data-wh="nextrun">다음 학습</button>` : ''}<button type="button" class="vb-wh-second" data-wh="home">단어장으로</button></div></div>
      ${u.wrote.length ? `<div class="vb-wh-head"><h3>작성한 문장</h3></div><ul class="vb-wh-again">${u.wrote.map((x) => `<li><button type="button" data-speak-word="${esc(x.text)}" data-speak-lang="en-US"><b>${esc(x.text)}</b></button></li>`).join('')}</ul>` : ''}</div>`;
  }
  const t = u.tasks[u.i];
  const canHear = vbCanHear();
  const right = t.kind === 'blank' && vbNetKey(u.value) === vbNetKey(t.answer);
  const title = { blank: '빈칸에 알맞은 말을 쓰세요.', say: u.heard || u.peek ? '듣고 따라 말하세요.' : '뜻을 보고 영어로 말하세요.', write: '이 표현으로 문장을 쓰세요.' }[t.kind];
  const listen = (x) => `<button type="button" class="vb-use-listen" data-speak-word="${esc(x)}" data-speak-lang="en-US" aria-label="${esc(x)} 듣기"><i data-lucide="volume-2" class="w-5 h-5"></i><span>발음 듣기</span></button>`;
  let body = '';
  let main = '';
  if (t.kind === 'blank') {
    body = `<p class="vb-use-mean">${esc(t.mean)}</p>
      <p class="vb-use-line">${esc(t.before)}<span class="${u.checked ? (right ? 'ok' : 'no') : ''}">${u.checked ? esc(t.answer) : t.hint ? esc(t.hint) : '____'}</span>${esc(t.after)}</p>
      ${u.checked ? `<p class="vb-use-fb ${right ? 'ok' : 'no'}">${right ? '정답입니다.' : u.value.trim() ? `입력한 답: ${esc(u.value.trim())}` : '정답을 확인하세요.'}</p>${listen(t.full)}`
    : `<input id="vb-use-in" type="text" value="${esc(u.value)}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="빈칸에 들어갈 말" placeholder="영어로 입력" />`}`;
    main = u.checked ? '' : '<button type="button" class="vb-wh-main" data-wh="usecheck">정답 확인</button>';
  } else if (t.kind === 'say') {
    // 영어를 보고 읽으면 소리만 남고 뜻이 안 남는다. 뜻을 먼저 보여 주고, 막힐 때만 영어를 연다.
    const hidden = !u.heard && !u.peek;
    body = hidden ? `<p class="vb-use-line">${esc(t.mean)}</p><p class="vb-use-mean">${esc(t.text.split(' ').map((x) => (x.length > 3 ? vbBlankOf(x) : '__')).join(' '))}</p><button type="button" class="vb-use-listen" data-wh="usepeek" data-speak-word="${esc(t.text)}" data-speak-lang="en-US"><i data-lucide="volume-2" class="w-5 h-5"></i><span>발음 먼저 듣기</span></button>` : `<p class="vb-use-line">${u.heard ? u.heard.map((x) => `<span class="${x.hit ? 'ok' : 'plain'}">${esc(x.text)}</span>`).join(' ') : esc(t.text)}</p><p class="vb-use-mean">${esc(t.mean)}</p>${listen(t.text)}
      ${u.pron ? vbPronBrief(u.pron) : u.heard ? `<p class="vb-use-fb">${u.heard.every((x) => x.hit) ? '정확하게 인식되었습니다.' : `인식된 말: ${esc(u.said)}`}</p>` : ''}
      ${u.peek && !u.heard ? '<button type="button" class="vb-use-listen" data-wh="usehide"><span>영어 가리기</span></button>' : ''}`;
    body += `${canHear ? '' : '<p class="vb-wh-about">이 브라우저는 음성 인식을 지원하지 않습니다. 듣고 따라 말한 뒤 다음으로 넘어가세요.</p>'}`;
    main = canHear ? `<button type="button" class="${u.heard ? 'vb-wh-second' : 'vb-wh-main'}" data-wh="uselisten" ${u.listening && u.listening !== 'listen' ? 'disabled' : ''}>${u.listening ? vbMicLabel(u.listening) : u.heard ? '다시 말하기' : '말하기'}</button>` : '';
  } else {
    body = `<p class="vb-use-line">${esc(t.word.word)}</p><p class="vb-use-mean">${esc(t.mean)}</p>${vbNetKey(t.hint) !== vbNetKey(t.word.word) ? `<p class="vb-wh-about">활용할 표현: <b>${esc(t.hint)}</b></p>` : ''}
      <textarea id="vb-use-in" rows="3" autocomplete="off" aria-label="문장 쓰기" placeholder="영어 문장 입력">${esc(u.value)}</textarea>
      ${u.checked ? `<p class="vb-use-fb">${u.tips && u.tips.length ? '저장했습니다. 다음 부분을 확인해 보세요.' : '저장했습니다.'}</p>${u.tips && u.tips.length ? `<ul class="vb-use-tips">${u.tips.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}` : ''}`;
    main = `<button type="button" class="${u.checked ? 'vb-wh-second' : 'vb-wh-main'}" data-wh="usecheck">${u.checked ? '수정한 문장 저장' : '문장 저장'}</button>`;
  }
  const passed = t.kind === 'say' ? Boolean(u.heard) || !canHear : u.checked;
  return `
    <div class="vb-wh vb-wc vb-use">
      <div class="vb-wc-top">${vbBackBtn(u.unit)}<span>${u.i + 1} / ${u.tasks.length}</span></div>
      ${vbBar(u.i, u.tasks.length)}
      ${vbTools([['uprev', '이전 문항', 'undo-2', !u.i], ['utop', '처음부터', 'rotate-ccw', !u.i]])}
      <p class="vb-wl-ask">${title}</p>
      ${body}
      <div class="vb-wh-acts">${passed ? '' : `<button type="button" class="vb-wh-second" data-wh="usenext">건너뛰기</button>`}${main}${passed ? `<button type="button" class="vb-wh-main" data-wh="usenext">다음</button>` : ''}</div>
    </div>`;
}

function vbWordOnClick(e) {
  const btn = e.target && e.target.closest ? e.target.closest('[data-wh]') : null;
  if (!btn) return;
  const ix = vbWordIndex();
  if (!ix) return;
  const act = btn.getAttribute('data-wh');
  if (vbLearnClick(act)) return;
  if (act === 'back') { if (!vbWordBack()) { vbWordOnTab(true); render(); } }
  else if (act === 'home') { vbWordOnTab(true); render(); }
  else if (act === 'unit') vbWordGo('unit', { unit: btn.getAttribute('data-unit'), tab: 'base' });
  else if (act === 'tab') { vbWord.tab = btn.getAttribute('data-tab'); render(); }
  else if (act === 'prep') vbWordGo('prep', { prep: btn.getAttribute('data-prep') });
  else if (act === 'prepsame') { vbWord.prep = btn.getAttribute('data-prep'); render(); }
  else if (act === 'next') vbWordStartNext();
  else if (act === 'nextrun') vbWordStartNext(vbWord.run);
  else if (act === 'set') vbWordOpenSet(vbWord.unit, vbWord.tab, Number(btn.getAttribute('data-no')));
  else if (act === 'settop') vbWordOpenSet(vbWord.unit, vbWord.tab, Number(btn.getAttribute('data-no')), true, true);
  else if (act === 'shelf') { vbWord.shelf = btn.getAttribute('data-shelf'); render(); }
  else if (act === 'conquer') vbLearnOpen(vbHardWords(ix).slice(0, VB_SET_SIZE), { name: '단어장' }, false, true);
  else if (act === 'one') { const w = ix.byId.get(btn.getAttribute('data-id')); if (w) vbLearnOpen([{ key: w.id, lead: w, items: ix.byKey.get(vbNetKey(w.word)) || [w] }], { name: '단어 카드' }); }
  else if (act === 'use' || act === 'growset') {
    const u = vbUnitOf(ix, vbWord.unit);
    const t = vbTabOf(u, vbWord.tab);
    const no = Number(btn.getAttribute('data-no'));
    const run = { unit: u.id, tab: t.tab, no, name: u.name, set: vbSets(t.bundles)[no] };
    if (act === 'growset') vbGrowOpen(run.set, run); else { vbWord.run = run; vbUseStart(run.set, u.name); }
  }
  else if (act === 'test') { const u = vbUnitOf(ix, vbWord.unit); const t = vbTabOf(u, vbWord.tab); const learned = vbWordLearned(ix); const known = t.bundles.filter((b) => learned.has(b.key)); vbStartSelfVocabQuiz({ wordIds: (known.length >= 4 ? known : t.bundles).map((b) => b.lead.id), size: 10, label: u.name, mode: 'meaning' }); }
  else if (act === 'userun') vbUseStart(vbWord.run.set, vbWord.run.name || '단어장');
  else if (act === 'usecheck') vbUseCheck();
  else if (act === 'usepeek' || act === 'usehide') { vbWord.use.peek = act === 'usepeek'; render(); }
  else if (act === 'speak') vbWordOpenLab();
  else if (act === 'uselisten') vbUseListen();
  else if (act === 'usenext') vbUseMove(vbWord.use.i + 1);
  else if (act === 'uprev') vbUseMove(vbWord.use.i - 1);
  else if (act === 'utop') vbUseMove(0);
  else if (act === 'due' || act === 'lab') {
    const lab = act === 'lab' ? btn.getAttribute('data-lab') : 'card';
    // 발음 연습은 배운 단어부터 한다. 배운 단어가 없으면 단어장 순서대로.
    const known = lab === 'shadow' ? state.words.filter((x) => state.fsrs && state.fsrs[x.id]) : [];
    state.studyListIds = act === 'due' ? getFsrsDueWordIds() : (known.length ? known : state.words).map((x) => x.id);
    state.studySubMode = lab;
    state.shadowMode = 'word';
    state.shadowResult = null;
    state.studyIndex = 0;
    state.studyRevealedId = null;
    state.studySession = { 1: 0, 2: 0, 3: 0, 4: 0 };
    saveState();
    vbWordGo('old');
  }
}

function vbWordOnSearch(e) {
  if (!e.target) return;
  if (e.target.id === 'vb-use-in' && vbWord.use) { vbWord.use.value = e.target.value; return; }
  if (e.target.id !== 'vb-wh-q') return;
  vbWord.q = e.target.value;
  const box = document.getElementById('vb-wh-found');
  const ix = vbWordIndex();
  const q = e.target.value.trim().toLowerCase();
  if (!box || !ix) return;
  if (!q) { box.innerHTML = ''; return; }
  const hits = [];
  ix.byKey.forEach((list, k) => {
    const at = k.startsWith(q) ? 0 : k.includes(q) ? 1 : /[가-힣]/.test(q) && String(list[0].meaning || '').includes(q) ? 2 : -1;
    if (at >= 0) hits.push([at, k.length, list[0]]);
  });
  hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  box.innerHTML = hits.length
    ? `<ul class="vb-wh-again">${hits.slice(0, 12).map(([, , w]) => `<li><button type="button" data-peek-word="${esc(w.id)}" data-peek-kind="family"><b>${esc(w.word)}</b><span>${esc(w.meaning)}</span></button></li>`).join('')}</ul>${hits.length > 12 ? `<p class="vb-wh-about">${vbNum(hits.length - 12)}개가 더 있습니다. 검색어를 더 입력하세요.</p>` : ''}`
    : '<p class="vb-wh-about">검색 결과가 없습니다. 철자를 확인하세요.</p>';
}

function vbWordInit() {
  vbWord.booted = true;
  document.addEventListener('click', vbWordOnClick);
  document.addEventListener('input', vbWordOnSearch);
  document.addEventListener('keydown', vbLearnKey);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.target && e.target.id === 'vb-use-in' && e.target.tagName === 'INPUT') { e.preventDefault(); vbUseCheck(); }
  });
  vbWordLoadNet();
}
