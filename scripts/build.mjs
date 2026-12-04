// VocaBridge production build → dist/
//  v8: Tailwind CSS를 미리 컴파일해 HTML 안에 넣는다. (cdn.tailwindcss.com 런타임 스크립트는 개발용이라 배포본에서 뺀다)
//      tailwindcss(devDependency)가 없으면 빌드를 멈춘다. 급할 때만 --allow-cdn 으로 CDN 그대로 내보낸다.
// usage: npm run build            (= sync-shared --check && node scripts/build.mjs)
//        node scripts/build.mjs --allow-cdn
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const root = process.cwd();
const dist = path.join(root, 'dist');
const require = createRequire(import.meta.url);
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const allowCdn = process.argv.includes('--allow-cdn');

const CDN_SCRIPT_RE = /[ \t]*<script src="https:\/\/cdn\.tailwindcss\.com[^"]*"><\/script>\r?\n?/;
const CONFIG_SCRIPT_RE = /<script>tailwind\.config\s*=\s*(\{[\s\S]*?\});<\/script>/;

function tailwindCli() {
  try {
    return require.resolve('tailwindcss/lib/cli.js', { paths: [root] });
  } catch {
    return null;
  }
}

/** 앱 HTML 하나를 스캔해 쓰는 클래스만 담은 CSS를 만든다 (앱의 tailwind.config 그대로 사용). */
function compileTailwind(htmlPath, cli) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const m = html.match(CONFIG_SCRIPT_RE);
  if (!m) throw new Error(`${path.relative(root, htmlPath)}: inline tailwind.config not found`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-tw-'));
  try {
    const cfg = path.join(tmp, 'tailwind.config.cjs');
    fs.writeFileSync(cfg, `module.exports = Object.assign({ content: [${JSON.stringify(htmlPath)}] }, ${m[1]});\n`);
    const input = path.join(tmp, 'in.css');
    fs.writeFileSync(input, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
    const out = path.join(tmp, 'out.css');
    execFileSync(process.execPath, [cli, '-c', cfg, '-i', input, '-o', out, '--minify'], { stdio: 'pipe' });
    return fs.readFileSync(out, 'utf8');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function inlineTailwind(html, css) {
  if (css.includes('</style')) throw new Error('compiled CSS contains </style');
  const out = html
    .replace(CDN_SCRIPT_RE, '')
    .replace(CONFIG_SCRIPT_RE, () => `<style id="vb-tailwind">${css}</style>`);
  if (out.includes('cdn.tailwindcss.com') || out.includes('tailwind.config')) throw new Error('Tailwind CDN script still present');
  return out;
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'tutor'), { recursive: true });
fs.mkdirSync(path.join(dist, 'student'), { recursive: true });

const cli = tailwindCli();
if (!cli && !allowCdn) {
  console.error('tailwindcss가 설치되어 있지 않습니다. `npm install` 후 다시 빌드하세요. (임시로 CDN을 쓰려면: node scripts/build.mjs --allow-cdn)');
  process.exit(1);
}

// v10.2: 아이콘·학습 데이터(data/*.json)도 함께 내보낸다. 빠지면 서비스워커 설치(cache.addAll)가 실패해 오프라인이 깨진다.
const APP_FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'data/toeic-pdf-pack.json', 'data/corpus-tiers.json'];
const copyList = [
  'index.html',
  ...APP_FILES.map((f) => `tutor/${f}`),
  ...APP_FILES.map((f) => `student/${f}`),
  'vercel.json',
  'netlify.toml'
];

const manifestEntries = [];
for (const rel of copyList) {
  const src = path.join(root, rel);
  const dst = path.join(dist, rel);
  if (!fs.existsSync(src)) throw new Error(`Missing build asset: ${rel}`);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  let buf = fs.readFileSync(src);
  if (rel.endsWith('.json') || rel.endsWith('.webmanifest')) {
    JSON.parse(buf.toString('utf8'));
  }
  let tailwind = null;
  const isApp = rel === 'tutor/index.html' || rel === 'student/index.html';
  if (isApp && cli) {
    const css = compileTailwind(src, cli);
    buf = Buffer.from(inlineTailwind(buf.toString('utf8'), css), 'utf8');
    tailwind = { mode: 'compiled', cssBytes: Buffer.byteLength(css) };
  } else if (isApp) {
    tailwind = { mode: 'cdn' };
  }
  fs.writeFileSync(dst, buf);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  manifestEntries.push({ file: rel, bytes: buf.length, sha256, ...(tailwind ? { tailwind } : {}) });
}

fs.writeFileSync(
  path.join(dist, 'build-manifest.json'),
  JSON.stringify({ builtAt: new Date().toISOString(), version: pkg.version, files: manifestEntries }, null, 2)
);

console.log(`Build succeeded (v${pkg.version}): ${manifestEntries.length} production files emitted to dist/`);
manifestEntries.forEach((e) => console.log(`  - ${e.file} (${(e.bytes / 1024).toFixed(1)} KB, sha256:${e.sha256}${e.tailwind ? `, tailwind:${e.tailwind.mode}` : ''})`));
if (!cli) console.warn('주의: Tailwind CDN 스크립트를 그대로 내보냈습니다 (--allow-cdn). 배포 전 `npm install && npm run build`를 권장합니다.');
