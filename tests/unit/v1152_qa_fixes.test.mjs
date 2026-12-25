// v11.5.2: v11.5.1 QA 결함 회귀 테스트
//  - #1 다크/글자크기/프리셋 리스너 중첩 제거
//  - #2 모바일 교사 학습 그룹 행 잘림 방지 클래스
//  - #3 Esc 최상단 약관·동의 창 1개만 닫기 + 정적 모달 dialog 접근성 + 온보딩 포커스
//  - #4 /legal/ 탭 활성·aria-current·nav label·th scope·다크모드
//  - #5 build.mjs 의존성 검사 선행 (빌드 실패 시 dist 보존)
//  - #6 compromise 정확 버전 + SRI + crossOrigin
//  - #7 다크 달 아이콘 호버 대비, 모바일 실시간 방 aria-label, 닫기(X) aria-label, 버전 통일, 더보기 메뉴 자동 닫힘
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));
const student = read('student/index.html');
const tutor = read('tutor/index.html');
const buildScript = read('scripts/build.mjs');
const legalContent = read('shared/legal-content.mjs');
const legalUi = read('shared/legal-ui.mjs');
const legalCss = read('shared/legal-ui.css');
const rootHtml = read('index.html');

const apps = [['student/index.html', student], ['tutor/index.html', tutor]];

function darkHandlerBody(html) {
  const m = html.match(/document\.getElementById\('btn-toggle-dark'\)\.addEventListener\('click', \(\) => \{([\s\S]*?)\n    \}\);/);
  assert.ok(m, 'btn-toggle-dark 클릭 핸들러를 찾지 못함');
  return m[1];
}

for (const [name, html] of apps) {
  test(`#1 ${name}: 다크 핸들러 안에 글자크기·프리셋 리스너가 중첩되지 않는다`, () => {
    const dark = darkHandlerBody(html);
    assert.ok(!dark.includes('btn-toggle-font'), '다크 핸들러 안에 btn-toggle-font 리스너가 중첩됨');
    assert.ok(!dark.includes('data-preset'), '다크 핸들러 안에 [data-preset] 리스너가 중첩됨');
    assert.equal((dark.match(/applyTheme\(\)/g) || []).length, 1, '다크 핸들러의 applyTheme 호출은 1회');
    // 최상위(4칸 들여쓰기)에 글자크기 리스너가 독립적으로 있어야 한다
    assert.match(html, /\n    document\.getElementById\('btn-toggle-font'\)\.addEventListener\('click', \(\) => \{/);
  });

  test(`#3 ${name}: 정적 모달에 role="dialog" · aria-modal="true" 가 있다`, () => {
    const ids = ['word-modal', 'assign-modal', 'confirm-modal', 'bulk-paste-modal', 'day-range-modal', 'print-modal', 'student-modal', 'sync-modal', 'guide-modal'];
    if (name.startsWith('tutor')) ids.push('peer-modal', 'passage-modal');
    for (const id of ids) {
      const re = new RegExp(`<div id="${id}" role="dialog" aria-modal="true" aria-labelledby="[a-z-]+"`);
      assert.match(html, re, `${id} 에 dialog 속성이 없음`);
    }
  });

  test(`#7 ${name}: 닫기(X) 버튼에 aria-label="닫기" 가 있다`, () => {
    const closes = [...html.matchAll(/<button id="(close-[a-z-]+)" type="button"([^>]*)>/g)];
    assert.ok(closes.length >= 8, '닫기 버튼을 찾지 못함');
    for (const m of closes) assert.ok(m[2].includes('aria-label="닫기"'), `${m[1]} 에 aria-label 이 없음`);
  });

  test(`#7 ${name}: 다크 모드 달 아이콘 호버 대비 스타일이 있다`, () => {
    assert.match(html, /html\.dark #btn-toggle-dark:hover, html\.dark #btn-toggle-font:hover/);
    assert.match(html, /html\.dark #btn-toggle-dark:hover[\s\S]{0,220}background-color: #334155/);
  });

  test(`#6 ${name}: compromise 정확 버전 고정 + SRI + crossOrigin`, () => {
    assert.ok(!html.includes('compromise@14/builds'), '버전이 고정되지 않은 compromise@14 URL 이 남아 있음');
    assert.ok(html.includes("'https://cdn.jsdelivr.net/npm/compromise@14.14.0/builds/compromise.js'"));
    assert.ok(html.includes("sc.integrity = 'sha384-WXe7Q1sfiARVSu89UwBodEW/gztCqhXR/KHwATVAnFWxHsk6NSIaWL3RTpMhsTvQ'"));
    assert.ok(html.includes("sc.crossOrigin = 'anonymous'"));
  });
}

test('#1 tutor: [data-preset] 리스너는 다크 핸들러 밖 최상위에 있다', () => {
  const dark = darkHandlerBody(tutor);
  assert.ok(!dark.includes('data-preset'));
  const topLevel = tutor.match(/\n    document\.querySelectorAll\('\[data-preset\]'\)\.forEach\(btn => \{([\s\S]*?)\n    \}\);/);
  assert.ok(topLevel, '[data-preset] 최상위 리스너가 없음');
  assert.ok(topLevel[1].includes("document.getElementById('af-mode').value = cfg.mode"));
});

test('#1 tutor: 프리셋을 클릭하면 af-mode/af-time/af-pass/af-note 값이 채워진다 (핸들러 로직 평가)', () => {
  const dark = darkHandlerBody(tutor);
  assert.ok(dark.trim().startsWith('state.darkMode = !state.darkMode;'));
  const m = tutor.match(/document\.querySelectorAll\('\[data-preset\]'\)\.forEach\(btn => \{[\s\S]*?\n    \}\);/);
  const values = {};
  const document = {
    getElementById: (id) => ({ set value(v) { values[id] = v; } }),
    querySelectorAll: (sel) => (sel === '[data-preset]' ? [btn] : [])
  };
  let clickHandler = null;
  const btn = { getAttribute: () => 'weekly', addEventListener: (ev, fn) => { if (ev === 'click') clickHandler = fn; } };
  const showToast = () => {};
  new Function('document', 'showToast', `${m[0]}`)(document, showToast);
  assert.ok(clickHandler, '프리셋 클릭 핸들러가 등록되지 않음');
  clickHandler();
  assert.equal(values['af-mode'], 'mixed');
  assert.equal(values['af-time'], '10');
  assert.equal(values['af-pass'], '80');
  assert.match(values['af-note'], /혼합형 시험/);
});

test('#2 tutor: 동기화 허브에서 중복 ③ 학습 그룹 UI 를 없애고 상단 실시간 방 버튼으로 안내한다', () => {
  const idx = tutor.indexOf('<div id="sync-modal"');
  const end = tutor.indexOf('<!-- PeerJS 6-Digit Live Room Modal (Tutor) -->', idx);
  const modal = tutor.slice(idx, end);
  assert.ok(!modal.includes('modal-tutor-group-name'), '동기화 허브에 학습 그룹 입력이 남아 있음');
  assert.ok(!modal.includes('btn-hub-open-group'), '동기화 허브에 그룹 방 열기 버튼이 남아 있음');
  assert.ok(!modal.includes('data-hub-tab="group"'), '동기화 허브에 ③ 학습 그룹 탭이 남아 있음');
  assert.ok(modal.includes('실시간 방'), '상단 실시간 방 버튼 안내가 없음');
  assert.match(tutor, /<button id="btn-open-peer-modal" type="button" aria-label="실시간 방"/);
});

test('#3 legal-ui: Esc 는 문서 모달 → 동의 모달 순서로 최상단 하나만 닫는다', async () => {
  const mod = await import('../../shared/legal-ui.mjs');
  const mk = (hidden) => ({ hidden, classList: { remove() {}, add() {} }, querySelector: () => null });
  const els = { 'vb-legal-overlay': mk(false), 'vb-consent-overlay': mk(false) };
  globalThis.document = { getElementById: (id) => els[id] || null, contains: () => true, activeElement: null };
  try {
    assert.equal(mod.vbLegalEscapeCloseTop(), true);
    assert.equal(els['vb-legal-overlay'].hidden, true, '문서 모달만 닫혀야 함');
    assert.equal(els['vb-consent-overlay'].hidden, false, '그 아래 동의 모달은 유지');
    assert.equal(mod.vbLegalEscapeCloseTop(), true);
    assert.equal(els['vb-consent-overlay'].hidden, true, '두 번째 Esc 에서 동의 모달 닫힘');
    assert.equal(mod.vbLegalEscapeCloseTop(), false, '더 닫을 창이 없으면 false (아래 일반 모달은 그대로)');
  } finally {
    delete globalThis.document;
  }
});

test('#3 legal-ui: Esc 캡처 리스너가 하위 모달로 전파를 멈춘다', () => {
  assert.match(legalUi, /document\.addEventListener\('keydown', \(e\) => \{[\s\S]{0,260}vbLegalEscapeCloseTop\(\)[\s\S]{0,200}e\.stopPropagation\(\);\s*\}\s*\}, true\);/);
  assert.ok(legalCss.includes('#vb-legal-overlay { z-index: 10060; }'), '문서 모달이 동의 모달 위에 보이도록 z-index 보정');
});

test('#3 student: 온보딩 창이 뜨면 첫 선택지에 포커스가 간다', () => {
  assert.match(student, /document\.body\.appendChild\(overlay\);[\s\S]{0,900}document\.getElementById\('vb-ob-700'\)\.focus\(\);/);
});

test('#4 /legal/: nav label · 탭 aria-current · hashchange 스크립트 · th scope=col · 다크모드', () => {
  assert.ok(buildScript.includes('<nav class="tabs" aria-label="약관 및 개인정보처리방침 목차">'));
  assert.ok(buildScript.includes('aria-current="true"'));
  assert.match(buildScript, /addEventListener\('hashchange'/);
  assert.match(buildScript, /classList\.toggle\('on', on\)/);
  assert.match(buildScript, /@media \(prefers-color-scheme: dark\)/);
  assert.ok(legalContent.includes('<th scope="col">받는 자</th>'));
  assert.equal((legalContent.match(/<th scope="col">/g) || []).length, 5, '국외 이전 표 머리글 5개 모두 scope=col');
});

test('#5 build.mjs: tailwindcss 의존성 검사가 dist 삭제보다 먼저 실행된다', () => {
  const checkIdx = buildScript.indexOf('const cli = tailwindCli();');
  const rmIdx = buildScript.indexOf('fs.rmSync(dist, { recursive: true, force: true });');
  assert.ok(checkIdx > 0 && rmIdx > 0);
  assert.ok(checkIdx < rmIdx, '의존성 검사가 dist 삭제 뒤에 있으면 빌드 실패 시 커밋된 dist 가 사라진다');
});

test('#7 tutor: 모바일 실시간 방 버튼에 접근 가능한 이름이 있다', () => {
  assert.match(tutor, /<button id="btn-open-peer-modal" type="button" aria-label="실시간 방"/);
});

test('#7 tutor: 더보기(details) 메뉴 항목을 클릭하면 메뉴가 닫힌다', () => {
  assert.match(tutor, /<details class="u-menu">\s*<summary class="vb-btn[^>]*aria-label="더보기"/);
  assert.match(tutor, /const vbCloseMenus = \(keep\) => document\.querySelectorAll\('details\.u-menu\[open\]'\)/);
  assert.match(tutor, /addEventListener\('click', \(e\) => vbCloseMenus\(/);
});

test('#7 index.html 푸터 버전이 package.json 전체 버전과 같다', () => {
  assert.ok(rootHtml.includes(`<footer>VocaBridge v${pkg.version}</footer>`));
});
