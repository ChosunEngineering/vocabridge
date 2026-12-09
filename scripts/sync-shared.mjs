// shared/*.mjs, shared/*.css (단일 원본) → tutor/student index.html 의 마커 구간으로 주입
// 사용: node scripts/sync-shared.mjs        (주입)
//       node scripts/sync-shared.mjs --check (불일치 시 exit 1)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
// 순서 = 주입 순서. 뒤 모듈은 앞 모듈의 함수를 그대로 쓴다 (import 줄은 지워짐).
export const MODULES = ['vocab-forms', 'korean-text', 'fsrs-engine', 'grammar-engine', 'grammar-ui', 'study-plan', 'today-ui', 'report-ui', 'nav-ui', 'social-auth', 'responsive-ui', 'live-room', 'writing-feedback', 'legal-content', 'legal-ui'];
export const CSS_MODULES = ['grammar-ui', 'today-ui', 'report-ui', 'nav-ui', 'social-auth', 'responsive-ui', 'legal-ui'];
const TARGETS = ['tutor/index.html', 'student/index.html'];
const check = process.argv.includes('--check');

export function toInlineSource(src) {
  return src
    .split('\n')
    .filter((l) => !/^import .* from '\.\/[\w-]+\.mjs';$/.test(l))
    .map((l) => l.replace(/^export (const|function|let|async function) /, '$1 '))
    .map((l) => (l.length ? '    ' + l : l))
    .join('\n')
    .trimEnd();
}

export function toInlineCss(src) {
  return src.split('\n').map((l) => (l.length ? '    ' + l : l)).join('\n').trimEnd();
}

function inject(html, rel, begin, end, inline) {
  const b = html.indexOf(begin);
  const e = html.indexOf(end);
  if (b < 0 || e < b) throw new Error(`${rel}: marker ${begin.trim()} not found`);
  return html.slice(0, b) + begin + '\n' + inline + '\n' + html.slice(e);
}

let drift = 0;
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  for (const rel of TARGETS) {
    const file = path.join(root, rel);
    const before = fs.readFileSync(file, 'utf8');
    let html = before;
    for (const mod of MODULES) {
      const inline = toInlineSource(fs.readFileSync(path.join(root, 'shared', `${mod}.mjs`), 'utf8'));
      html = inject(html, rel, `    /* @vb-shared:${mod}:begin */`, `    /* @vb-shared:${mod}:end */`, inline);
    }
    for (const mod of CSS_MODULES) {
      const inline = toInlineCss(fs.readFileSync(path.join(root, 'shared', `${mod}.css`), 'utf8'));
      html = inject(html, rel, `    /* @vb-shared-css:${mod}:begin */`, `    /* @vb-shared-css:${mod}:end */`, inline);
    }
    if (html !== before) {
      drift += 1;
      if (check) console.error(`DRIFT: ${rel} <- shared/`);
      else fs.writeFileSync(file, html);
    }
  }
  if (check && drift) process.exit(1);
  console.log(check ? 'shared modules in sync' : `synced ${MODULES.length} module(s) + ${CSS_MODULES.length} stylesheet(s) into ${TARGETS.length} app(s)`);
}
