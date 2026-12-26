// VocaBridge v11.4 — 무료 서비스 전환 · 교사 셀프 온보딩 · 법적 최소셋 · 상용 보안 헤더 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../..');

const tutorHtml = fs.readFileSync(path.join(root, 'tutor/index.html'), 'utf8');
const studentHtml = fs.readFileSync(path.join(root, 'student/index.html'), 'utf8');
const mig009 = fs.readFileSync(path.join(root, 'supabase/migrations/009_v114_free_service_self_onboarding_legal.sql'), 'utf8');
const legalContent = fs.readFileSync(path.join(root, 'shared/legal-content.mjs'), 'utf8');
const legalUi = fs.readFileSync(path.join(root, 'shared/legal-ui.mjs'), 'utf8');
const vercelJson = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const netlifyToml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
const buildScript = fs.readFileSync(path.join(root, 'scripts/build.mjs'), 'utf8');

const headerValue = (key) => {
  for (const group of vercelJson.headers || []) {
    for (const h of group.headers || []) {
      if (String(h.key).toLowerCase() === key.toLowerCase()) return h.value;
    }
  }
  return '';
};

test('무료 서비스: 요금제·유료 한도·업그레이드 유도 문구가 앱 UI에서 모두 사라졌다', () => {
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    assert.equal(html.includes('무료 요금제'), false, `${name}: '무료 요금제' 문구가 남아 있음`);
    assert.equal(html.includes('업그레이드 후'), false, `${name}: 업그레이드 유도 문구가 남아 있음`);
    assert.equal(/tutor_basic|tutor_pro/.test(html), false, `${name}: 요금제 코드가 UI에 남아 있음`);
    assert.equal(html.includes('/rest/v1/subscriptions'), false, `${name}: 구독 테이블을 조회함`);
    assert.equal(/quotaExceeded/.test(html), false, `${name}: 학생 수 쿼터 분기가 남아 있음`);
  }
  // 학생 화면은 연결된 학생 수만 말하고 인원 한도는 말하지 않는다
  assert.match(tutorHtml, /명이 연결되었/);
  assert.equal(/최대 \d+명까지/.test(tutorHtml), false);
});

test('무료 서비스: 구독 쿼터 트리거를 끄는 마이그레이션 009가 있고 과거 이력은 보존된다', () => {
  assert.ok(mig009.includes('drop trigger if exists trg_enforce_student_quota on public.students;'));
  assert.ok(mig009.includes('comment on function public.enforce_tutor_student_quota()'));
  // 003/004 마이그레이션(구독 테이블·웹훅)은 그대로 남아 있어야 한다 (이력 보존)
  for (const f of ['003_v2_subscriptions_and_quotas.sql', '004_v2_gate0_security_hardening.sql']) {
    assert.ok(fs.existsSync(path.join(root, 'supabase/migrations', f)), `${f} 이력이 사라짐`);
  }
  assert.ok(fs.existsSync(path.join(root, 'supabase/functions/billing-webhook/index.ts')));
});

test('교사 역할(v11.6): 009 이력은 보존하되 앱의 셀프 온보딩 UI 는 제거되고 DB 화이트리스트로만 승격한다', () => {
  // 001~009 이력 보존: 009 의 become_tutor RPC 와 감사 로그는 파일에 그대로 남아 있다.
  assert.ok(mig009.includes('create or replace function public.become_tutor('));
  assert.ok(mig009.includes('insert into public.role_change_audit'));
  // v11.6: 셀프 온보딩 UI·직접 호출은 앱에서 모두 제거됐다.
  assert.equal(tutorHtml.includes('vbSelfOnboardTutor'), false, 'tutor 앱에 셀프 온보딩 함수가 남아 있음');
  assert.equal(tutorHtml.includes('rpc/become_tutor'), false, 'become_tutor RPC 직접 호출이 남아 있음');
  assert.equal(tutorHtml.includes('data-vb-self-onboard'), false, '셀프 온보딩 버튼이 남아 있음');
  assert.equal(tutorHtml.includes('선생님으로 시작하기'), false, '셀프 온보딩 문구가 남아 있음');
  // 대신 서버 화이트리스트 RPC(resolve_login_role)로 역할을 확정한다.
  assert.ok(tutorHtml.includes('vbRoleResolveSession'));
  assert.ok(tutorHtml.includes('vbGuardTutorPage'));
  // 학생 앱에는 교사 역할 개설 UI가 없어야 한다
  assert.equal(studentHtml.includes('data-vb-self-onboard'), false);
});

test('법적 최소셋: 약관·개인정보 모달, 동의 게이트, 14세 미만 법정대리인 동의가 앱에 있다', () => {
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    assert.ok(html.includes('data-vb-legal="terms"'), `${name}: 이용약관 링크 없음`);
    assert.ok(html.includes('data-vb-legal="privacy"'), `${name}: 개인정보처리방침 링크 없음`);
    assert.ok(html.includes('만 14세 미만은 법정대리인의 동의가 필요합니다'), `${name}: 14세 미만 안내 없음`);
    assert.ok(html.includes('vbLegalEnsureConsent(() => vbStartSocialOAuth(provider))'), `${name}: 로그인 전 동의 게이트 없음`);
    assert.ok(html.includes('vbLegalSyncConsent()'), `${name}: 로그인 후 동의 기록 전송 없음`);
    assert.ok(html.includes('VB_LEGAL_CONSENT_KEY'), `${name}: 동의 저장 키 없음`);
  }
  assert.ok(legalUi.includes("name=\"vb-consent-age\""), '나이 확인 입력이 없음');
  assert.ok(legalUi.includes('vb-consent-guardian-agree'), '법정대리인 동의 체크가 없음');
  assert.ok(legalUi.includes('record_consent'), '동의 기록 RPC 호출이 없음');
  assert.ok(mig009.includes('create table if not exists public.user_consents'));
  assert.ok(mig009.includes('create or replace function public.record_consent('));
  assert.ok(mig009.includes('Guardian consent required for users under 14'));
});

test('법적 최소셋: 개인정보처리방침이 Supabase·Vercel·Azure 국외 이전을 고지한다', () => {
  assert.ok(legalContent.includes('VB_LEGAL_CROSS_BORDER'));
  for (const must of ['Supabase Inc.', 'Vercel Inc.', 'Microsoft Azure', 'Google LLC']) {
    assert.ok(legalContent.includes(must), `${must} 국외 이전 고지가 없음`);
  }
  assert.ok(legalContent.includes('만 14세 미만'));
  assert.ok(legalContent.includes('VB_LEGAL_PRIVACY_VERSION'));
  assert.ok(legalContent.includes('VB_LEGAL_TERMS_VERSION'));
  assert.ok(legalContent.includes('Hugging Face'), '실제 TTS 위탁사(Hugging Face) 고지가 없음');
  // 공개 페이지(/legal/)도 같은 단일 원본에서 생성된다
  assert.ok(buildScript.includes('renderLegalPage'));
  assert.ok(buildScript.includes("vbLegalSectionsHtml('privacy')"));
  assert.ok(buildScript.includes("'legal/index.html'"));
});

test('상용 보안 헤더: CSP·HSTS가 Vercel/Netlify 설정에 적용되고 위험 지시자가 없다', () => {
  const csp = headerValue('Content-Security-Policy');
  assert.ok(csp, 'CSP 헤더가 없음');
  assert.ok(csp.includes("default-src 'self'"));
  assert.ok(csp.includes("object-src 'none'"));
  assert.ok(csp.includes("base-uri 'self'"));
  assert.ok(csp.includes("frame-ancestors 'self'"));
  assert.ok(csp.includes('https://*.supabase.co'));
  assert.ok(csp.includes('wss://*.supabase.co'));
  assert.ok(csp.includes('https://unpkg.com'));
  // 'wasm-unsafe-eval' 은 발음 채점(WebAssembly) 때문에만 연다. 자바스크립트 eval 을 여는 'unsafe-eval' 은 계속 금지
  assert.equal(csp.includes("'unsafe-eval'"), false, 'unsafe-eval 은 쓰지 않는다');
  assert.equal(csp.includes('api.languagetool.org'), false, '제거한 외부 API 호스트가 CSP에 남아 있음');
  assert.equal(csp.includes('*'), true); // 서브도메인 와일드카드는 supabase/peerjs 에만 사용
  const starAll = csp.split(';').filter((d) => /(^|\s)\*(\s|$)/.test(d.trim()));
  assert.equal(starAll.length, 0, `과도한 와일드카드 지시자: ${starAll.join('|')}`);

  const hsts = headerValue('Strict-Transport-Security');
  assert.ok(/max-age=\d{7,}/.test(hsts), 'HSTS max-age 가 충분하지 않음');
  assert.ok(headerValue('X-Content-Type-Options') === 'nosniff');
  assert.ok(headerValue('X-Frame-Options') === 'SAMEORIGIN');
  assert.ok(netlifyToml.includes('Content-Security-Policy'));
  assert.ok(netlifyToml.includes('Strict-Transport-Security'));
});

test('상용 보안: 외부 CDN 스크립트에 SRI(integrity)가 붙고 LanguageTool 호출이 완전히 제거됐다', () => {
  const integrityOf = (html, url) => {
    const tag = (html.match(new RegExp(`<script[^>]*src="${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`)) || [])[0] || '';
    return tag;
  };
  for (const [name, html] of [['tutor', tutorHtml], ['student', studentHtml]]) {
    assert.ok(/integrity="sha384-[^"]+"/.test(integrityOf(html, 'https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js')), `${name}: lucide SRI 없음`);
    assert.ok(/integrity="sha384-[^"]+"/.test(integrityOf(html, 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js')), `${name}: peerjs SRI 없음`);
    assert.ok(/crossorigin="anonymous"/.test(integrityOf(html, 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js')), `${name}: peerjs crossorigin 없음`);
    assert.ok(/integrity="sha384-[^"]+"/.test(html.match(/<link rel="stylesheet" href="https:\/\/cdn\.jsdelivr\.net\/gh\/orioncactus\/pretendard[^>]*>/)[0]), `${name}: Pretendard CSS SRI 없음`);
    assert.ok(html.includes("sc.integrity = 'sha384-"), `${name}: 지연 로드 스크립트에 SRI 없음`);
    assert.equal(/api\.languagetool\.org/.test(html), false, `${name}: LanguageTool 호출이 남아 있음`);
    assert.equal(html.includes('LanguageTool'), false, `${name}: LanguageTool 문구가 남아 있음`);
  }
  assert.ok(/integrity="sha384-[^"]+"/.test(integrityOf(tutorHtml, 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js')));
});

test('dist 빌드 산출물에 법적 페이지가 포함되고 버전이 올라간다', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.ok(/^11\.[4-9]\.\d+$/.test(pkg.version), `예상 밖 버전: ${pkg.version}`);
  assert.ok(pkg.version === '11.8.5', `v11.8.5 버전: ${pkg.version}`);
  for (const f of ['tutor/sw.js', 'student/sw.js']) {
    const sw = fs.readFileSync(path.join(root, f), 'utf8');
    const tag = pkg.version.split('.').slice(0, 2).join('-');
    assert.ok(sw.includes(`v${tag}`), `${f}: 서비스워커 캐시 이름이 v${tag} 로 갱신되지 않음`);
  }
});
