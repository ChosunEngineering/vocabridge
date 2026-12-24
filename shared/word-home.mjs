// VocaBridge Shared Module: 학생 '단어' 탭 (주제별 기본·관용표현·심화, 단어 가족, 전치사)
// ---------------------------------------------------------------------------
// 학생 앱에만 들어간다 (scripts/sync-shared.mjs). 자료: student/data/word-net.json (원본 shared/word-net.json)
//  - 기본   = 『토익 영단어』 단어장의 단어, 심화 = 같은 주제로 묶은 앱의 나머지 단어
//  - 묶음   = 모양만 바뀐 단어(qualify · qualified · qualification)를 하나로 본 것. 한 번에 20개를 배운다(word-learn).
//  - 배움   = 묶음 안의 단어 하나라도 복습 기록이 있으면 배운 것으로 센다. 파생어·전치사·관용표현은 세 단계를 마친 단어만 연다.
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
  ['action', '동작·사물 (Part 1)'], ['general', '두루 쓰는 말'], ['lc', 'LC 실전 패턴'], ['para', '바꿔 쓰는 표현'],
  ['conf', '헷갈리는 짝'], ['idiom', '관용표현 더하기'], ['book', '교재 표현'], ['review', '실전 리뷰']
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
  const unit = (id, group, name, hint, tabs) => {
    const made = tabs.map(([tab, label, list]) => ({ tab, label, words: list.length, bundles: bundle(list) })).filter((t) => t.words);
    if (made.length) units.push({ id, group, name, hint, tabs: made });
  };
  const book = words.filter((w) => w && isBook(w));
  const extra = (code) => ((net.topics || {})[code] || []).map((id) => byId.get(id)).filter(Boolean);
  VB_WORD_TOPICS.forEach(([no, name, hint]) => {
    const mine = (w) => String(w.topicCategory || w.subCategory || '').startsWith(`${no}.`);
    unit(no, 'topic', name, hint, [
      ['base', '기본', book.filter((w) => w.kind !== 'idiom' && w.section === 'topic' && mine(w))],
      ['idiom', '관용표현', book.filter((w) => w.kind === 'idiom' && mine(w))],
      ['deep', '심화', extra(no)]
    ]);
  });
  const rest = [['day', '회사 이야기'], ['extra', '전치사·연어 정리'], ['date', '파트별 정리'], ['review', '기출 정리']];
  rest.forEach(([section, group]) => {
    [...new Set(book.filter((w) => w.section === section).map((w) => w.subCategory))].forEach((sub) => {
      unit(`${section}:${sub}`, group, String(sub).replace(/^day\d+\s*/, '').replace(/^출 4권/, '기출 4권').replace(/^S기출/, '기출').replace('RC ·', 'RC').replace('LC ·', 'LC'), '', [
        ['base', '기본', book.filter((w) => w.section === section && w.subCategory === sub)],
        ['idiom', '관용표현', section === 'day' ? book.filter((w) => w.kind === 'idiom' && w.topicCategory === sub) : []]
      ]);
    });
  });
  VB_WORD_EXTRA.forEach(([code, name]) => unit(`x:${code}`, '심화 모음', name, '', [['deep', '심화', extra(code)]]));

  // 여러 낱말로 된 표현을 낱말로 찾는 색인
  const phrases = new Map();
  const seen = new Set();
  [...words].sort((a, b) => (isBook(b) ? 1 : 0) - (isBook(a) ? 1 : 0)).forEach((w) => {
    const k = vbNetKey(w.word);
    if (!k.includes(' ') || k.length > 48 || seen.has(k)) return;
    seen.add(k);
    new Set(k.match(/[a-z][a-z'-]+/g) || []).forEach((t) => {
      if (t.length < 3) return;
      if (!phrases.has(t)) phrases.set(t, []);
      phrases.get(t).push(w);
    });
  });
  return { net, byId, byKey, famOf, units, phrases, groupKey, isBook };
}

const vbCorePhrase = (t) => vbNetKey(t).replace(/\([^)]*\)|\+.*$/g, '').replace(/\b(be|a|an|the|to do|something|someone|one's)\b|~/g, ' ').replace(/\b[ab]\b|\bn\b/g, ' ').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

/** 단어 하나에서 뻗는 것: 모양이 바뀐 단어, 전치사별 뜻, 실제 표현 */
export function vbNetOf(ix, word) {
  const key = vbNetKey(word.word);
  const members = ix.famOf.has(key) ? ix.net.families[ix.famOf.get(key)] : [key];
  const family = members.filter((t) => t !== key && ix.byKey.has(t)).map((t) => ix.byKey.get(t)[0]);
  const preps = [];
  [key, ...members.filter((t) => t !== key)].forEach((t) => (ix.net.preps[t] || []).forEach(([form, mean]) => preps.push({ head: t, form, prep: vbNetPrepOf(form), text: vbNetPhrase(t, form), mean })));
  const shown = new Set([vbCorePhrase(word.word), ...preps.map((p) => vbCorePhrase(p.text))]);
  let look = members;
  if (key.includes(' ')) {
    const last = (key.replace(/\(.*?\)|\/.*$/g, '').match(/[a-z][a-z'-]+/g) || []).pop() || '';
    look = last.length >= 5 && !VB_PREP_IMAGE.some(([p]) => p === last) ? [last] : [];
  }
  const exprs = [];
  look.forEach((t) => (ix.phrases.get(t) || []).forEach((w) => {
    const core = vbCorePhrase(w.word);
    if (w.id === word.id || !w.meaning || shown.has(core)) return;
    shown.add(core);
    exprs.push(w);
  }));
  exprs.sort((a, b) => a.word.length - b.word.length);
  return { family, preps, exprs };
}

/** 같은 철자 항목의 뜻을 한데 모은다 (단어장에 두 번 나온 단어) */
export function vbNetMeanings(ix, bundle) {
  const key = vbNetKey(bundle.lead.word);
  const all = [...new Set(bundle.items.filter((w) => vbNetKey(w.word) === key).map((w) => String(w.meaning || '').trim()).filter(Boolean))];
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
const vbWord = { net: null, ix: null, ixLen: -1, ixRef: null, mode: 'home', unit: '', tab: 'base', prep: '', run: null, learn: null, grow: null, clock: null, inStudy: false, tapped: false, use: null, q: '', focus: null, stack: [] };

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
  if (was === 'old' && state.studySubMode === 'shadow') { state.studySubMode = 'card'; state.shadowListening = false; }
  if (was === 'use' || was === 'learn') vbUseStopListening();
  Object.assign(vbWord, vbWord.stack.pop());
  // 끝난 외우기·넓히기 화면으로 되돌아가지 않고 단원으로 간다
  while (['use', 'grow'].includes(was) && ['learn', 'grow'].includes(vbWord.mode) && vbWord.stack.length) Object.assign(vbWord, vbWord.stack.pop());
  vbNav.viewBack = true;
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
  render();
  return true;
}

/** 하단 '단어' 탭을 눌렀을 때. 보고 있던 탭을 다시 누르면 첫 화면으로 간다. */
function vbWordOnTab(again) {
  vbWord.tapped = true;
  if (again || vbWord.mode === 'old') { vbWord.mode = 'home'; vbWord.stack = []; vbWord.run = null; }
}

function vbWordOpenSet(unit, tab, no, redo) {
  const ix = vbWordIndex();
  const u = ix && vbUnitOf(ix, unit);
  if (!u) return false;
  const t = vbTabOf(u, tab);
  const set = vbSets(t.bundles)[no];
  if (!set) return false;
  const learned = vbWordLearned(ix);
  const passed = vbWordPassed(ix, learned);
  const fresh = set.filter((b) => !passed.has(b.key));
  const again = redo || !fresh.length;
  if (vbWord.mode === 'use' || vbWord.mode === 'grow') { vbUseStopListening(); vbWord.mode = 'learn'; while (vbWord.stack.length && ['learn', 'grow'].includes(vbWord.stack[vbWord.stack.length - 1].mode)) vbWord.stack.pop(); }
  if (vbWord.mode === 'home' || vbWord.mode === 'old') { vbWord.stack = [{ mode: 'home', unit: '', tab: 'base', prep: '' }]; Object.assign(vbWord, { mode: 'unit', unit: u.id, tab: t.tab }); }
  vbLearnOpen(again ? set : fresh, { unit: u.id, tab: t.tab, no, name: u.name }, again);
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

/** 카드의 '말해 보기': 지금 단어로 말하기 화면을 연다. 뒤로 가면 보던 카드로 온다. */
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
  if (!vbWord.inStudy && !vbWord.tapped && !restoring && vbWord.booted) { vbWord.mode = 'old'; vbWord.stack = []; }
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
const vbBackBtn = (label) => `<button type="button" class="vb-wh-back" data-wh="back"><span aria-hidden="true">‹</span> ${esc(label)}</button>`;

function vbRenderWordTab() {
  const ix = vbWordIndex();
  if (!ix || vbWord.mode === 'old') return (ix ? `<div class="vb-wh vb-wh-oldbar"><button type="button" class="vb-wh-back" data-wh="back"><span aria-hidden="true">‹</span> ${vbWord.stack.length && vbWord.stack[vbWord.stack.length - 1].mode === 'grow' ? '보던 단어로' : '단어장으로'}</button></div>` : '') + renderSingleWordScreen();
  const learned = vbWordLearned(ix);
  if (vbWord.mode === 'learn' && vbWord.learn) return vbRenderLearn(ix);
  if (vbWord.mode === 'grow' && vbWord.grow) return vbRenderGrow(ix);
  if (vbWord.mode === 'unit' && vbUnitOf(ix, vbWord.unit)) return vbRenderWordUnit(ix, learned);
  if (vbWord.mode === 'prep') return vbRenderPreps(ix);
  if (vbWord.mode === 'use' && vbWord.use) return vbRenderUse(ix, learned);
  return vbRenderWordHome(ix, learned);
}

function vbRenderWordHome(ix, learned) {
  const next = vbWordNext(ix, learned);
  const due = getFsrsDueWordIds().length;
  const hard = vbHardWords(ix);
  const won = vbHardWon();
  const passed = vbWordPassed(ix, learned);
  const begun = next ? next.set.filter((b) => !passed.has(b.key) && vbWordStep(ix, b.lead) > 0).length : 0;
  const fresh = next ? next.set.filter((b) => !passed.has(b.key)) : [];
  const topics = ix.units.filter((u) => u.group === 'topic');
  const base = topics.reduce((a, u) => { const t = vbTabOf(u, 'base'); return { all: a.all + t.bundles.length, done: a.done + vbDoneCount(t.bundles, learned) }; }, { all: 0, done: 0 });
  const row = (u) => {
    const t = u.tabs[0];
    const done = vbDoneCount(t.bundles, learned);
    return `<li><button type="button" data-wh="unit" data-unit="${esc(u.id)}">${u.group === 'topic' ? `<em>${u.id}</em>` : ''}<span><b>${esc(u.name)}</b>${u.hint ? `<small>${esc(u.hint)}</small>` : ''}${vbBar(done, t.bundles.length)}</span><i class="vb-wh-count">${done}<small>/${t.bundles.length}</small></i></button></li>`;
  };
  const groups = [...new Set(ix.units.map((u) => u.group))].filter((g) => g !== 'topic');
  return `
    <div class="vb-wh">
      <section class="vb-wh-hero">
        ${next ? `
        <p>${esc(next.unit.name)}${next.unit.hint ? `, ${esc(next.unit.hint)}` : ''}</p>
        <h2>${fresh.slice(0, 3).map((b) => esc(b.lead.word)).join(', ')}</h2>
        <p class="vb-wh-sub">${begun ? `훑어본 단어 ${begun}개는 떠올리기부터 이어 가요.` : `단어 ${fresh.length}개를 10초씩 훑고, 뜻과 영어를 차례로 떠올려요.`}</p>
        <button type="button" class="vb-wh-main" data-wh="next">${base.done || begun ? '이어서 외우기' : '외우기 시작'}</button>` : `<h2>단어장을 모두 배웠어요</h2><p class="vb-wh-sub">이제 복습할 때가 된 단어만 챙기면 됩니다.</p>`}
        ${due ? `<button type="button" class="vb-wh-second" data-wh="due">복습할 단어 ${vbNum(due)}개</button>` : ''}
      </section>
      ${hard.length || won ? `<section class="vb-wh-hard"><div><h3>정복할 단어${hard.length ? ` ${vbNum(hard.length)}개` : ''}</h3>
        <p>${hard.length >= VB_HARD_OPEN ? '두 번 막혔던 단어들이 모였어요. 하고 싶을 때 도전하세요.' : hard.length ? `막혔던 단어를 모으고 있어요. ${VB_HARD_OPEN - hard.length}개 더 모이면 도전할 수 있어요.` : '지금은 막힌 단어가 없어요.'}${won ? ` 지금까지 ${vbNum(won)}개를 정복했어요.` : ''} 이 목록은 나만 봐요.</p></div>
        ${hard.length >= VB_HARD_OPEN ? `<button type="button" class="vb-wh-second" data-wh="conquer">정복하러 가기</button>` : ''}</section>` : ''}
      <div class="vb-wh-search">
        <input id="vb-wh-q" type="search" autocomplete="off" placeholder="단어나 뜻 찾기" aria-label="단어나 뜻 찾기" />
        <div id="vb-wh-found" aria-live="polite"></div>
      </div>
      <section>
        <div class="vb-wh-head"><h3>주제별 단어</h3><span>기본 ${vbNum(base.all)}개 중 ${vbNum(base.done)}</span></div>
        <ol class="vb-wh-units">${topics.map(row).join('')}</ol>
      </section>
      <section>
        <div class="vb-wh-head"><h3>전치사별 표현</h3></div>
        <div class="vb-wh-preps">${VB_PREP_IMAGE.map(([p, img]) => `<button type="button" data-wh="prep" data-prep="${p}"><b>${p}</b><small>${esc(img)}</small></button>`).join('')}</div>
      </section>
      ${groups.map((g) => `<details class="vb-wh-group"><summary><b>${esc(g)}</b><span>${ix.units.filter((u) => u.group === g).length}개</span></summary><ol class="vb-wh-units">${ix.units.filter((u) => u.group === g).map(row).join('')}</ol></details>`).join('')}
      <button type="button" class="vb-wh-text" data-wh="old">전체 단어를 카드로 넘겨 보기</button>
    </div>`;
}

function vbRenderWordUnit(ix, learned) {
  const u = vbUnitOf(ix, vbWord.unit);
  const t = vbTabOf(u, vbWord.tab);
  const sets = vbSets(t.bundles);
  const passed = vbWordPassed(ix, learned);
  const firstOpen = sets.findIndex((s) => s.some((b) => !passed.has(b.key)));
  const about = { base: '단어장에 실린 핵심 단어', idiom: '함께 붙어 다니는 표현', deep: '같은 주제로 넓혀 주는 단어' }[t.tab];
  return `
    <div class="vb-wh">
      ${vbBackBtn('단어장')}
      <div class="vb-wh-title"><h2>${esc(u.name)}</h2>${u.hint ? `<p>${esc(u.hint)}</p>` : ''}</div>
      ${u.tabs.length > 1 ? `<div class="vb-wh-tabs" role="tablist" aria-label="단어 종류">${u.tabs.map((x) => `<button type="button" role="tab" aria-selected="${x === t}" class="${x === t ? 'on' : ''}" data-wh="tab" data-tab="${x.tab}">${x.label}<small>${x.bundles.length}</small></button>`).join('')}</div>` : ''}
      <p class="vb-wh-about">${about} ${vbNum(t.words)}개${t.bundles.length < t.words ? `, 모양만 바뀐 말을 묶으면 ${vbNum(t.bundles.length)}개예요` : ''}. 세 단계를 마친 단어부터 파생어와 전치사, 관용표현이 열려요.</p>
      <ol class="vb-wh-sets">
        ${sets.map((s, i) => {
          const done = vbDoneCount(s, learned);
          const open = vbOpenBundles(ix, s).length;
          return `<li><details${i === firstOpen ? ' open' : ''}>
            <summary><em>${i + 1}</em><b>${s.slice(0, 3).map((b) => esc(b.lead.word)).join(', ')}</b><span class="${done === s.length ? 'done' : ''}">${done === s.length ? '배움' : `${done}/${s.length}`}</span></summary>
            <div class="vb-wh-acts"><button type="button" class="vb-wh-main" data-wh="set" data-no="${i}">${s.every((b) => passed.has(b.key)) ? '다시 외우기' : done ? '이어서 외우기' : '외우기'}</button>${open ? `<button type="button" class="vb-wh-second" data-wh="growset" data-no="${i}">넓히기</button><button type="button" class="vb-wh-second" data-wh="use" data-no="${i}">써먹기</button>` : ''}</div>
            <ul>${s.map((b) => {
              const more = vbWordStep(ix, b.lead) < 4 ? [] : [...new Set(b.items.map((w) => w.word))].filter((x) => vbNetKey(x) !== vbNetKey(b.lead.word));
              return `<li class="${learned.has(b.key) ? 'done' : ''}"><button type="button" data-peek-word="${esc(b.lead.id)}" data-peek-kind="family"><b>${esc(b.lead.word)}</b><span>${esc(vbNetMeanings(ix, b).join(' / '))}</span>${more.length ? `<small>${more.map(esc).join(', ')}</small>` : ''}</button></li>`;
            }).join('')}</ul>
          </details></li>`;
        }).join('')}
      </ol>
      <button type="button" class="vb-wh-text" data-wh="test">원하면 시험으로 확인하기</button>
    </div>`;
}

const vbPrepMark = (p) => {
  const [a, b] = p.form.includes('~') ? p.form.split('~') : ['', ` ${p.form}`];
  return `${a ? `<mark>${esc(a.trim())}</mark> ` : ''}${esc(p.head)}${b.trim() ? ` <mark>${esc(b.trim())}</mark>` : ''}`;
};

/** 단어 하나에서 뻗는 연결망. part: 'form' 파생어·전치사만, 'expr' 표현만, 없으면 전부 */
function vbRenderWordNet(ix, w, part) {
  const n = vbNetOf(ix, w);
  const head = vbNetKey(w.word);
  const speak = (t) => `data-speak-word="${esc(t)}" data-speak-lang="en-US"`;
  const deep = (x) => (ix.isBook(x) ? '' : '<i class="vb-wn-deep">심화</i>');
  const first = n.exprs.slice(0, 4);
  const rest = n.exprs.slice(4, 16);
  const expr = (x) => `<li><button type="button" ${speak(x.word)}><b>${esc(x.word)}</b><span>${esc(x.meaning)}</span></button></li>`;
  const prepRows = n.preps.map((p) => `<li><button type="button" ${speak(p.text)}><b>${vbPrepMark(p)}</b><span>${esc(p.mean)}</span></button></li>`);
  if (part === 'form') first.length = 0;
  if (part === 'expr') { n.family.length = 0; prepRows.length = 0; }
  const parts = [
    n.family.length ? `<section><h3>모양이 바뀌면</h3><ul class="vb-wn-fam">${n.family.map((x) => `<li><button type="button" ${speak(x.word)}><b>${esc(x.word)}</b><i>${esc(vbNetInfo(ix, x).pos)}</i><span>${esc(x.meaning)}</span>${deep(x)}</button></li>`).join('')}</ul></section>` : '',
    prepRows.length ? `<section><h3>${n.preps.some((p) => p.head === head) || !head.includes(' ') ? '전치사가 붙으면' : '전치사'}</h3><ul>${prepRows.slice(0, 7).join('')}</ul>${prepRows.length > 7 ? `<details><summary>${prepRows.length - 7}개 더 보기</summary><ul>${prepRows.slice(7).join('')}</ul></details>` : ''}</section>` : '',
    first.length ? `<section><h3>이렇게 쓰여요</h3><ul>${first.map(expr).join('')}</ul>${rest.length ? `<details><summary>${rest.length}개 더 보기</summary><ul>${rest.map(expr).join('')}</ul></details>` : ''}</section>` : ''
  ].filter(Boolean);
  return parts.length ? `<div class="vb-wn">${parts.join('')}</div>` : '';
}

/** 예전 카드 화면(복습·약점 등)의 설명 맨 앞에 붙는 연결망 */
function vbWordNetSection(w) {
  const ix = vbWordIndex();
  if (!ix) return '';
  if (vbWordStep(ix, w) >= 4) return vbRenderWordNet(ix, w);
  return `<div class="vb-wn"><p>뜻을 보고 영어가 바로 나오면 파생어와 전치사, 관용표현이 열려요.</p><button type="button" class="vb-wh-text" data-wh="one" data-id="${esc(w.id)}">이 단어 세 단계 해 보기</button></div>`;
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
      <p class="vb-wh-about">${rows.length}개 표현이에요. 누르면 발음이 나와요.</p>
      <div class="vb-wn"><ul>${rows.map((r) => `<li><button type="button" data-speak-word="${esc(r.text)}" data-speak-lang="en-US"><b>${vbPrepMark(r)}</b><span>${esc(r.mean)}</span></button></li>`).join('')}</ul></div>
    </div>`;
}

// ---------------------------------------------------------------- 써먹기: 빈칸 추론 · 말하기 · 내 문장 (점수와 시간 제한 없음)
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
  if (!set.length) { showToast('먼저 세 단계를 마치면 써먹을 수 있어요.', 'info'); return; }
  vbWord.use = { tasks: vbUseTasks(ix, set), i: 0, value: '', checked: false, heard: null, peek: false, listening: false, tips: null, wrote: [], unit };
  vbWordGo('use');
}

function vbUseMove() {
  vbUseStopListening();
  Object.assign(vbWord.use, { i: vbWord.use.i + 1, value: '', checked: false, heard: null, peek: false, tips: null });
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
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || u.listening) return;
  if (typeof stopAllActiveMedia === 'function') stopAllActiveMedia();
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
  recog.onerror = (ev) => { if (mine() && ev.error !== 'aborted') showToast(ev.error === 'not-allowed' ? '마이크 사용을 허용하면 내 말을 글자로 보여 줄 수 있어요.' : '소리가 잘 안 들렸어요. 다시 말해 보세요.', 'info'); };
  recog.onend = () => { if (mine()) { u.recog = null; u.listening = false; if (vbWord.mode === mode) render(); } };
  u.recog = recog;
  u.listening = true;
  u.heard = null;
  try { recog.start(); } catch (err) { u.recog = null; u.listening = false; }
  render();
}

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
  if (!text) { showToast('한 문장만 써 보세요. 짧아도 괜찮아요.', 'info'); return; }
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
    return `<div class="vb-wh vb-wc"><div class="vb-wc-top">${vbBackBtn(u.unit)}</div>
      <div class="vb-wh-hero"><h2>오늘 배운 말을 내 것으로 써 봤어요</h2>${u.wrote.length ? '<p class="vb-wh-sub">내가 쓴 문장은 그 단어를 넓힐 때 다시 볼 수 있어요.</p>' : ''}</div>
      ${u.wrote.length ? `<ul class="vb-wh-again">${u.wrote.map((x) => `<li><button type="button" data-speak-word="${esc(x.text)}" data-speak-lang="en-US"><b>${esc(x.text)}</b></button></li>`).join('')}</ul>` : ''}
      <div class="vb-wh-acts">${next ? `<button type="button" class="vb-wh-second" data-wh="nextrun">다음 ${next.set.length}개 외우기</button>` : ''}<button type="button" class="vb-wh-second" data-wh="home">오늘은 여기까지</button></div></div>`;
  }
  const t = u.tasks[u.i];
  const canHear = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const right = t.kind === 'blank' && vbNetKey(u.value) === vbNetKey(t.answer);
  const title = { blank: '빈칸에 들어갈 말을 짐작해 보세요', say: u.heard || u.peek ? '소리 내어 말해 보세요' : '뜻만 보고 영어로 말해 보세요', write: '이 말로 내 이야기를 써 보세요' }[t.kind];
  const listen = (x) => `<button type="button" class="vb-use-listen" data-speak-word="${esc(x)}" data-speak-lang="en-US" aria-label="${esc(x)} 듣기"><i data-lucide="volume-2" class="w-5 h-5"></i><span>들어 보기</span></button>`;
  let body = '';
  let main = '';
  if (t.kind === 'blank') {
    body = `<p class="vb-use-mean">${esc(t.mean)}</p>
      <p class="vb-use-line">${esc(t.before)}<span class="${u.checked ? (right ? 'ok' : 'no') : ''}">${u.checked ? esc(t.answer) : t.hint ? esc(t.hint) : '____'}</span>${esc(t.after)}</p>
      ${u.checked ? `<p class="vb-use-fb ${right ? 'ok' : 'no'}">${right ? '맞아요. 이대로 통째로 기억해 두세요.' : u.value.trim() ? `'${esc(u.value.trim())}' 대신 '${esc(t.answer)}'라고 써요.` : `'${esc(t.answer)}'가 들어가요.`}</p>${listen(t.full)}`
    : `<input id="vb-use-in" type="text" value="${esc(u.value)}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="빈칸에 들어갈 말" placeholder="영어로 써 보세요" />`}`;
    main = u.checked ? '' : '<button type="button" class="vb-wh-main" data-wh="usecheck">맞춰 보기</button>';
  } else if (t.kind === 'say') {
    // 영어를 보고 읽으면 소리만 남고 뜻이 안 남는다. 뜻을 먼저 보여 주고, 막힐 때만 영어를 연다.
    const hidden = !u.heard && !u.peek;
    body = hidden ? `<p class="vb-use-line">${esc(t.mean)}</p><p class="vb-use-mean">${esc(t.text.split(' ').map((x) => (x.length > 3 ? vbBlankOf(x) : '__')).join(' '))}</p><button type="button" class="vb-use-listen" data-wh="usepeek" data-speak-word="${esc(t.text)}" data-speak-lang="en-US"><i data-lucide="volume-2" class="w-5 h-5"></i><span>먼저 듣고 따라 하기</span></button>` : `<p class="vb-use-line">${u.heard ? u.heard.map((x) => `<span class="${x.hit ? 'ok' : 'plain'}">${esc(x.text)}</span>`).join(' ') : esc(t.text)}</p><p class="vb-use-mean">${esc(t.mean)}</p>${listen(t.text)}
      ${u.heard ? `<p class="vb-use-fb">${u.heard.every((x) => x.hit) ? '또렷하게 들렸어요.' : `이렇게 들렸어요: ${esc(u.said)}`}</p>` : ''}
      ${u.peek && !u.heard ? '<button type="button" class="vb-use-listen" data-wh="usehide"><span>이제 가리고 뜻만 보기</span></button>' : ''}`;
    body += `${canHear ? '' : '<p class="vb-wh-about">이 브라우저는 말을 글자로 바꾸지 못해요. 듣고 따라 말한 뒤 넘어가세요.</p>'}`;
    main = canHear ? `<button type="button" class="${u.heard ? 'vb-wh-second' : 'vb-wh-main'}" data-wh="uselisten" ${u.listening ? 'disabled' : ''}>${u.listening ? '듣고 있어요' : u.heard ? '다시 말하기' : '말하기'}</button>` : '';
  } else {
    body = `<p class="vb-use-line">${esc(t.word.word)}</p><p class="vb-use-mean">${esc(t.mean)}</p>${vbNetKey(t.hint) !== vbNetKey(t.word.word) ? `<p class="vb-wh-about">이렇게 써도 좋아요: <b>${esc(t.hint)}</b></p>` : ''}
      <textarea id="vb-use-in" rows="3" autocomplete="off" aria-label="내 문장" placeholder="내 일이나 하루에 있었던 일로 한 문장">${esc(u.value)}</textarea>
      ${u.checked ? `<p class="vb-use-fb">${u.tips && u.tips.length ? '저장했어요. 이런 곳을 다듬으면 더 자연스러워요.' : '저장했어요. 이 단어를 넓힐 때 다시 볼 수 있어요.'}</p>${u.tips && u.tips.length ? `<ul class="vb-use-tips">${u.tips.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}` : ''}`;
    main = `<button type="button" class="${u.checked ? 'vb-wh-second' : 'vb-wh-main'}" data-wh="usecheck">${u.checked ? '고친 문장 저장' : '내 문장 저장'}</button>`;
  }
  const passed = t.kind === 'say' ? Boolean(u.heard) || !canHear : u.checked;
  return `
    <div class="vb-wh vb-wc vb-use">
      <div class="vb-wc-top">${vbBackBtn(u.unit)}<span>${u.i + 1} / ${u.tasks.length}</span></div>
      <div class="vb-wc-steps" aria-hidden="true">${u.tasks.map((x, i) => `<i class="${i < u.i ? 'done' : i === u.i ? 'on' : ''}"></i>`).join('')}</div>
      <h2>${title}</h2>
      ${body}
      <div class="vb-wh-acts">${main}<button type="button" class="${passed ? 'vb-wh-main' : 'vb-wh-second'}" data-wh="usenext">${passed ? '다음' : '넘어가기'}</button></div>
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
  else if (act === 'conquer') vbLearnOpen(vbHardWords(ix).slice(0, VB_SET_SIZE), { name: '단어장' }, false, true);
  else if (act === 'one') { const w = ix.byId.get(btn.getAttribute('data-id')); if (w) vbLearnOpen([{ key: w.id, lead: w, items: ix.byKey.get(vbNetKey(w.word)) || [w] }], { name: '보던 단어로' }); }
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
  else if (act === 'usenext') vbUseMove();
  else if (act === 'due' || act === 'old') {
    state.studyListIds = act === 'due' ? getFsrsDueWordIds() : state.words.map((w) => w.id);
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
    ? `<ul class="vb-wh-again">${hits.slice(0, 12).map(([, , w]) => `<li><button type="button" data-peek-word="${esc(w.id)}" data-peek-kind="family"><b>${esc(w.word)}</b><span>${esc(w.meaning)}</span></button></li>`).join('')}</ul>${hits.length > 12 ? `<p class="vb-wh-about">${vbNum(hits.length - 12)}개가 더 있어요. 조금 더 적어 보세요.</p>` : ''}`
    : '<p class="vb-wh-about">찾는 단어가 없어요. 철자를 확인해 보세요.</p>';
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
