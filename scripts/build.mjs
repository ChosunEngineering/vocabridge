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
import {
  VB_LEGAL_TERMS_VERSION,
  VB_LEGAL_PRIVACY_VERSION,
  VB_LEGAL_EFFECTIVE_DATE,
  VB_LEGAL_CONTACT_EMAIL,
  VB_LEGAL_CONTACT_LABEL,
  vbLegalSectionsHtml
} from '../shared/legal-content.mjs';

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

// v11.5.2: 의존성 검사를 dist 삭제보다 먼저 한다. 빌드가 실패해도 커밋된 dist/는 그대로 남는다.
const cli = tailwindCli();
if (!cli && !allowCdn) {
  console.error('tailwindcss가 설치되어 있지 않습니다. `npm install` 후 다시 빌드하세요. (임시로 CDN을 쓰려면: node scripts/build.mjs --allow-cdn)');
  process.exit(1);
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'tutor'), { recursive: true });
fs.mkdirSync(path.join(dist, 'student'), { recursive: true });

// v10.2: 아이콘·학습 데이터(data/*.json)도 함께 내보낸다. 빠지면 서비스워커 설치(cache.addAll)가 실패해 오프라인이 깨진다.
const APP_FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'data/toeic-pdf-pack.json', 'data/corpus-tiers.json', 'data/grammar-wordbook-pack.json', 'data/toeic-122p-pack.json'];
const copyList = [
  'index.html',
  ...APP_FILES.map((f) => `tutor/${f}`),
  ...APP_FILES.map((f) => `student/${f}`),
  'student/data/word-net.json',
  'student/data/lc-pack.json',
  'vercel.json',
  'netlify.toml'
];

const manifestEntries = [];
// 음성 파일과 발음 채점기. 양이 많아 dist/media 는 커밋하지 않고(.gitignore) 빌드할 때마다 복사한다.
if (!fs.existsSync(path.join(root, 'media/audio/v1/list.json'))) throw new Error('Missing media/audio/v1/list.json');
fs.cpSync(path.join(root, 'media'), path.join(dist, 'media'), { recursive: true });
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

// v11.8: shared/toeic-122p-pack.json(단일 원본)이 tutor/student/data 와 dist 양쪽에 같은 내용으로 포함됐는지 확인한다.
{
  const sharedPack = path.join(root, 'shared', 'toeic-122p-pack.json');
  if (fs.existsSync(sharedPack)) {
    const sh = fs.readFileSync(sharedPack);
    for (const rel of ['tutor/data/toeic-122p-pack.json', 'student/data/toeic-122p-pack.json', 'dist/tutor/data/toeic-122p-pack.json', 'dist/student/data/toeic-122p-pack.json']) {
      const f = path.join(root, rel);
      if (!fs.existsSync(f) || !fs.readFileSync(f).equals(sh)) throw new Error(`toeic-122p-pack.json mismatch: ${rel}`);
    }
  }
}

// v11.4: 이용약관·개인정보처리방침 공개 페이지 (/legal/)
// 앱 모달과 같은 단일 원본(shared/legal-content.mjs)에서 생성해 문구가 갈라지지 않게 한다.
function renderLegalPage() {
  const contact = VB_LEGAL_CONTACT_EMAIL
    ? `<a href="mailto:${VB_LEGAL_CONTACT_EMAIL}">${VB_LEGAL_CONTACT_EMAIL}</a>`
    : '앱 화면의 공지 및 운영자 문의';
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>VocaBridge 이용약관 · 개인정보처리방침</title>
<meta name="description" content="VocaBridge 이용약관과 개인정보처리방침 (무료 서비스, 국외 이전 고지 포함)" />
<meta name="robots" content="index,follow" />
<style>
  :root { --bg:#f6f7f9; --card:#fff; --ink:#17191e; --sub:#5b6472; --line:#e4e7ec; --accent:#3258C4; }
  * { box-sizing: border-box; }
  body { margin:0; padding:24px 16px 64px; background:var(--bg); color:var(--ink);
    font-family: Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Segoe UI", sans-serif;
    font-size:14px; line-height:1.72; }
  main { max-width: 860px; margin: 0 auto; }
  header.top { display:flex; flex-wrap:wrap; align-items:baseline; gap:10px; justify-content:space-between; margin-bottom:16px; }
  header.top h1 { margin:0; font-size:22px; letter-spacing:-0.02em; }
  header.top a { color:var(--accent); text-decoration:none; font-weight:700; font-size:13px; }
  nav.tabs { display:flex; gap:8px; margin:0 0 14px; }
  nav.tabs a { padding:8px 14px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); text-decoration:none; font-weight:700; font-size:13px; }
  nav.tabs a.on { background:var(--accent); border-color:var(--accent); color:#fff; }
  nav.tabs a[aria-current="true"] { background:var(--accent); border-color:var(--accent); color:#fff; }
  article.card { background:var(--card); border:1px solid var(--line); border-radius:16px; padding:22px 20px; margin-bottom:18px; }
  article.card h2 { margin:0 0 10px; font-size:19px; }
  h3 { margin:18px 0 6px; font-size:14.5px; }
  p { margin:0 0 6px; word-break:keep-all; color:#333a46; }
  .meta { color:var(--sub); font-size:12px; }
  .table-wrap, .vb-legal-table-wrap { overflow-x:auto; margin:8px 0; }
  table { border-collapse:collapse; width:100%; min-width:640px; font-size:12px; }
  th, td { border:1px solid var(--line); padding:7px 9px; text-align:left; vertical-align:top; }
  th { background:#f5f7fb; }
  footer { max-width:860px; margin:0 auto; color:var(--sub); font-size:12px; display:flex; flex-wrap:wrap; gap:10px; justify-content:space-between; }
  /* v11.6.1 (L4): 모바일에서 뒤로가기 링크와 목차 탭의 터치 영역을 44px 로 넓힌다. */
  @media (max-width: 640px) {
    header.top a { display:inline-flex; align-items:center; min-height:44px; padding:8px 4px; }
    nav.tabs a { display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:10px 16px; }
  }
  /* v11.5.2: 시스템 다크 모드에서도 약관 공개 페이지를 읽기 편하게 보정한다. */
  @media (prefers-color-scheme: dark) {
    :root { --bg:#0b1220; --card:#111827; --ink:#f8fafc; --sub:#a7b3c4; --line:#334155; --accent:#8fa8ee; }
    p { color:#cbd5e1; }
    th { background:#1e293b; color:var(--ink); }
    nav.tabs a.on, nav.tabs a[aria-current="true"] { color:#0b1220; }
  }
</style>
</head>
<body>
<main>
  <header class="top">
    <h1>VocaBridge 약관·개인정보</h1>
    <a href="../">VocaBridge로 돌아가기 →</a>
  </header>
  <nav class="tabs" aria-label="약관 및 개인정보처리방침 목차">
    <a href="#terms" class="on" aria-current="true" data-legal-tab="terms">이용약관</a>
    <a href="#privacy" data-legal-tab="privacy">개인정보처리방침</a>
  </nav>
  <article class="card" id="terms">
    <h2>이용약관</h2>
    <p class="meta">버전 ${VB_LEGAL_TERMS_VERSION} · 시행일 ${VB_LEGAL_EFFECTIVE_DATE}</p>
    ${vbLegalSectionsHtml('terms')}
  </article>
  <article class="card" id="privacy">
    <h2>개인정보처리방침</h2>
    <p class="meta">버전 ${VB_LEGAL_PRIVACY_VERSION} · 시행일 ${VB_LEGAL_EFFECTIVE_DATE} · 보호책임자 ${VB_LEGAL_CONTACT_LABEL}</p>
    ${vbLegalSectionsHtml('privacy')}
    <p class="meta">문의: ${contact}</p>
  </article>
</main>
<footer>
  <span>© VocaBridge · 무료 학습 서비스</span>
  <span>약관 ${VB_LEGAL_TERMS_VERSION} · 개인정보 ${VB_LEGAL_PRIVACY_VERSION}</span>
</footer>
<script>
  (function () {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('nav.tabs a[data-legal-tab]'));
    if (!tabs.length) return;
    function activate(id) {
      tabs.forEach(function (a) {
        var on = a.getAttribute('data-legal-tab') === id;
        a.classList.toggle('on', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    function syncFromHash() {
      var id = String(location.hash || '').replace(/^#/, '');
      activate(id === 'privacy' ? 'privacy' : 'terms');
    }
    tabs.forEach(function (a) {
      a.addEventListener('click', function () { activate(a.getAttribute('data-legal-tab')); });
    });
    window.addEventListener('hashchange', syncFromHash);
    syncFromHash();
  })();
</script>
</body>
</html>
`;
}

fs.mkdirSync(path.join(dist, 'legal'), { recursive: true });
{
  const html = renderLegalPage();
  const buf = Buffer.from(html, 'utf8');
  fs.writeFileSync(path.join(dist, 'legal/index.html'), buf);
  manifestEntries.push({
    file: 'legal/index.html',
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16)
  });
}

fs.writeFileSync(
  path.join(dist, 'build-manifest.json'),
  JSON.stringify({ builtAt: new Date().toISOString(), version: pkg.version, files: manifestEntries }, null, 2)
);

console.log(`Build succeeded (v${pkg.version}): ${manifestEntries.length} production files emitted to dist/`);
manifestEntries.forEach((e) => console.log(`  - ${e.file} (${(e.bytes / 1024).toFixed(1)} KB, sha256:${e.sha256}${e.tailwind ? `, tailwind:${e.tailwind.mode}` : ''})`));
if (!cli) console.warn('주의: Tailwind CDN 스크립트를 그대로 내보냈습니다 (--allow-cdn). 배포 전 `npm install && npm run build`를 권장합니다.');
