// 앱의 단어와 문법 문항 전체로 시험 문항을 만들어 { items, masked } 를 한 줄씩 내보낸다. (exam_answer_keys.sh 전용)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { vbBuildClozeItem, vbIsSpellable } from '../../shared/vocab-forms.mjs';
import { GRAMMAR_UNITS, buildGrammarExamItems } from '../../shared/grammar-engine.mjs';
import { vbMaskExamItems } from '../../shared/exam-mask.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

export function appWords() {
  const html = read('student/index.html');
  const s = html.indexOf('const EXTRA_VOCAB_COMPACT = ');
  const e = html.indexOf('\n', s);
  const rows = vm.runInNewContext(`${html.slice(s, e).replace('const EXTRA_VOCAB_COMPACT =', '(').replace(/;\s*$/, '')})`);
  const pos = ['명사 (n.)', '동사 (v.)', '형용사 (adj.)', '부사 (adv.)'];
  const base = rows.map((r, i) => r && { id: `wx-${i + 1}`, word: r[0], ipa: r[1] || '', pos: pos[r[2]] || pos[0], category: String(r[3]), meaning: r[5] || '', grammar: r[7] || '', exampleEn: r[8] || '', exampleKo: r[9] || '', synonyms: [] }).filter(Boolean);
  const pack = JSON.parse(read('shared/toeic-122p-pack.json')).words.map((w) => ({ synonyms: [], ipa: '', grammar: '', exampleEn: '', exampleKo: '', ...w }));
  return [...base, ...pack];
}

export function* examCases() {
  const words = appWords();
  const pool = words.slice(0, 400);
  let seed = 7;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const item = (w, n, qType, options, acceptableAnswers) => ({ itemId: `item-${n}-${w.id}`, wordId: w.id, qType, options, acceptableAnswers, word: w.word, meaning: w.meaning, ipa: w.ipa, pos: w.pos, exampleEn: w.exampleEn, exampleKo: w.exampleKo, grammar: w.grammar });
  for (const w of words) {
    const items = ['meaning', 'listening'].map((t, i) => item(w, i + 1, t, [w.meaning, '다른 뜻'], [w.meaning]));
    items.push(item(w, 3, 'paraphrase', ['one', 'two'], ['one']));
    const cloze = vbBuildClozeItem(w, pool, { random });
    if (cloze) items.push(item(w, 4, 'collocation', cloze.options, [cloze.answer]));
    if (vbIsSpellable(w.word)) items.push(item(w, 5, 'spelling', [], [w.word.trim()]));
    yield items;
  }
  yield buildGrammarExamItems(GRAMMAR_UNITS.flatMap((u) => u.drills.map((_, i) => `${u.id}:${i}`)).slice(0, 200), 'seed');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const items of examCases()) process.stdout.write(`${JSON.stringify({ items, masked: vbMaskExamItems(items) })}\n`);
}
