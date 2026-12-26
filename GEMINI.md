# GEMINI.md — VocaBridge 작업 인수인계

> 이 파일은 Gemini CLI / Gemini Code Assist가 VocaBridge 작업을 이어받기 위한 컨텍스트 파일입니다.
> 저장소 루트에 `GEMINI.md`로 두면 Gemini CLI가 자동으로 읽습니다.
> 기준 시점: 2026-12-25, v11.8.5 (메뉴 정리), package.json version 11.8.5

---

## 1. 프로젝트 한 줄 요약

**VocaBridge** = 토익(TOEIC) 어휘·문법 학습 앱. 선생님용 앱(`/tutor/`)과 학생용 앱(`/student/`) 두 개의 PWA로 구성되고, Supabase를 서버로 씁니다.

- 저장소: https://github.com/ChosunEngineering/vocabridge (비공개, 기본 브랜치 `main`)
- 운영 주소: https://vocabridge.vercel.app
  - 학생: https://vocabridge.vercel.app/student/
  - 선생님: https://vocabridge.vercel.app/tutor/
- 배포: Vercel. **`main`에 푸시되면 자동으로 운영에 배포**됩니다.
- `ubiquitous-waffle` 저장소는 무관한 다른 프로젝트(철도 시뮬레이션)입니다. VocaBridge 코드를 거기에 올리지 마세요.

## 2. 사용자(오너) 방침 — 반드시 지킬 것

1. **언어**: 사용자와는 한국어로 대화합니다. 앱 안 문구도 한국어(쉬운 말)로 씁니다.
2. **토익 전용**: 문항은 토익식만 만듭니다. 문법·어휘 문항은 **토익 Part 5 형식(빈칸 4지선다 + '모름')**. 수능 형식·수능 분류·수능 문구는 넣지 않습니다.
3. **디자인은 C안(모던, 세련, 촌스럽지 않게)**
   - 회색 바탕 + 흰 면, 주 색상은 코발트 `#3258C4` 하나, 정답 초록 `#227A54`, 오답 빨강 `#C23D32`만 보조로.
   - 보라 그라데이션·반투명 블러·이모지·과한 rounded 금지. 글꼴은 Pretendard 하나.
   - 시험 중 고른 답은 코발트색. 초록/빨강은 채점 뒤에만.
   - 점수·연속 기록 같은 게임 요소는 넣지 않습니다.
   - **값은 `docs/design-standard.md`의 표에 있는 것만 씁니다.** 글자 6종, 굵기 3종, 모서리 4종. 어기면 `npm test`가 실패합니다. 새 화면은 `shared/base-ui.css`의 `u-` 부품으로 짭니다.
4. **파일 요청 시 디버깅 설명은 최소화하고 결과물(파일)부터 줍니다.** 디버깅은 사용자가 따로 요청합니다.
5. **작업 흐름 = 브랜치 → PR → 사용자가 머지.** `main`에 직접 푸시하면 바로 운영 배포되므로 하지 않습니다.
   - PR을 열면 Vercel이 PR 댓글에 미리보기 주소(`vocabridge-git-<브랜치>-chosunengineering.vercel.app`)를 남깁니다.
   - 운영 DB(Supabase) 변경, 대량 삭제처럼 되돌리기 어려운 일은 사용자 승인 후에만.
6. **비밀값 금지**: Supabase service key, OAuth secret, DB 비밀번호 등은 코드·문서·커밋에 넣지 않습니다. `.env`는 커밋하지 않습니다(`.env.example`만 있음).
7. 새 객관식 문항 화면을 만들면 **5번째 선지 '모름'**(오답 처리, 숫자키 5)을 반드시 같이 붙입니다(아래 4장 참고).

## 3. 기술 구성

- 프레임워크 없음. **각 앱이 단일 `index.html`(약 2MB)** 에 HTML·CSS·JS가 모두 들어 있습니다.
  - 파일이 매우 크므로 통째로 읽거나 통째로 다시 쓰지 말고, `grep`으로 위치를 찾아 **필요한 부분만 수정**하세요.
- Tailwind CSS 3.4.17: `npm run build` 때 컴파일해 HTML 안에 넣습니다(배포본은 CDN 안 씀).
- 아이콘: lucide (CDN)
- 학습 스케줄러: FSRS-6 (ts-fsrs MIT 포팅, `shared/fsrs-engine.mjs`)
- 서버: Supabase (Auth, Postgres + RLS, Edge Functions)
- 로그인: **Google 로그인만 노출** (v10.5). 카카오·이메일 로그인 코드는 남아 있지만 `data-vb-auth-off` + `hidden`으로 숨김. PKCE 방식(`shared/social-auth.mjs`).
- 소셜 가입은 기본 student 역할. **교사 역할은 운영자가 DB 화이트리스트(`approved_tutor_emails`, 마이그레이션 010)에 넣은 이메일만 부여**됩니다. 로그인 완료 시 `resolve_login_role()` 이 `auth.jwt() ->> 'email'` 로 역할을 확정해 `tutor` 면 `/tutor/`, 아니면 `/student/` 로 이동합니다. 앱에는 선생님 인증 신청·셀프 온보딩 UI가 없고, `/tutor/` 는 클라이언트 가드(`vbGuardTutorPage`)로 보호됩니다. `become_tutor()` 도 화이트리스트 이메일만 승격합니다.
- **무료 서비스**: 요금제·구독·학생 수 한도 없음. 학생 수 쿼터 트리거는 마이그레이션 009에서 해제.
- Node 20 이상.

### 디렉터리

```text
vocabridge/
├── tutor/            # 선생님 PWA: index.html, sw.js, manifest, data/*.json, 아이콘
├── student/          # 학생 PWA: 같은 구성
├── shared/           # 두 앱 공통 코드의 "단일 원본" (*.mjs, *.css)
├── supabase/
│   ├── migrations/   # 001 → 011 순서대로 적용
│   ├── functions/    # submit-exam(서버 재채점), billing-webhook(HMAC), kokoro-tts
│   └── schema.sql
├── server/           # TTS 프록시 예제(Cloudflare Workers)
├── scripts/          # sync-shared.mjs, build.mjs, verify_staging.sh
├── tests/            # unit / security(RLS SQL) / e2e(Playwright)
├── docs/             # 배포 런북, 보안 모델, 동기화 프로토콜, 소셜 로그인 설정 등
├── dist/             # 빌드 산출물(Vercel 배포 대상, 커밋되어 있음)
├── index.html        # 루트: 통합 로그인 화면 (Google 계속하기 + 약관 동의 게이트 + /legal/ 링크)
└── vercel.json       # buildCommand=npm run build, outputDirectory=dist
```

### shared/ 단일 원본 규칙 (중요)

`shared/` 파일은 `npm run sync`가 두 앱 `index.html`의 마커 구간에 그대로 주입합니다.

- JS 마커: `/* @vb-shared:<모듈>:begin */` … `/* @vb-shared:<모듈>:end */`
- CSS 마커: `/* @vb-shared-css:<모듈>:begin */` … `/* @vb-shared-css:<모듈>:end */`
- JS 모듈: vocab-forms, korean-text, fsrs-engine, grammar-engine, grammar-ui, study-plan, today-ui, report-ui, nav-ui, social-auth, login-role, responsive-ui, live-room, writing-feedback, legal-content, legal-ui
  - 루트 `index.html`은 `social-auth`, `login-role`, `legal-content`, `legal-ui` 와 CSS `social-auth`, `legal-ui` 만 주입받습니다(`scripts/sync-shared.mjs` 의 TARGETS).
- CSS 모듈: grammar-ui, today-ui, report-ui, nav-ui, social-auth, responsive-ui, legal-ui

**규칙**: 공통 로직은 `index.html` 마커 구간을 직접 고치지 말고 `shared/*.mjs|css`를 고친 뒤 `npm run sync`. `npm run build`는 불일치가 있으면 실패합니다.
새 공통 모듈을 추가하면 `scripts/sync-shared.mjs`의 `MODULES`/`CSS_MODULES`와 두 HTML에 마커를 같이 추가하세요.

앱 한쪽에만 있는 기능(예: 선생님 '학생 관리' 탭)은 해당 `index.html`에 직접 있습니다.

## 4. 주요 기능과 위치

| 기능 | 위치 |
|---|---|
| 단어 3,589개, 토익 분류(관용표현 포함) | 각 앱 `index.html` 안 데이터, `data/toeic-pdf-pack.json`, `data/corpus-tiers.json` |
| 교재 부록 워드북(Vol.1~4 · Unit 01~16, 446개 = 핵심 어휘 299 + 관용표현 147) | `data/grammar-wordbook-pack.json`, 각 앱 `index.html`(`WORDBOOK_CATEGORY`·`WORDBOOK_UNITS`·`loadGrammarWordbookPack`·`vbWordbookMatches`/`vbWordbookScopeIds`, 모달 `#af-scope`) |
| 『토익 영단어』 122쪽 PDF 팩(4,346개 = 핵심 어휘 3,479 + 관용표현 867) | 단일 원본 `shared/toeic-122p-pack.json`(→ `tutor/data/`·`student/data/` 동기화), `scripts/build_toeic_122p_pack.py`(추출·`--verify`), 각 앱 `index.html`(`TOEIC122_CATEGORY`·`TOEIC122_SECTIONS`·`TOEIC122_TOPICS`·`TOEIC122_SUBCATS`·`loadToeic122Pack`·`vbToeic122Matches`/`vbToeic122ScopeIds`·`vbFilterPanelHtml`, 모달 `#af-scope-group` + `#af-scope`) |
| 분류 목록 `CAT_LIST` (index 6 = '관용표현') | 각 앱 `index.html` |
| 예전 저장 분류 자동 이전 `LEGACY_CAT_MAP` | 각 앱 `index.html` |
| 예문 빈칸 = Part 5식 보기(같은 형태), '모름' 상수 `VB_DONT_KNOW`, `vbIsDontKnow`, `vbExamDontKnowBtn` | `shared/vocab-forms.mjs` |
| 문법 31단원·630문항, 세트, 모의(30문항 10분), 복습 | `shared/grammar-engine.mjs` |
| 문법 화면, `grammarDontKnowBtn`, `.vb-g-opt-dk` | `shared/grammar-ui.mjs/.css` |
| FSRS-6 스케줄러 | `shared/fsrs-engine.mjs` |
| 오늘의 학습(학생) | `shared/study-plan.mjs`, `shared/today-ui.*` |
| 선생님 결과 분석 | `shared/report-ui.*` |
| 단어 미리보기 창·뒤로가기 처리 | `shared/nav-ui.*` |
| 학생 듣기 탭(LC Part 1~4), 자료와 음성 만드는 법 | `shared/listen.*`, `shared/lc-pack.json`, `scripts/listening/`, `docs/listening.md` |
| 기기별 반응형 보정 | `shared/responsive-ui.*` |
| Google 로그인(PKCE) · 약관 동의 게이트 | `shared/social-auth.*`, `shared/legal-*` |
| P2P 실시간 방 세션 토큰·결과 재채점 | `shared/live-room.mjs` |
| 시험 정답 가리기(내기 전 문항) | `shared/exam-mask.mjs`, 마이그레이션 013, `docs/exam-answer-protection.md` |
| 자체 영작 점검(문법·철자·구문) | `shared/writing-feedback.mjs` |
| 통합 로그인·역할 분기·선생님 가드 | 루트 `index.html`, `shared/login-role.mjs` (`vbRoleResolveSession`, `vbRoleDestination`), 앱 OAuth 콜백·`vbGuardTutorPage` |
| 선생님 이메일 화이트리스트(010) | `supabase/migrations/010_v116_tutor_email_allowlist.sql` (`approved_tutor_emails`, `resolve_login_role`, `become_tutor` 잠금) |
| 선생님 '학생 관리' 탭 (`tutorTab 'students'`, `renderTutorRoster`, `vbRoster*`) | `tutor/index.html` |
| 서버 재채점(문법 `qType:'grammar'`, 키 `g단원:번호`) | `supabase/functions/submit-exam` |

### 주의할 점
- 단어 번호(`wx-N`, `pdf-N`)는 학생 복습 기록과 연결됩니다. 지운 단어는 `null` 자리로 남기고 번호를 당기지 마세요. 새 행은 끝에만 추가.
- 앱 커스텀 CSS가 컴파일된 Tailwind보다 뒤에 있어, 같은 우선순위면 `lg:hidden` 등이 덮일 수 있습니다.
- 서비스워커(`sw.js`) 캐시 이름은 버전을 올릴 때 같이 바꿉니다.
- `dist/build-manifest.json` 머지 충돌은 `npm run build`로 다시 만들면 됩니다.
- 서드파티 코드: GPL/AGPL 코드는 복사하지 않습니다. 출처는 `THIRD_PARTY_NOTICES.md`에 기록.

## 5. 명령어

```bash
npm install          # tailwindcss(빌드), @playwright/test(E2E)
npm run sync         # shared/* → 두 앱 index.html 주입
npm run build        # sync 불일치 검사 → dist/ 생성 (Tailwind 컴파일 내장)
npm test             # 단위 테스트 + 회귀 테스트(tests/unit/*)
npm run test:e2e     # Playwright E2E
npm run test:oauth   # 가짜 Supabase로 소셜 로그인 왕복 브라우저 검증(dist 필요)
```

변경 후 최소 확인 순서: `npm run sync && npm run build && npm test`.
버전을 올리면 `package.json` version, `README.md` 맨 위 변경 사항, `sw.js` 캐시 이름을 같이 갱신합니다.

## 6. Supabase

- 운영 프로젝트 ref: `hvhnapepzrtnpxwvbmat` (공개 URL의 일부일 뿐 비밀 아님. 키는 여기 적지 않음)
- 마이그레이션은 `supabase/migrations/` 001 → 011 순서. **009·010·011 모두 운영 적용 완료(2026-12-21)** — `approved_tutor_emails`(RLS·비공개, 초기 0건), `resolve_login_role()`, `become_tutor()` 화이트리스트 잠금, `011_v117_fix_service_role_guc_check.sql`은 `submit_exam_result_tx`·`process_billing_webhook_tx`·`promote_user_to_tutor`·`prevent_profile_role_change`의 service_role 판별을 `request.jwt.claim.role` → `request.jwt.claims` JSON + `auth.role()` 이중 호환으로 교체(호스팅 PostgREST가 구형 GUC를 비워 두어 시험 제출이 500으로 실패하던 문제). 운영자가 SQL 편집기에서 직접 선생님 이메일을 등록합니다.
- **012** (`tutor_reissue_invite`·`tutor_unlink_student` 의 search_path 에 extensions 추가)는 2026-12-26 운영 적용 완료. **013** (시험 정답 보호, `exam_answer_keys`)은 앱을 먼저 올린 뒤 적용합니다. 순서와 되돌리기: `docs/exam-answer-protection.md`.
- 새 마이그레이션은 `011_...sql`처럼 번호를 이어 추가하고, 운영 적용은 Supabase SQL 편집기에서 실행합니다. 적용 전 백업(`pg_dump`) 안내를 같이 주세요.
- 서버 학생 수 한도: 없음(v11.4에서 004 quota 트리거 해제). `subscriptions`·`billing_webhook_events` 테이블은 이력 보존용으로만 남아 있습니다.
- RLS 격리 검증 SQL: `tests/security/rls_verification.sql`, 스테이징 검증: `scripts/verify_staging.sh`.
- Google OAuth: GCP 프로젝트에 OAuth 클라이언트 설정 완료, Supabase Google provider 켜짐. 리디렉트 URL은 `https://<ref>.supabase.co/auth/v1/callback`.

## 7. 최근 변경 이력

| 버전 | 날짜 | 내용 | PR |
|---|---|---|---|
| v11.8.4 | 2026-12-25 | 소리별 발음 채점(기기 안에서 HuBERT 음소 인식)·발음 가이드 39개·녹음 음성 파일(`media/`), 예문 오타 36가지 수정. `docs/pronunciation.md` | |
| v11.8.5 | 2026-12-25 | 메뉴를 `vbMenuItems` 한 목록으로 통일(학생 4개, 선생님 5개), 숨어 있던 연습·Part 6 지문 노출, 지난 결과 보기, 중복 단어 추가 확인 | |
| v11.8.3 | 2026-12-24 | 실기능 점검 결함 수정: 로그인 만료 제출 보관·전송 큐 보존·403 로그아웃 방지, 서버 시각/마감일 현지 시간(`vbLocalStamp`), 교사 응시 대기·이름 변경·학생 검색 IME, 시험 200단어 상한, 중복 정리·JSON/CSV 불러오기, `vbIsSpellable`, 로그아웃 확인, 백업 토큰 제외, 테스트 `v1183_real_function_qa.test.mjs` | |
| v11.8.2 | 2026-12-21 | 교사·학생 계정 전환 데이터 격리: 역할 저장소 `ownerUserId` 가드·부팅 `vbAccountGuardOnBoot()`·`vbResetAccountScopedData()`(학생/시험/결과/로스터/메모/fsrs/grammar/dailyLog/큐/버스 전수 초기화, UI 설정 유지), 로그아웃 시 완전 초기화, 루트 `vbRoleMergeSession` userId 불일치 시 계정 데이터 삭제, `vbApplyCloudSession`·`vbAccountEpoch` 응답 폐기, `readSharedBus` ownerUserId 가드, 401/403 토큰 1회 갱신(`vbAuthedFetch`·`vbRefreshCloudTokenOnce`)과 좀비 세션 정리(`vbHandleAuthExpired`·재로그인 배너), `pullAutoSync` SSOT 유령 데이터 정리(syncQueue 예외), SW `controllerchange` 1회 새로고침, `v1182_account_isolation.test.mjs` 추가 | |
| v11.8.1 | 2026-12-21 | DAY 1·2·3 빈 결과 버그 수정: `getWordsForCurrentScope()` 스코프 기준 DAY 30개 슬라이스, `vbScopeMaxDay()`/`vbDaySelectOptionsHtml()` 동적 DAY 옵션·`vbNormalizeDayFilter()` 자동 리셋, `day-range-modal` 스코프 기준 출제(`vbDayScopeInfo()`·`vbDayRangePool()`·`#day-range-scope-note`), 상단 필터 3단 컴팩트 개편(`#bank-group-tabs` 모바일 2×2, `#t122-section-select`·`#t122-topic-select`/`#t122-sub-select`·`#core-category-select`·`#wordbook-vol-select`/`#wordbook-unit-select`), 품사 `기타` 배지 숨김(`vbHideGenericPos()`), `v1181_day_filter_and_compact_ui.test.mjs` 추가 | |
| v11.8.0 | 2026-12-21 | 『토익 영단어』 122쪽 PDF 전수 추출(4,346개: 어휘 3,479 + 관용표현 867, 주제별 01~20·관용표현·DAY 21~23·기출 날짜별·기출 리뷰·실전 정리) → `shared/toeic-122p-pack.json` + `scripts/build_toeic_122p_pack.py`, 단어장 상위 그룹(전체/기본 핵심/토익 영단어 122p/교재 워드북)→세부 카테고리 2단계 UI·`vbFilterPanelHtml`, `#assign-modal` 상위 그룹+세부 범위 2단계, `sync-shared.mjs` DATA_FILES·`build.mjs` APP_FILES에 `data/toeic-122p-pack.json` 추가, SW 캐시 `v11-8-0`, `v118_toeic_master_categories.test.mjs` | |
| v11.7.2 | 2026-12-21 | 학생 받은 시험 UX·즉시 동기화: `받은 시험`을 임시 저장 배너 바로 아래 최상단으로 올리고 내 이름·방 코드·시험 코드는 보조 카드로 이동, 미응시 먼저·최신순 정렬(`vbSortAssignments`)과 `created_at.desc` 역순 버그 수정, 기존 시험의 서버 `submitted`→`completed`·내용 갱신 반영, 창 포커스/탭 복귀/받은 시험 탭 클릭 시 1.5초 쿨다운 즉시 동기화(`vbRequestImmediateSync`), 첫 로딩 표시(`syncLoading`), 헤더 동기화 상태 뱃지·새로고침 버튼·전체/미응시/완료 필터 칩 | |
| v11.7.1 | 2026-12-21 | 시험 제출 500 수정: 마이그레이션 011(4개 함수 service_role JWT GUC를 `request.jwt.claims` JSON + `auth.role()` 이중 호환으로 교체, 운영 적용 완료), 클라이언트 `postResultToCloud`/`autoPushResult` 서버 오류(HTTP status·error) 구분·409 중복 성공 처리·5xx 제한 재시도·`submitExam` 전송 전 토스트 정정 | |
| v11.7.0 | 2026-12-21 | 교재 부록 워드북(Vol.1~4 · Unit 01~16) 카테고리 추가: `grammar-wordbook-pack.json` 446개(핵심 어휘 299·관용표현 147) 전수 추출·`bookSource`/`bookVol`/`bookUnit` 메타, 단어장 Vol/Unit 칩 필터, `#assign-modal` 출제 범위·카테고리 선택(현재 선택·필터 결과·교재 워드북 전체·Vol.1~4·Unit 01~16)과 미리보기·단어 수 즉시 갱신 | |
| v11.6.1 | 2026-12-21 | QA 결함 수정: M1 허브 첫 로드 초대코드 자동 로딩, M2 `resolve_login_role` 6초 타임아웃+가드 fail-closed, M3 앱 부팅 시 동의 기록 재시도(`syncedAt`), M4 학생 전환 역할 정규화, L1~L7(루트 다크 CSS·pageshow busy·500 안내·터치 타깃·온보딩 Esc·날짜 입력·`?code=` 정리) | |
| v11.6 | 2026-12-21 | 통합 첫 화면 로그인(Google 하나 + 약관 동의 게이트 + `/legal/`), 로그인 후 `resolve_login_role()` 자동 모드 분기, `/tutor/` 가드, 선생님 이메일 화이트리스트(마이그레이션 010, 셀프 온보딩 UI 제거), 약관 1.1 | |
| v11.5 | 2026-12-10 | 1단어 카드 화면 맞춤(휴대폰에서 평가 버튼이 뜻을 덮던 문제), FSRS 직전 평가 안내, 시험 답안 현황·응시 중 탭 숨김·나가기/이어서 응시, 미응답 카운트 버그, 오답 복습 동선, 쉐도잉 화면, 영작 철자 제안 정확도, 한국어 조사 처리, 어휘 데이터 오타·깨진 셀 정제, 오답 보기 품질 | |
| v11.4 | 2026-12-09 | 무료 서비스 전환(요금제·학생 수 한도 제거, 마이그레이션 009), 교사 셀프 온보딩 RPC, 이용약관·개인정보처리방침·만 14세 미만 동의, P2P 세션 토큰·결과 재채점, 외부 문법 API 제거·자체 영작 엔진, CSP·SRI 보안 헤더 | |
| v11.3 | 2026-12-09 | A4 인쇄 정상화(회색 배경·중복 헤더·`comply comply`), 첫 화면 예시 학생·시험 제거, 어휘 짝꿍/파생어/`a)`·교재 출처 태그 정제, 문항 수 630 통일, 라벨 대비 AA | |
| v11 | 2026-12-05 | 선생님 '학생 관리' 탭: 추가·수정·초대코드(12자리) 재발급·연결 해제·삭제(학생 카드만, Google 계정·결과 유지). 마이그레이션 008(RPC `tutor_list_students`/`tutor_reissue_invite`/`tutor_unlink_student` + `auth_user_id` 위조 방지 트리거) | #3 머지 |
| v10.7 | 2026-12-05 | 모든 객관식에 5번째 선지 '모름'(오답 처리, 숫자키 5) — 문법 연습·복습·모의·Step0·Part6, 시험 5유형, 적응형 진단 | #2 머지 |
| v10.6 | 2026-12-05 | '관용표현' 카테고리: 전치사 숙어·구동사·연어 통합(원본 구글 시트 '토익 영단어' 전체) | #1 머지 |
| v10.5 | 2026-12-04 | 로그인 간편화 — Google 버튼 하나만 | |
| v10.4 | 2026-12-04 | 기기 8종 반응형·사용성, `/` 검색, Esc 닫기 | |
| v10.3 | 2026-12-04 | 로그인 계정 카드, 저장 실패 알림, 접근성, 터치 영역 | |
| v10.2 | 2026-12-04 | Google·카카오 로그인(PKCE) | |
| v8.1 | 2026-12-02 | 단어 미리보기 창, 뒤로가기 안내창 | |
| v8 | 2026-12-01 | 토익 전용 정리, 단어 3,589개, 문법 31단원 620문항, 오늘의 학습, 결과 분석 | |
| v5~v7 | ~2026-12-01 | 디자인 C안, FSRS-6, 문법 탭 | |

자세한 내용은 `README.md`(버전별 변경 사항)와 `docs/`를 보세요.

## 8. 참고 자료(저장소 밖)

- 단어 원본: 구글 시트 '토익 영단어'(사용자에게 공유된 다른 계정 소유 시트). 탭 1-15, 21-30, 박혜원(구동사·Collocation), 전치사숙어 등. 앱의 `data/toeic-pdf-pack.json`은 이 시트를 가져온 것(행 순서 = `pdf-N` id).
- 구글 드라이브 프로젝트 폴더: https://drive.google.com/drive/folders/1FXv0TujL1L2iScG21PXnclPY0JFky9nK
- 예전 버전 zip·화면 캡처·디자인 제안서는 Claude 프로젝트 파일(`vocabridge-debug/`)에 있었고, 현재 기준 소스는 **GitHub main**입니다.

## 9. Gemini에게 일을 시킬 때 (사용 방법)

1. 저장소를 받습니다: `git clone https://github.com/ChosunEngineering/vocabridge && cd vocabridge`
2. 이 파일을 저장소 루트에 `GEMINI.md`로 둡니다(이미 있으면 그대로). Gemini CLI는 실행 폴더의 `GEMINI.md`를 자동으로 읽습니다. `/memory show`로 읽혔는지 확인할 수 있습니다.
3. `npm install` 후 `gemini` 실행.
4. 요청 예시
   - "새 브랜치 `feat/xxx`를 만들고, GEMINI.md 규칙대로 학생 앱 오늘의 학습에 ○○ 기능을 추가해서 PR까지 올려줘."
   - "shared/grammar-engine.mjs에 토익 Part 5 문항 10개를 ○○ 단원에 추가해줘. '모름' 선지 규칙 지켜."
   - "운영 사이트 /student/ 에서 ○○가 안 돼. 원인 찾아서 고쳐줘."
5. Gemini가 지켜야 할 작업 순서
   - 브랜치 생성 → 수정(`shared/` 먼저) → `npm run sync && npm run build && npm test` → 커밋 → PR → 사용자가 머지.
   - 대용량 `index.html`은 부분 수정만.
   - DB 변경은 새 마이그레이션 파일 + 사용자 수동 적용 안내.

---
_이 파일을 갱신할 때는 7장(변경 이력)과 맨 위 기준 시점을 같이 고쳐 주세요._
