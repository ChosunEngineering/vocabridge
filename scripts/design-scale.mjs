// 화면 기준값(단일 원본). 설명과 근거: docs/design-standard.md
// 검사: node scripts/design-scale.mjs        기준 밖 값이 있으면 목록을 보이고 끝난다
// 맞춤: node scripts/design-scale.mjs --fix   가장 가까운 기준값으로 바꾼다
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

export const SCALE = {
  font: [13, 15, 17, 22, 28, 40],
  weight: [400, 600, 700],
  line: [1, 1.3, 1.5],
  radius: [8, 12, 16, 999],
  space: [1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64],
  control: [44, 52, 64]
};

// 회색·파랑·초록·빨강을 역할 하나에 값 하나로 모은다. 밝은 화면 기준.
const ROLE = {
  '#17191E': ['#0F172A', '#1E293B', '#111827', '#0D0E11', '#2B2F36', '#282C33', '#1E222A', '#2D3542', '#22252B'],
  '#3E434D': ['#334155', '#475569', '#535965', '#4B525E', '#596170', '#333A46', '#374151', '#4B5563'],
  '#5F6672': ['#64748B', '#6F7581', '#8A909B', '#9CA2AC', '#94A3B8', '#828996', '#A7AEBD', '#B4BAC4', '#A0A5AF', '#6B7280', '#9CA3AF'],
  '#CED2D8': ['#CBD5E1', '#D1D5DB', '#C9CDD3', '#D5D9DF'],
  '#E4E6EA': ['#E2E8F0', '#E7E9EC', '#DFE2E6', '#E4E7EC', '#E3E6EC', '#E5E7EB', '#E6E9EE'],
  '#F0F1F3': ['#F1F5F9', '#F2F3F5', '#F3F4F6', '#F1F2F4', '#F5F6F8', '#F4F5F7', '#F7F8F9', '#F8FAFC', '#F9FAFB', '#EEF0F3'],
  '#E9EEFB': ['#EEF2FB', '#F1F4FE', '#F3F6FC', '#E2E8FC', '#EEF2FF', '#E0E7FF', '#EFF3FE'],
  '#2947A3': ['#244293', '#253C83', '#213468'],
  '#EEF7F2': ['#ECFDF5', '#D8EEE2', '#D1FAE5', '#F0FDF4'],
  '#227A54': ['#10B981', '#059669', '#2F9266', '#065F46', '#047857', '#1C6345', '#16A34A'],
  '#FDF2F1': ['#FEF2F2', '#FBE2DF', '#FEE2E2', '#FFF1F2'],
  '#C23D32': ['#D94F43', '#EF4444', '#DC2626', '#A23229', '#B91C1C', '#E11D48']
};
const TO = {};
for (const [k, v] of Object.entries(ROLE)) for (const c of v) TO[c] = k;

const near = (list, v) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) || (Math.abs(b - v) === Math.abs(a - v) && b > a) ? b : a));
const font = (v) => (v <= 13.6 ? 13 : v <= 16 ? 15 : v <= 19 ? 17 : v <= 24 ? 22 : v <= 32 ? 28 : 40);
const weight = (v) => (v <= 500 ? 400 : v <= 700 ? 600 : 700);
const line = (v) => (v <= 1.15 ? 1 : v <= 1.42 ? 1.3 : 1.5);
const radius = (v) => (v === 0 ? 0 : v <= 9 ? 8 : v <= 14 ? 12 : v <= 32 ? 16 : 999);
const px = (s, f) => s.replace(/(-?\d*\.?\d+)px/g, (m, n) => { const v = +n; const r = f(Math.abs(v)); return r === 0 ? '0' : `${v < 0 ? -r : r}px`; });
const space = (v) => (v === 0 ? 0 : v > 72 ? v : near(SCALE.space, v));
const CONTROL = /(button|btn|input|select|textarea|summary|reveal|rate|-opt|-tab|-icon|undo|-next|-mrev|-review|-sidebtn|-word|-chip|choice|-link|-act|-row\b)[^\s>+~]*$/i;

export function snapDecl(decl, selector) {
  const p = decl.prop.toLowerCase();
  let v = decl.value;
  if (/gradient|calc\(|env\(|url\(/.test(v) && !/^(background|color)/.test(p)) {
    if (!/^(padding|margin)/.test(p)) return v;
    return v;
  }
  const dark = /\.dark\b/.test(selector);
  const soft = /vb-soft/.test(selector);
  if (p === 'font-size') {
    const c = v.match(/^clamp\(([\d.]+)px,.*?,\s*([\d.]+)px\)/);
    if (c) return `${font(+c[2])}px`;
    v = v.replace(/^(\d*\.?\d+)rem\b/, (m, n) => `${+n * 16}px`);
    return px(v, font);
  }
  if (p === 'font-weight') return v.replace(/\d{3}/, (n) => weight(+n));
  if (p === 'line-height') return /^\d*\.?\d+$/.test(v) ? String(line(+v)) : v;
  if (p === 'letter-spacing') return /^-?\d*\.?\d+em$/.test(v) ? (parseFloat(v) < -0.019 ? '-.02em' : parseFloat(v) < 0 ? '-.01em' : '0') : v;
  if (/radius$/.test(p)) return px(v, radius);
  if (/^(padding|margin|gap|row-gap|column-gap)/.test(p)) return px(v, space);
  if (/^(min-)?height$/.test(p) && /^\d+px$/.test(v)) {
    const n = parseInt(v, 10);
    if (n >= 28 && n <= 72 && !/textarea/.test(selector) && selector.split(',').every((s) => CONTROL.test(s.trim()))) return `${n <= 48 ? 44 : n <= 56 ? 52 : 64}px`;
  }
  if (!soft && !dark && /^(color|background|background-color|border.*|box-shadow|outline|fill|stroke)$/.test(p)) {
    return v.replace(/#[0-9a-f]{6}\b/gi, (m) => TO[m.toUpperCase()] || m);
  }
  return v;
}

export function eachDecl(css, fn) {
  const root = postcss.parse(css);
  root.walkDecls((d) => {
    let sel = ''; let night = false;
    for (let n = d.parent; n && n.type !== 'root'; n = n.parent) {
      if (n.type === 'atrule' && n.name === 'media' && /print/.test(n.params)) return;
      if (n.type === 'atrule' && n.name === 'page') return;
      if (n.type === 'atrule' && n.name === 'media' && /prefers-color-scheme:\s*dark/.test(n.params)) night = true;
      if (n.type === 'rule' && !sel) sel = n.selector;
    }
    if (/print/i.test(sel)) return;
    fn(d, night ? `.dark ${sel}` : sel);
  });
  return root;
}

// 화면을 그리는 코드 안의 style="…" 과 Tailwind 임의 값(text-[11px] 등)도 같은 기준을 따른다.
const TEXT = { 13: 'text-xs', 15: 'text-sm', 17: 'text-base', 22: 'text-xl', 28: 'text-3xl', 40: 'text-4xl' };
const ROUND = { 0: 'rounded-none', 8: 'rounded-lg', 12: 'rounded-xl', 16: 'rounded-2xl', 999: 'rounded-full' };
export function fixMarkup(src) {
  let n = 0;
  const hit = (a, b) => { if (a !== b) n += 1; return b; };
  let out = src
    .replace(/\btext-\[([\d.]+)px\]/g, (m, v) => hit(m, TEXT[font(+v)]))
    .replace(/\brounded-\[([\d.]+)px\]/g, (m, v) => hit(m, ROUND[radius(+v)]));
  out = out.replace(/style="([^"\n]*)"/g, (m, body) => {
    const next = body.replace(/(^|[;}{'`\s])([a-z-]+)(\s*:\s*)([^;"'`$}{]+)/g, (d, pre, prop, colon, val) => {
      if (!/^(font|line-h|letter|border|padding|margin|gap|row-gap|column-gap|color|background|height|min-height)/.test(prop)) return d;
      if (/\d(pt|mm|cm)\b/.test(val)) return d;
      const w = snapDecl({ prop, value: val.trim() }, /height/.test(prop) && !/width\s*:\s*\d/.test(body) ? 'button' : '');
      return pre + prop + colon + hit(val.trim(), w);
    });
    return `style="${next}"`;
  });
  return { out, n };
}
export const MARKUP_FILES = ['grammar-ui', 'today-ui', 'report-ui', 'nav-ui', 'social-auth', 'responsive-ui', 'live-room', 'pron-ui', 'writing-feedback', 'legal-ui', 'vocab-forms', 'study-plan', 'word-home', 'word-learn', 'soft-ui'].map((n) => `shared/${n}.mjs`);

export const CSS_FILES = ['base-ui', 'grammar-ui', 'today-ui', 'report-ui', 'nav-ui', 'social-auth', 'responsive-ui', 'pron-ui', 'legal-ui', 'word-home', 'soft-ui'].map((n) => `shared/${n}.css`);
export const HTML_FILES = ['student/index.html', 'tutor/index.html', 'index.html'];

export function styleBlock(html) {
  const m = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].sort((a, b) => b[1].length - a[1].length)[0];
  return { start: m.index + 7, css: m[1] };
}

export function check(css, file) {
  const bad = [];
  eachDecl(css, (d, sel) => {
    const want = snapDecl(d, sel);
    if (want !== d.value) bad.push(`${file}  ${sel.replace(/\s+/g, ' ').slice(0, 60)} { ${d.prop}: ${d.value} }  기준 ${want}`);
  });
  return bad;
}

export const fixCss = (css) => eachDecl(css, (d, sel) => { const w = snapDecl(d, sel); if (w !== d.value) d.value = w; }).toString();

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const fix = process.argv.includes('--fix');
  let bad = [];
  for (const f of [...CSS_FILES, ...HTML_FILES]) {
    const src = fs.readFileSync(f, 'utf8');
    const s = f.endsWith('.html') ? styleBlock(src) : { start: 0, css: src };
    bad = bad.concat(check(s.css, f));
    if (fix) fs.writeFileSync(f, src.slice(0, s.start) + fixCss(s.css) + src.slice(s.start + s.css.length));
  }
  let marks = 0;
  for (const f of [...MARKUP_FILES, ...HTML_FILES]) {
    const src = fs.readFileSync(f, 'utf8');
    const r = fixMarkup(src);
    if (r.n) { marks += r.n; bad.push(`${f}  화면 코드 안의 값 ${r.n}개`); if (fix) fs.writeFileSync(f, r.out); }
  }
  if (!fix) { console.log(bad.join('\n')); console.log(`기준 밖 값 ${bad.length}개`); process.exit(bad.length ? 1 : 0); }
  console.log(`${bad.length}개를 기준값으로 바꿈`);
}
