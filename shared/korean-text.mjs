// =========================================================================
// VocaBridge v11.5 — 한국어 조사 자동 선택 (와/과 · 을/를 · 은/는 · 이/가)
//  - '김토익와(과)', "'comply'을(를)" 처럼 두 형태를 같이 쓰면 읽기 나쁘다.
//  - 앞말의 마지막 글자에 받침이 있는지로 하나만 고른다.
//  - 영단어·숫자로 끝나면 읽는 소리를 기준으로 판단한다. (comply → 컴플라이, 받침 없음)
// 순수 함수만 둔다. (tests/unit/v115_study_loop.test.mjs)
// =========================================================================

// 숫자를 한국어로 읽었을 때의 끝소리 (0 영, 1 일, 2 이, 3 삼, 4 사, 5 오, 6 육, 7 칠, 8 팔, 9 구)
const VB_JOSA_DIGIT_BATCHIM = { 0: true, 1: true, 2: false, 3: true, 4: false, 5: false, 6: true, 7: true, 8: true, 9: false };

// 영단어 끝 글자의 대표 발음에 받침이 있는지 (all → 올, 받침 있음 / comply → 플라이, 받침 없음)
const VB_JOSA_LATIN_BATCHIM = {
  a: false, b: true, c: true, d: true, e: false, f: true, g: true, h: false, i: false, j: false,
  k: true, l: true, m: true, n: true, o: false, p: true, q: false, r: true, s: true, t: true,
  u: false, v: true, w: false, x: true, y: false, z: true
};

/** 앞말의 마지막 소리에 받침이 있는지 판단한다. */
export function vbHasFinalConsonant(word) {
  const s = String(word == null ? '' : word).trim();
  if (!s) return false;
  const last = s[s.length - 1];
  if (/[0-9]/.test(last)) return !!VB_JOSA_DIGIT_BATCHIM[last];
  if (/[a-zA-Z]/.test(last)) return !!VB_JOSA_LATIN_BATCHIM[last.toLowerCase()];
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return false;
  return (code % 28) !== 0;
}

/**
 * 받침 여부에 맞는 조사를 고른다.
 * @param {string} word 앞말
 * @param {string} withFinal 받침 있을 때 (예: '과')
 * @param {string} withoutFinal 받침 없을 때 (예: '와')
 */
export function vbJosa(word, withFinal, withoutFinal) {
  return vbHasFinalConsonant(word) ? withFinal : withoutFinal;
}

/** '와/과' */
export function vbJosaWa(word) { return vbJosa(word, '과', '와'); }
/** '을/를' */
export function vbJosaEul(word) { return vbJosa(word, '을', '를'); }
/** '은/는' */
export function vbJosaEun(word) { return vbJosa(word, '은', '는'); }
/** '이/가' */
export function vbJosaI(word) { return vbJosa(word, '이', '가'); }
/** '으로/로' — ㄹ 받침은 '로'를 쓴다. */
export function vbJosaRo(word) {
  const s = String(word == null ? '' : word).trim();
  const last = s[s.length - 1] || '';
  const code = last.charCodeAt(0) - 0xac00;
  const jong = code >= 0 && code <= 11171 ? code % 28 : 0;
  if (jong === 0 || jong === 8) return '로';
  if (/[a-zA-Z0-9]/.test(last)) return vbHasFinalConsonant(last) ? '으로' : '로';
  return '으로';
}

/** 'OO와(과)' 처럼 쓰던 자리를 한 형태로 바꾼다. (테스트·마이그레이션 도우미) */
export function vbJosaFix(text) {
  const src = String(text || '');
  const pairs = [
    ['와\\(과\\)', vbJosaWa],
    ['을\\(를\\)', vbJosaEul],
    ['은\\(는\\)', vbJosaEun],
    ['이\\(가\\)', vbJosaI]
  ];
  let out = src;
  for (const [pat, fn] of pairs) {
    out = out.replace(new RegExp(`${pat}`, 'g'), (m, offset) => {
      // 바로 앞 글자가 따옴표·공백이면 그 앞의 실제 낱말을 기준으로 조사를 고른다.
      let i = offset - 1;
      while (i >= 0 && /[\s'"”’‘“()\[\]]/.test(out[i])) i -= 1;
      if (i < 0) return m;
      const word = out[i];
      return fn(word);
    });
  }
  return out;
}
