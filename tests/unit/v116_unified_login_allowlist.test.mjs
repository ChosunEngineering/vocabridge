// VocaBridge v11.6 — 통합 첫 화면 로그인 · 로그인 후 자동 모드 분기 · 선생님 이메일 화이트리스트(010) 회귀 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VB_ROLE_STORAGE_KEYS,
  vbRoleNormalize,
  vbRoleHomePath,
  vbRoleDestination,
  vbRoleFromRpcPayload,
  vbRoleExtraSearch,
  vbRoleResolveSession
} from '../../shared/login-role.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../..');

const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const rootHtml = read('index.html');
const tutorHtml = read('tutor/index.html');
const studentHtml = read('student/index.html');
const mig010 = read('supabase/migrations/010_v116_tutor_email_allowlist.sql');
const legalContent = read('shared/legal-content.mjs');
const rlsSql = read('tests/security/rls_verification.sql');
const stripSqlComments = (sql) => sql.split('\n').map((l) => l.replace(/--.*$/, '')).join('\n');

test('shared/login-role: 역할별 목적지와 초대 코드 전달', () => {
  assert.equal(vbRoleNormalize('tutor'), 'tutor');
  assert.equal(vbRoleNormalize('student'), 'student');
  assert.equal(vbRoleNormalize(''), 'student');
  assert.equal(vbRoleHomePath('tutor'), '/tutor/');
  assert.equal(vbRoleHomePath('student'), '/student/');
  assert.equal(vbRoleDestination('tutor'), '/tutor/');
  assert.equal(vbRoleDestination('student'), '/student/');
  assert.equal(vbRoleDestination('student', { invite: 'abc123def456' }), '/student/?invite=ABC123DEF456');
  assert.equal(vbRoleDestination('student', { search: '?room=123456&group=study' }), '/student/?room=123456&group=study');
  assert.equal(vbRoleDestination('tutor', { invite: 'ABC123DEF456' }), '/tutor/');
  // 주입된 앱에서는 vbNormalizeInviteCode 로 링크·문구에서도 코드만 뽑아낸다.
  globalThis.vbNormalizeInviteCode = (raw) => {
    const s = String(raw || '');
    const m = s.match(/[?&]invite=([A-Za-z0-9\-_%]+)/i);
    const src = m ? m[1] : s;
    return src.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 16);
  };
  assert.equal(vbRoleDestination('student', { invite: 'https://vocabridge.vercel.app/?invite=abc-123' }), '/student/?invite=ABC123');
  delete globalThis.vbNormalizeInviteCode;
});

test('shared/login-role: resolve_login_role 응답 해석과 쿼리 보존', () => {
  assert.equal(vbRoleFromRpcPayload({ ok: true, role: 'tutor' }), 'tutor');
  assert.equal(vbRoleFromRpcPayload([{ ok: true, role: 'tutor' }]), 'tutor');
  assert.equal(vbRoleFromRpcPayload({ ok: true, role: 'student' }), 'student');
  assert.equal(vbRoleFromRpcPayload({}), 'student');
  assert.equal(vbRoleFromRpcPayload(null), 'student');
  assert.equal(vbRoleExtraSearch('?invite=abc123def456&code=xyz&state=1'), '?invite=abc123def456');
  assert.equal(vbRoleExtraSearch('?room=123456&group=TOEIC&error=access_denied'), '?room=123456&group=TOEIC');
  assert.equal(vbRoleExtraSearch('?code=only'), '');
  assert.equal(VB_ROLE_STORAGE_KEYS.student, 'vocabridge_student_v2');
  assert.equal(VB_ROLE_STORAGE_KEYS.tutor, 'vocabridge_tutor_v2');
});

test('shared/login-role: vbRoleResolveSession 은 RPC 를 호출하고 401 이면 refresh 후 재시도한다', async () => {
  const origFetch = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, opts) => {
      calls.push({ url: String(url), body: opts && opts.body });
      if (String(url).includes('/rest/v1/rpc/resolve_login_role')) {
        if (calls.filter((c) => c.url.includes('resolve_login_role')).length === 1) {
          return { ok: false, status: 401, json: async () => ({ message: 'JWT expired' }) };
        }
        return { ok: true, status: 200, json: async () => ({ ok: true, role: 'tutor', email: 't@example.com' }) };
      }
      if (String(url).includes('/auth/v1/token?grant_type=refresh_token')) {
        return { ok: true, status: 200, json: async () => ({ access_token: 'AT2', refresh_token: 'RT2', expires_in: 3600 }) };
      }
      throw new Error('unexpected url ' + url);
    };
    const res = await vbRoleResolveSession({ url: 'https://x.supabase.co', anonKey: 'K', accessToken: 'AT1', refreshToken: 'RT1' });
    assert.equal(res.ok, true);
    assert.equal(res.role, 'tutor');
    assert.equal(res.session.accessToken, 'AT2');
    assert.equal(res.session.refreshToken, 'RT2');
    assert.equal(calls.filter((c) => c.url.endsWith('/rest/v1/rpc/resolve_login_role')).length, 2);
    assert.equal(calls[0].body, '{}');
    assert.equal(calls.some((c) => c.url.includes('grant_type=refresh_token')), true);
    // 자격 증명 없이 호출하면 서버 호출 없이 실패한다.
    const none = await vbRoleResolveSession({});
    assert.equal(none.ok, false);
    assert.equal(none.status, 0);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('마이그레이션 010: approved_tutor_emails 테이블 + RLS + 권한 회수(초기 데이터 없음)', () => {
  assert.ok(fs.existsSync(path.join(root, 'supabase/migrations/010_v116_tutor_email_allowlist.sql')));
  assert.ok(mig010.includes('create table if not exists public.approved_tutor_emails ('));
  assert.ok(mig010.includes('email text primary key'));
  assert.ok(mig010.includes('note text'));
  assert.ok(mig010.includes('created_at timestamptz not null default now()'));
  assert.ok(mig010.includes('alter table public.approved_tutor_emails enable row level security;'));
  assert.ok(mig010.includes('revoke all on table public.approved_tutor_emails from public, anon, authenticated;'));
  // RLS 정책을 만들지 않아야 일반 사용자가 읽을 수 없다.
  const code = stripSqlComments(mig010);
  assert.equal(/create\s+policy[^;]*on\s+public\.approved_tutor_emails/i.test(code), false, 'approved_tutor_emails 에 정책이 있으면 안 됨');
  // 초기 이메일을 임의로 넣지 않는다(빈 화이트리스트).
  assert.equal(/insert\s+into\s+public\.approved_tutor_emails/i.test(code), false, '마이그레이션이 임의 이메일을 삽입함');
  // 대소문자·공백 무시 비교
  assert.ok(mig010.includes('lower(btrim('));
  // 탐색 방지: 내부 헬퍼는 외부 실행 권한을 주지 않는다.
  assert.ok(mig010.includes('revoke all on function public.is_approved_tutor_email(text) from public, anon, authenticated;'));
});

test('마이그레이션 010: become_tutor 는 화이트리스트 이메일만 승격하고, resolve_login_role 이 역할을 확정한다', () => {
  const code = stripSqlComments(mig010);
  assert.ok(mig010.includes('create or replace function public.become_tutor('));
  assert.ok(mig010.includes('create or replace function public.resolve_login_role()'));
  assert.ok(mig010.includes('create or replace function public.is_approved_tutor_email(p_email text)'));
  // become_tutor: 화이트리스트 확인 → 미포함 시 승격 거부(학생 고정)
  assert.ok(mig010.includes('if not public.is_approved_tutor_email(v_email) then'));
  assert.ok(mig010.includes("jsonb_build_object('ok', false, 'role', 'student', 'error', 'tutor_email_not_approved')"));
  assert.ok(mig010.includes("insert into public.role_change_audit(target_user_id, old_role, new_role, changed_by, reason)"));
  // resolve_login_role: auth.jwt() ->> 'email' 로 확인하고 profiles.role 을 갱신하며 이력을 남긴다
  assert.ok(mig010.includes("auth.jwt() ->> 'email'"));
  assert.ok(mig010.includes("v_new_role := case when public.is_approved_tutor_email(v_email) then 'tutor' else 'student' end;"));
  assert.ok(mig010.includes("set role = v_new_role"));
  assert.ok(mig010.includes("'login_role_resolution'"));
  assert.ok(mig010.includes("value 'login_role_resolution'") || /values \(v_uid, (null|v_old_role), v_new_role, v_uid, 'login_role_resolution'\)/.test(mig010));
  // 권한: anon 차단, authenticated 만 실행
  assert.ok(/revoke all on function public\.resolve_login_role\(\) from public, anon;/.test(mig010));
  assert.ok(/grant execute on function public\.resolve_login_role\(\) to authenticated;/.test(mig010));
  assert.ok(/revoke all on function public\.become_tutor\(text\) from public, anon;/.test(mig010));
  assert.ok(/grant execute on function public\.become_tutor\(text\) to authenticated;/.test(mig010));
  // 셀프 승격 트리거 우회는 RPC 내부 트랜잭션 한정으로만
  assert.ok(mig010.includes("perform set_config('app.vb_self_onboard', 'on', true);"));
  // 코드(주석 제외)에 승격 호출을 여는 예시가 없는지
  assert.equal(/alter\s+function\s+public\.prevent_profile_role_change/i.test(code), false);
});

test('루트 화면(/): 학생·교사 2갈래 진입 대신 Google 로그인 하나 + 약관 동의 게이트 + /legal/ 링크', () => {
  assert.ok(rootHtml.includes('id="btn-oauth-google"'));
  assert.ok(rootHtml.includes('Google로 계속하기'));
  assert.equal(rootHtml.includes('학생으로 시작'), false, '학생으로 시작 2갈래 카드가 남아 있음');
  assert.equal(rootHtml.includes('선생님으로 시작'), false, '선생님으로 시작 2갈래 카드가 남아 있음');
  assert.equal(/href="student\/"/.test(rootHtml), false, '학생 앱 직접 링크 카드가 남아 있음');
  assert.equal(/href="tutor\/"/.test(rootHtml), false, '교사 앱 직접 링크가 남아 있음');
  assert.equal(/선생님 인증 신청|교사 인증 신청|인증 신청/.test(rootHtml), false, '선생님 인증 신청 UI가 있으면 안 됨');
  // 약관 동의 게이트(공유 legal-ui) + /legal/ 공개 페이지 링크
  assert.ok(rootHtml.includes('vbLegalEnsureConsent(startOAuth)'), '로그인 전 약관·개인정보 동의 게이트가 없음');
  assert.ok(rootHtml.includes('function vbLegalMount()'), '공유 약관 UI 모듈이 주입되지 않음');
  assert.ok(rootHtml.includes('href="legal/"'), '/legal/ 링크가 없음');
  assert.ok(rootHtml.includes('만 14세 미만은 법정대리인의 동의가 필요합니다'));
  // 통합 로그인 흐름: PKCE + resolve_login_role + 역할별 이동
  assert.ok(rootHtml.includes('rpc/resolve_login_role'), 'resolve_login_role RPC 호출이 없음');
  assert.ok(rootHtml.includes('vbRoleResolveSession'));
  assert.ok(rootHtml.includes('vbRoleDestination(role, { invite: pendingInvite, search: extraSearch })'));
  assert.ok(rootHtml.includes('grant_type=pkce'));
  assert.ok(rootHtml.includes('location.replace'));
  // 동의 기록 전송은 best-effort: 응답이 멈춰도 화면 이동을 막지 않는다.
  assert.ok(rootHtml.includes('vbLegalSyncConsent({ url: sess.url, anonKey: sess.anonKey, accessToken: sess.accessToken })'));
  assert.ok(rootHtml.includes('Promise.race([') && rootHtml.includes('setTimeout(resolve, 1500)'), '동의 기록 전송 대기 상한이 없으면 로그인이 멈출 수 있음');
  assert.ok(/VocaBridge v11\.\d+\.\d+/.test(rootHtml));
});

test('루트 화면(/): ?invite=CODE 를 보존해 로그인 후 학생 모드로 넘겨 자동 연결을 그대로 쓴다', () => {
  assert.ok(rootHtml.includes('vbRoleExtraSearch(location.search)'));
  assert.ok(rootHtml.includes('vbNormalizeInviteCode(new URLSearchParams(location.search).get(\'invite\') || \'\')'));
  assert.ok(rootHtml.includes("var PENDING_INVITE_KEY = 'vb_pending_invite_v1';"));
  assert.ok(rootHtml.includes('vbRoleDestination(role, { invite: pendingInvite, search: extraSearch })'));
  assert.ok(rootHtml.includes('showInviteBanner(pendingInvite)'));
  // 쿼리 없는 깨끗한 루트 재방문에서는 예전 초대·방 코드 보관을 비운다.
  assert.ok(rootHtml.includes('sessionStorage.removeItem(PENDING_SEARCH_KEY)'));
  assert.ok(rootHtml.includes("sessionStorage.removeItem(PENDING_INVITE_KEY)"));
  // 학생 앱의 기존 자동 연결 경로(link_student_by_invite_code)는 그대로 유지된다.
  assert.ok(studentHtml.includes('rpc/link_student_by_invite_code'));
  assert.ok(studentHtml.includes('async function vbLinkStudentWithInvite('));
  assert.ok(studentHtml.includes('const inv = vbNormalizeInviteCode(new URLSearchParams(location.search).get(\'invite\') || \'\');'));
});

test('선생님 앱(/tutor/): 셀프 온보딩 UI 제거 + 로그인 전/비허가 계정 가드', () => {
  assert.equal(tutorHtml.includes('data-vb-self-onboard'), false, '셀프 온보딩 버튼이 남아 있음');
  assert.equal(tutorHtml.includes('선생님으로 시작하기'), false, '셀프 온보딩 문구가 남아 있음');
  assert.equal(tutorHtml.includes('renderTutorPendingRoleBanner'), false, '승인 대기 배너가 남아 있음');
  assert.equal(tutorHtml.includes('vb-tutor-role-modal-note'), false);
  assert.equal(tutorHtml.includes('rpc/become_tutor'), false, '앱이 become_tutor 를 직접 호출함');
  assert.equal(/선생님 인증 신청|교사 인증 신청/.test(tutorHtml), false);
  // <head> 가드: 로그인 세션이 없으면 통합 로그인(/)으로 보내고, 확인 전에는 화면을 숨긴다.
  assert.ok(tutorHtml.includes("html.vb-role-checking body { visibility: hidden; }"));
  assert.ok(tutorHtml.includes("localStorage.getItem('vocabridge_tutor_v2')"));
  assert.ok(tutorHtml.includes("if (!cs || !cs.accessToken || !cs.userId) { location.replace('/'); return; }"));
  assert.ok(tutorHtml.includes("document.documentElement.classList.add('vb-role-checking')"));
  // 앱 스크립트 가드: resolve_login_role 확인 → tutor 이면 표시, student 이면 /student/, 실패/만료면 /
  assert.ok(tutorHtml.includes('async function vbGuardTutorPage()'));
  assert.ok(tutorHtml.includes('res = await vbRoleResolveSession(cfg);'));
  assert.ok(tutorHtml.includes("if (res.ok && res.role === 'tutor')"));
  assert.ok(tutorHtml.includes("location.replace('/student/')"));
  assert.ok(tutorHtml.includes("location.replace('/')"));
  assert.ok(tutorHtml.includes('if (vbParseOAuthReturn(location.search, location.hash).kind === \'none\') vbGuardTutorPage();'));
  // OAuth 콜백도 서버 역할 확정 결과로 분기한다.
  const cbStart = tutorHtml.indexOf('async function vbHandleOAuthCallback()');
  const cbEnd = tutorHtml.indexOf('(function initVocaBridgeConnectHub()', cbStart);
  const cb = tutorHtml.slice(cbStart, cbEnd);
  assert.ok(cb.includes('const roleRes = await vbRoleResolveSession('));
  assert.ok(cb.includes("sess.role = roleRes.ok ? roleRes.role : 'student';"));
  assert.ok(cb.includes("location.replace('/student/')"));
  assert.equal(cb.includes('pendingTutorStart'), false);
  // 로그아웃하면 통합 로그인으로
  assert.ok(tutorHtml.includes("setTimeout(() => location.replace('/'), 120);"));
});

test('학생 앱(/student/): 로그인 완료 시 resolve_login_role 로 분기하고 승인된 선생님이면 /tutor/ 로 보낸다', () => {
  assert.equal(studentHtml.includes('data-vb-self-onboard'), false);
  const cbStart = studentHtml.indexOf('async function vbHandleOAuthCallback()');
  const cbEnd = studentHtml.indexOf('(function initVocaBridgeConnectHub()', cbStart);
  const cb = studentHtml.slice(cbStart, cbEnd);
  assert.ok(cb.includes('const roleRes = await vbRoleResolveSession(Object.assign({}, cfg, sess));'));
  assert.ok(cb.includes("sess.role = roleRes.ok ? roleRes.role : 'student';"));
  assert.ok(cb.includes("if (roleRes.ok && sess.role === 'tutor')"));
  assert.ok(cb.includes('vbRoleMergeSession(\'tutor\', state.cloudSync);'));
  assert.ok(cb.includes("location.replace('/tutor/');"));
  assert.ok(cb.includes("if (VB_HUB_ROLE === 'student' && pendingCode)"));
  assert.ok(cb.includes('await vbLinkStudentWithInvite(pendingCode'));
  // 페이지 로드 가드: 승인된 선생님 세션이면 /tutor/ 로
  const boot = studentHtml.slice(studentHtml.indexOf('// Initial boot'), studentHtml.indexOf('// Safe PWA Service Worker Registration'));
  assert.ok(boot.includes('vbRoleResolveSession(state.cloudSync)'));
  assert.ok(boot.includes("if (r.ok && r.role === 'tutor')"));
  assert.ok(boot.includes("location.replace('/tutor/')"));
  // 두 앱 모두 공유 모듈이 주입되어 있다.
  assert.ok(studentHtml.includes('async function vbRoleResolveSession(cfg)'));
  assert.ok(tutorHtml.includes('async function vbRoleResolveSession(cfg)'));
});

test('약관·문서: 선생님 역할은 운영자 승인 이메일 화이트리스트로만 부여한다고 고지한다', () => {
  assert.equal(legalContent.includes('선생님 역할은 이용자가 앱에서 직접 개설할 수 있습니다'), false);
  assert.ok(legalContent.includes('선생님 역할은 운영자가 승인한 이메일 계정에만 부여되며'));
  assert.ok(legalContent.includes("export const VB_LEGAL_TERMS_VERSION = '1.1';"));
  assert.ok(legalContent.includes('이메일 화이트리스트'));
});

test('보안 검증 SQL 과 버전/서비스워커가 현재 버전 기준으로 갱신됐다', () => {
  assert.ok(rlsSql.includes('approved_tutor_emails'));
  assert.ok(rlsSql.includes('resolve_login_role'));
  const pkg = JSON.parse(read('package.json'));
  assert.match(pkg.version, /^11\.[6-9]\.\d+$/);
  const tag = pkg.version.split('.').slice(0, 2).join('-');
  for (const f of ['tutor/sw.js', 'student/sw.js']) {
    assert.ok(read(f).includes(`v${tag}`), `${f}: 서비스워커 캐시 이름이 v${tag} 로 갱신되지 않음`);
  }
});
