// shared/*.mjs, shared/*.css (단일 원본) → tutor/student index.html 의 마커 구간으로 주입
// 사용: node scripts/sync-shared.mjs        (주입)
//       node scripts/sync-shared.mjs --check (불일치 시 exit 1)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
// 순서 = 주입 순서. 뒤 모듈은 앞 모듈의 함수를 그대로 쓴다 (import 줄은 지워짐).
export const MODULES = ['vocab-forms', 'korean-text', 'fsrs-engine', 'grammar-engine', 'grammar-ui', 'study-plan', 'today-ui', 'report-ui', 'nav-ui', 'social-auth', 'login-role', 'responsive-ui', 'live-room', 'voice-files', 'exam-mask', 'pron-ui', 'writing-feedback', 'legal-content', 'legal-ui'];
export const CSS_MODULES = ['base-ui', 'grammar-ui', 'today-ui', 'report-ui', 'nav-ui', 'social-auth', 'responsive-ui', 'pron-ui', 'legal-ui'];
// v11.8: shared/ 의 데이터 팩(단일 원본) → tutor/data·student/data 로 복사해 두 앱과 dist 가 같은 파일을 쓰게 한다.
export const DATA_FILES = ['toeic-122p-pack.json', 'word-net.json', 'lc-pack.json'];
const DATA_TARGETS = ['tutor/data', 'student/data'];
const DATA_ONLY = { 'word-net.json': ['student/data'], 'lc-pack.json': ['student/data'] }; // 학생 단어 탭, 듣기 탭 전용
// v11.6: 앱 두 개 + 통합 로그인 루트(index.html). 루트는 로그인·약관 동의에 필요한 모듈만 받는다.
const TARGETS = [
  { file: 'tutor/index.html', modules: MODULES, cssModules: CSS_MODULES },
  { file: 'student/index.html', modules: [...MODULES, 'soft-ui', 'word-home', 'word-learn', 'listen'], cssModules: [...CSS_MODULES, 'word-home', 'listen', 'soft-ui'] },
  { file: 'index.html', modules: ['social-auth', 'login-role', 'legal-content', 'legal-ui'], cssModules: ['social-auth', 'legal-ui', 'soft-ui'] }
];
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

// 발음 채점기는 화면과 따로 도는 작업자(media/pron/worker.js)가 불러 쓴다. 원본은 shared/pron-engine.mjs
export const WORKER_COPY = ['shared/pron-engine.mjs', 'media/pron/pron-engine.js'];

let drift = 0;
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  // v11.8: 데이터 팩 동기화 (shared/<file> → tutor/data/<file>, student/data/<file>)
  for (const file of DATA_FILES) {
    const srcFile = path.join(root, 'shared', file);
    if (!fs.existsSync(srcFile)) throw new Error(`missing shared data pack: shared/${file}`);
    const srcBuf = fs.readFileSync(srcFile);
    for (const dir of DATA_ONLY[file] || DATA_TARGETS) {
      const dstRel = `${dir}/${file}`;
      const dstFile = path.join(root, dstRel);
      if (!fs.existsSync(dstFile) || !fs.readFileSync(dstFile).equals(srcBuf)) {
        drift += 1;
        if (check) console.error(`DRIFT: ${dstRel} <- shared/${file}`);
        else {
          fs.mkdirSync(path.dirname(dstFile), { recursive: true });
          fs.writeFileSync(dstFile, srcBuf);
        }
      }
    }
  }
  {
    const [from, to] = WORKER_COPY.map((f) => path.join(root, f));
    const src = fs.readFileSync(from);
    if (!fs.existsSync(to) || !fs.readFileSync(to).equals(src)) {
      drift += 1;
      if (check) console.error(`DRIFT: ${WORKER_COPY[1]} <- ${WORKER_COPY[0]}`);
      else fs.writeFileSync(to, src);
    }
  }
  for (const target of TARGETS) {
    const rel = target.file;
    const file = path.join(root, rel);
    const before = fs.readFileSync(file, 'utf8');
    let html = before;
    for (const mod of target.modules) {
      const inline = toInlineSource(fs.readFileSync(path.join(root, 'shared', `${mod}.mjs`), 'utf8'));
      html = inject(html, rel, `    /* @vb-shared:${mod}:begin */`, `    /* @vb-shared:${mod}:end */`, inline);
    }
    for (const mod of target.cssModules) {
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
  console.log(check ? 'shared modules in sync' : `synced ${MODULES.length} module(s) + ${CSS_MODULES.length} stylesheet(s) + ${DATA_FILES.length} data pack(s) into ${TARGETS.length} app(s)`);
}
