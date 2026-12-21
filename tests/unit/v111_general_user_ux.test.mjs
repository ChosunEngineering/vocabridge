import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
  vbIsInAppBrowser,
  vbInAppBrowserLabel,
  vbNormalizeInviteCode,
  vbBuildStudentInviteLink,
  vbFormatStudentInviteMessage
} from '../../shared/social-auth.mjs';
import { summarizeWrongAnswers, frequentWrongWords } from '../../shared/report-ui.mjs';
import { VB_DONT_KNOW } from '../../shared/vocab-forms.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function extractAsyncFn(source, fnName) {
  const start = source.indexOf(`async function ${fnName}(`);
  assert.notEqual(start, -1, `async function ${fnName} not found`);
  let depth = 0;
  let open = false;
  for (let i = start; i < source.length; i += 1) {
    if (source[i] === '{') { depth += 1; open = true; }
    else if (source[i] === '}') {
      depth -= 1;
      if (open && depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed function ${fnName}`);
}

test('A-1: vbIsInAppBrowser detects Korean/social WebViews and ignores standard browsers', () => {
  const inAppUAs = [
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.8.1', '카카오톡'],
    ['Mozilla/5.0 (Linux; Android 14; SM-S928N Build/UP1A; wv) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.6.2)', '네이버 앱'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 330.0.0.14.92', '인스타그램'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/460.0.0.34.89]', '페이스북'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1 Line/14.6.0', '라인(LINE)'],
    ['Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A; wv) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36', '앱 안 브라우저']
  ];
  for (const [ua, label] of inAppUAs) {
    assert.equal(vbIsInAppBrowser(ua), true, `Expected in-app=true for ${ua}`);
    assert.equal(vbInAppBrowserLabel(ua), label);
  }

  const standardUAs = [
    '',
    null,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.6422.80 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Whale/3.26.244.21 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  ];
  for (const ua of standardUAs) {
    assert.equal(vbIsInAppBrowser(ua), false, `Expected in-app=false for ${ua}`);
  }
});

test('C-1 & B-4: vbNormalizeInviteCode handles spaces, hyphens, lowercase, URLs, and full share text', () => {
  assert.equal(vbNormalizeInviteCode(''), '');
  assert.equal(vbNormalizeInviteCode('   '), '');
  assert.equal(vbNormalizeInviteCode('a1b2-c3d4 e5f6'), 'A1B2C3D4E5F6');
  assert.equal(vbNormalizeInviteCode('  ab12_cd34-ef56 '), 'AB12CD34EF56');
  assert.equal(vbNormalizeInviteCode('https://vocabridge.vercel.app/student/?invite=ab12-cd34-ef56&utm_source=kakao'), 'AB12CD34EF56');

  const link = vbBuildStudentInviteLink('https://vocabridge.vercel.app/tutor/index.html?tab=students', 'ab12-cd34-ef56');
  assert.equal(link, 'https://vocabridge.vercel.app/student/?invite=AB12CD34EF56');
  const shareMsg = vbFormatStudentInviteMessage({ studentName: '김민준', inviteCode: 'ab12cd34ef56', link });
  assert.ok(shareMsg.includes('김민준'));
  assert.ok(shareMsg.includes(link));
  assert.ok(shareMsg.includes('AB12CD34EF56'));
  assert.equal(vbNormalizeInviteCode(shareMsg), 'AB12CD34EF56');
  assert.equal(vbNormalizeInviteCode('[VocaBridge] 홍길동 학생 초대\n초대코드: 9f8e-7d6c-5b4a'), '9F8E7D6C5B4A');
});

test('B-3: report-ui summarizeWrongAnswers & frequentWrongWords separate 모름 from mispicked/blank answers', () => {
  const details = [
    { wordId: 'w1', word: 'comply', meaning: '준수하다', userAns: 'comply', isCorrect: true },
    { wordId: 'w2', word: 'postpone', meaning: '연기하다', userAns: VB_DONT_KNOW, isCorrect: false },
    { wordId: 'w3', word: 'allocate', meaning: '배정하다', userAns: 'cancel', isCorrect: false },
    { wordId: 'w4', word: 'confirm', meaning: '확인하다', userAns: '(미응답)', isCorrect: false },
    { wordId: 'w2', word: 'postpone', meaning: '연기하다', userAns: 'approve', isCorrect: false }
  ];
  const sum = summarizeWrongAnswers(details);
  assert.equal(sum.totalWrong, 4);
  assert.equal(sum.dontKnowCount, 1);
  assert.equal(sum.blankCount, 1);
  assert.equal(sum.mispickedCount, 2);
  assert.equal(sum.dontKnow[0].word, 'postpone');

  const fw = frequentWrongWords([{ kind: 'vocab', details }]);
  const p = fw.find((x) => x.word === 'postpone');
  assert.equal(p.n, 2);
  assert.equal(p.dontKnow, 1);
  const a = fw.find((x) => x.word === 'allocate');
  assert.equal(a.n, 1);
  assert.equal(a.dontKnow, 0);
});

test('B-1: vbRosterSave rolls back ghost student and suppresses success toast on quotaExceeded', async () => {
  const tutorHtml = read('tutor/index.html');
  const fnSrc = extractAsyncFn(tutorHtml, 'vbRosterSave');
  const toasts = [];
  const state = {
    students: [
      { id: 's1', name: '학생1', cloudId: 'u1' },
      { id: 's2', name: '학생2', cloudId: 'u2' },
      { id: 's3', name: '학생3', cloudId: 'u3' }
    ],
    activeStudentName: '학생1',
    cloudSync: { url: 'https://x.supabase.co', userId: 't1', accessToken: 'tok', role: 'tutor' }
  };
  const ctx = vm.createContext({
    state,
    vbRoster: { needsMigration: false },
    vbRosterFind: (id) => state.students.find((s) => s.id === id),
    vbRosterPatchCloud: async () => true,
    vbRosterRenameRefs: () => {},
    vbRosterRefresh: () => {},
    isCloudAuthenticated: () => true,
    saveState: () => {},
    showToast: (msg, kind) => toasts.push({ msg, kind }),
    ensureCloudStudentId: async () => {
      toasts.push({ msg: '무료 요금제는 서버에 학생 3명까지 연결할 수 있어요.', kind: 'error' });
      return { ok: false, quotaExceeded: true };
    }
  });
  vm.runInContext(fnSrc, ctx);
  const ok = await ctx.vbRosterSave('', '학생4', '850점', '');
  assert.equal(ok, false);
  assert.equal(state.students.length, 3, '4th student must be rolled back when cloud quota is exceeded');
  assert.equal(state.activeStudentName, '학생1');
  assert.equal(toasts.filter((t) => t.kind === 'success').length, 0, 'Must NOT emit conflicting success toast');
  assert.equal(toasts.filter((t) => t.kind === 'error').length, 1);
});

test('A-2, A-4, C-2, C-6: version parity, Design C color hygiene, and zero developer jargon in UI', () => {
  const pkg = JSON.parse(read('package.json'));
  const rootHtml = read('index.html');
  const readme = read('README.md');
  const stuSw = read('student/sw.js');
  const tutSw = read('tutor/sw.js');
  const majorMinor = pkg.version.split('.').slice(0, 2).join('.'); // e.g. 11.1
  const swTag = majorMinor.replace('.', '-'); // e.g. 11-1

  // v11.5.2: index.html 푸터도 package.json 의 전체 버전(v11.5.1)과 일치시킨다.
  assert.ok(rootHtml.includes(`<footer>VocaBridge v${pkg.version}</footer>`), 'index.html footer matches package.json version');
  assert.ok(readme.startsWith(`# VocaBridge v${majorMinor}`), 'README.md top heading matches package.json major.minor');
  assert.ok(stuSw.includes(`vocabridge-student-v${swTag}`), 'student/sw.js cache matches version');
  assert.ok(tutSw.includes(`vocabridge-tutor-v${swTag}`), 'tutor/sw.js cache matches version');

  const uiFiles = ['index.html', 'student/index.html', 'tutor/index.html', 'shared/grammar-ui.mjs', 'shared/nav-ui.css', 'shared/social-auth.mjs', 'shared/report-ui.mjs'];
  const bannedPhrases = [
    '#059669',
    '새 버전(v8.5)',
    '마이그레이션 008',
    '008_v11_tutor_roster.sql',
    '학생 레코드(UUID)',
    '실시간 P2P 모듈(PeerJS)',
    '서버형 AI 성우(Kokoro-82M)',
    'IndexedDB 백업에서',
    '반복 오답(거머리)',
    '② 탭에서',
    'Google 또는 카카오로 로그인하면',
    'OCR 엔진 로딩 실패',
    '사진 OCR 인식에 실패'
  ];
  for (const rel of uiFiles) {
    const nonComment = read(rel)
      .split('\n')
      .filter((l) => !/^\s*(\/\/|\/\*|\*|<!--)/.test(l))
      .join('\n');
    for (const phrase of bannedPhrases) {
      assert.equal(nonComment.toLowerCase().includes(phrase.toLowerCase()), false, `${rel} still contains banned token/jargon: ${phrase}`);
    }
  }
});
