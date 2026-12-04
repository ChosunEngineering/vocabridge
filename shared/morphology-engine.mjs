// VocaBridge V2 Shared Module: Morphology & Levenshtein Confusable Engine
const PREFIXES = [
  ['counter', '반대·대응'], ['inter', '사이·상호'], ['trans', '가로질러·변화'],
  ['super', '초월·위'], ['under', '아래·부족'], ['pre', '미리·앞'], ['pro', '앞으로·찬성'],
  ['sub', '아래·하위'], ['dis', '분리·부정'], ['con', '함께·완전히'], ['com', '함께·완전히'],
  ['re', '다시·뒤로'], ['de', '아래로·제거'], ['ex', '밖으로'], ['in', '안으로·부정'], ['un', '부정·반대']
];
const SUFFIXES = [
  ['ation', '명사화 (행위·상태)'], ['tion', '명사화 (행위·결과)'], ['ment', '명사화 (수단·결과)'],
  ['ance', '명사화 (상태·성질)'], ['ence', '명사화 (상태·성질)'], ['able', '형용사 (~할 수 있는)'],
  ['ible', '형용사 (~할 수 있는)'], ['ive', '형용사 (~의 성향)'], ['ous', '형용사 (~이 많은)'],
  ['ity', '명사화 (성질·상태)'], ['al', '형용사/명사 (~의)'], ['ly', '부사화 (~하게)']
];

export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function analyzeMorphology(word) {
  const clean = (word || '').trim().toLowerCase();
  if (!clean || clean.includes(' ')) return null;
  let rem = clean;
  let prefix = null, suffix = null;
  for (const [p, meaning] of PREFIXES) {
    if (rem.startsWith(p) && rem.length - p.length >= 3) {
      prefix = { part: p + '-', meaning };
      rem = rem.slice(p.length);
      break;
    }
  }
  for (const [sf, meaning] of SUFFIXES) {
    if (rem.endsWith(sf) && rem.length - sf.length >= 3) {
      suffix = { part: '-' + sf, meaning };
      rem = rem.slice(0, rem.length - sf.length);
      break;
    }
  }
  return { prefix, root: { part: rem, meaning: '핵심 어간' }, suffix };
}

export function findConfusables(targetWordObj, wordsPool, limit = 4) {
  const wLow = (targetWordObj.word || '').toLowerCase();
  if (wLow.length < 4) return [];
  const res = [];
  for (const cand of wordsPool) {
    const cLow = (cand.word || '').toLowerCase();
    if (cand.id === targetWordObj.id || cLow === wLow || cLow.length < 4) continue;
    if (cLow.startsWith(wLow) || wLow.startsWith(cLow)) continue;
    const d = levenshtein(wLow, cLow);
    if (d <= 2) res.push({ wordObj: cand, dist: d });
  }
  return res.sort((a, b) => a.dist - b.dist).slice(0, limit).map(x => x.wordObj);
}
