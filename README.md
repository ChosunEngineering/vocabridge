# VocaBridge v11.8.5 — 메뉴와 선생님 화면 정리

## v11.8.5 변경 사항
- 메뉴는 `shared/nav-ui.mjs`의 `vbMenuItems` 한 곳에서 정합니다. 휴대폰 아래 메뉴와 PC 왼쪽 메뉴가 같은 목록을 쓰고 화면 크기에 따라 개수가 바뀌지 않습니다. 학생: 오늘·단어·문법·복습. 선생님: 단어장·결과·학생·수업·문법.
- 발음 연습, 영작 첨삭, 지문 독해, 3분 진단은 단어 화면의 '연습'에 모았습니다. Part 6 지문은 문법 첫 화면에서 바로 엽니다.
- 마친 시험은 '결과 보기'로 다시 열 수 있습니다. 단어장에 이미 있는 단어를 추가하면 먼저 묻습니다.
- 선생님 앱의 단어장·결과·학생·수업 화면과 모든 창을 공용 부품(`shared/base-ui.css`의 `u-*`)으로 다시 만들었습니다. 창은 `u-dialog`, `u-dhead`, `u-dbody`, `u-dfoot`을 씁니다.
- '큰 글씨'는 본문과 창을 1.15배로 키웁니다. 어두운 화면의 흐린 글자와 입력 칸 색을 고쳤습니다.
- 이름이 같은 학생이 있어도 '결과 보기'가 맞는 학생을 엽니다.

## 학생 듣기 탭 (자세한 설명: docs/listening.md)

- 토익 LC Part 1~4. 한 문제를 듣고 고르기 → 빈칸 받아쓰기 → 따라 말하기의 세 단계로 익힌다. 점수를 매기지 않고, 놓친 문제만 모아 다시 듣는다.
- 문장은 단어장 단어로 새로 썼다(`shared/lc-pack.json`). 기출이나 시판 교재의 문장, 사진, 음성은 쓰지 않는다. 음성은 미리 만든 파일이다(`media/audio/v1`).
- 학습 기록(`listenDone`, `listenMiss`, `listenAt`)은 선생님에게 보내지 않는다.

## v11.8.4 화면 정리 (자세한 설명: docs/design-standard.md)
- 글자 크기, 굵기, 모서리, 간격, 색을 기준표 하나로 통일. 기준은 KRDS, SEED, WCAG 2.2, Material 3에서 가져왔다.
- 학생 앱 화면을 공용 부품(`shared/base-ui.css`)으로 다시 구성. 한 화면에 주 버튼 하나, 모든 버튼 44px 이상.
- `tests/unit/design_standard.test.mjs`가 기준 밖 값을 막는다.

## v11.8.4 변경 사항 (자세한 설명: docs/pronunciation.md)
- **발음 채점**: 글자가 맞았는지만 보던 방식(0점 또는 100점)을 없애고, 소리마다 정확도를 채점합니다. 어떤 소리가 무엇으로 들렸는지와 고치는 법을 함께 보여 줍니다. 채점은 기기 안에서 하고 녹음을 보내지 않습니다.
- **발음 가이드**: 39개 소리의 입 모양과 혀 위치, 한국어 화자가 자주 틀리는 점을 정리했습니다. 말하기 전에는 그 단어의 주요 소리를, 말한 뒤에는 고칠 소리를 보여 줍니다.
- **음성**: 단어와 표현을 미리 녹음한 파일로 재생합니다. 학습을 시작할 때 20개를 미리 받아 둡니다.
- **예문 오타** 36가지를 고쳤습니다.
- **회귀 테스트**: `tests/unit/v1184_pronunciation.test.mjs` 추가.

## 학생 단어 탭

- 자료: 『토익 영단어』 20개 주제 = 기본·관용표현, 같은 주제로 묶은 나머지 단어 = 심화(`shared/word-net.json`: 주제별 심화 id, 단어 가족, 전치사별 뜻).
- 한 회 20개(`shared/word-learn.mjs`): 익히기 10초 → 영어 보고 뜻 → 뜻 보고 영어 → 뜻 보고 말하기. 막히면 5초 다시 보고 한 번 더, 또 막히면 이번 회에서 빼서 `state.wordHard`에 모은다. 10개가 모이면 '집중 복습'가 열린다(선택).
- 세 단계를 마친 단어만 파생어·전치사, 관용표현으로 이어지고(표현 확장), 실전 연습(빈칸·말하기·내 문장)이 따른다. 학습 중에는 이전 단어·이전 단계·처음부터로 되돌아갈 수 있다. 시험은 학생이 원할 때만.
- 단어 자료의 표기 기준: 가까운 뜻은 쉼표, 다른 뜻은 " / ", 보충 설명은 괄호. 같은 표제어는 모든 단어장에서 같은 뜻으로 표시한다(`tests/unit/word_home.test.mjs`가 검사).
- 자율 학습 기록(`wordSteps`, `wordHard`, 복습 현황)은 선생님에게 보내지 않는다. 선생님은 직접 낸 시험의 결과만 본다.

## v11.8.3 변경 사항 (실제 사용 흐름을 끝까지 실행해 찾은 결함 수정)
- **시험 제출**: 로그인이 만료된 채 제출한 결과를 전송 대기열에 보관해 다시 로그인하면 자동 전송합니다(예전에는 유실). 전송 중단 시 남은 항목과 새로 들어온 항목도 보존합니다. 선생님이 지운 시험을 제출(403)해도 로그아웃되지 않습니다. 다시 푼 시험은 "처음 제출한 결과가 보인다"고 정확히 안내합니다.
- **날짜·시간**: 서버 시각이 9시간 늦게 보이던 문제(`vbLocalStamp`)와 자정~오전 9시에 D-day·기본 마감일이 하루 어긋나던 문제(`planDayKey`)를 고쳤습니다.
- **교사 앱**: 동기화 후 응시 대기가 0건으로 보이던 문제(서버 `assigned`→`pending`), 학생 이름을 바꾸면 옛 이름으로 돌아가고 결과가 끊기던 문제(`vbRowStudentName`), 학생 검색의 한글 조합 깨짐을 고쳤습니다. 서버 채점 상한에 맞춰 한 시험은 최대 200단어로 제한합니다. 새 기기 첫 동기화에서 결과를 200건까지 받고 최신순으로 정렬합니다.
- **단어장**: 중복 정리는 교재 워드북·122p 단어를 건드리지 않고 확인 후 저장합니다. JSON 불러오기는 목록을 덮어쓰지 않고 합칩니다. CSV는 따옴표 안 쉼표와 한국어 엑셀(CP949)을 지원합니다.
- **출제**: 입력할 수 없는 표제어는 스펠링 대신 뜻 문제로 냅니다(`vbIsSpellable`). 무작위 선택에서 같은 단어가 두 번 나오지 않습니다.
- **로그아웃·백업**: 로그아웃 전에 지워지는 내용을 알리고 확인을 받습니다. 백업 파일에 로그인 토큰을 넣지 않고, 다른 계정의 백업은 복원하지 않습니다.
- **학생 화면**: 새 기기에서도 선생님 연결 상태를 서버에서 확인하고, 받은 시험 카드에 마감일을 표시합니다. 알림은 최대 2개만 겹칩니다.
- **회귀 테스트**: `tests/unit/v1183_real_function_qa.test.mjs` 추가.

# VocaBridge v11.8.2 — 교사·학생 계정 전환 시 학생/시험 데이터 완전 격리 · 토큰 만료 자동 복구 · 클라우드 SSOT 정합성

## v11.8.2 변경 사항 (계정 전환 데이터 격리 · 401 자동 복구/좀비 세션 정리 · SSOT 유령 데이터 제거 · SW 업데이트 안전 반영)
- **계정 종속 데이터 완전 격리 (`shared/login-role.mjs`, `tutor/index.html`, `student/index.html`, `index.html`)**: 같은 브라우저에서 A 계정 → 로그아웃 → B 계정으로 전환할 때 이전 계정의 학생·시험·결과·학습기록·메모가 남던 문제를 수정했습니다.
  - 역할 저장소(`vocabridge_tutor_v2`·`vocabridge_student_v2`)에 **`ownerUserId`** 를 기록하고, 부팅 시 `ownerUserId`·`cloudSync.userId` 불일치 또는 이전 버전 로그아웃 잔재(`email`만 남고 `userId` 없음)를 감지하면 `vbResetAccountScopedData()`로 **계정 종속 필드 전부**(`students`, `assignments`, `results`, `activeStudentName`, `reportStudentFilter`, `wordNotes`, `fsrs`, `masteredIds`, `starredIds`, `fuzzyIds`, `selectedWordIds`, `grammarDrillAnswers`, `grammarStats`, `grammarSrs`, `grammarMocks`, `grammarSession`, `dailyLog`, `part6Answers`, `part6Idx`, `studySession`, `customWords`, `editedWords`, `deletedWordIds`, `inboxFilter`, `activeExam`, `speakingId`, `exams`)와 로스터 캐시(`vbRoster.loadedAt` 등), 보조 저장소(`vocabridge_sync_queue_v1`·`vocabridge_exam_draft_v1`·`vocabridge_shared_bus_v1`)를 초기화합니다. **다크모드·글자크기·음성속도·필터 등 UI 환경설정과 기본 단어장 팩은 유지**합니다.
  - **`btn-auth-logout`**: 토큰만 지우던 기존 동작을 고쳐 로그아웃 시 계정 종속 데이터·로스터·큐까지 완전히 초기화한 뒤 저장하고, `vbRoleClearAuth()` 도 모든 역할 저장소의 토큰과 계정 데이터를 함께 비웁니다.
  - **루트 통합 로그인 `vbRoleMergeSession(role, session)`**: 기존 저장소의 계정 ID와 새 로그인 `session.userId` 가 다르면 `vbRoleResetAccountDataObject()` + `vbRoleClearAccountSideStorage()` 로 이전 계정 데이터를 모두 비우고 새 세션(`ownerUserId = session.userId`)만 기록합니다. 이전 계정의 `linkedTeacher` 등 세션 부가 플래그도 넘기지 않습니다.
  - **앱 내 로그인 경로**: 비밀번호 로그인·회원가입·OAuth 콜백 모두 `vbApplyCloudSession()` 으로 `userId` 변경 시 즉시 초기화하며, `pullAutoSync`·`vbRosterRefresh` 는 응답 도중 계정이 바뀌면(`vbAccountEpoch`) 이전 계정 응답을 폐기합니다.
  - **같은 브라우저 공유 버스 격리**: `readSharedBus()` 는 클라우드 로그인 상태에서 버스 `ownerUserId` 가 현재 계정과 일치할 때만 읽고, `writeSharedBus()` 는 항상 `ownerUserId` 를 기록합니다.
- **토큰 만료(401/403) 자동 복구 & 좀비 세션 정리**: `vbAuthedFetch()` 가 REST/RPC/Edge 호출에서 401 을 받으면 `refreshToken` 으로 1회 토큰 갱신(동시 요청은 `vbRefreshCloudTokenOnce()` 로 1회만) 후 재시도합니다. 갱신도 실패하거나 401/403 이면 `vbHandleAuthExpired()` 가 로컬 토큰만 정리(`vbRoleClearAuthTokensOnly()`, `ownerUserId`·계정 데이터는 보존해 같은 계정 재로그인 시 이어 쓰고 다른 계정은 owner 불일치로 초기화)하고 실시간 구독을 끄며 **재로그인 토스트 + 상단 배너(`#vb-session-expired-bar`)** 를 띄웁니다. `postResultToCloud`·`flushSyncQueue`·`vbRosterRpc`·`pullAutoSync` 모두 이 경로를 씁니다.
- **클라우드 단일 진실 공급원(SSOT) 정합성**: `pullAutoSync` 가 서버 응답을 기준으로 기존 항목을 **추가·갱신**하고, 응답이 전체 목록(limit 미만)일 때 서버에 없는 클라우드 시험/결과(`cloud-*`·`cloud-res-*`, 클라우드 배정)를 로컬 유령 데이터로 남기지 않고 제거합니다. 전송 대기 중인 `vocabridge_sync_queue_v1` 항목과 이 기기 전용 로컬 배정만 예외 보존합니다. 교사 앱은 `assignments` 도 서버에서 받아 다른 기기 변경·삭제를 반영합니다.
- **Service Worker 업데이트 안전 반영 (`tutor/sw.js`, `student/sw.js`, 등록 스크립트)**: 캐시를 `v11-8-2` 로 올리고, 새 SW 활성화(`controllerchange`) 시 `sessionStorage` 1회 플래그(`vb_sw_reload_once_v1`)로 무한 새로고침을 막으면서 구버전 화면이 남지 않도록 1회 자동 새로고침합니다. 시험 응시 중에는 자동 새로고침하지 않고 업데이트 바(`#vb-sw-update-bar`)로 안내만 띄웁니다.
- **회귀 테스트**: `tests/unit/v1182_account_isolation.test.mjs` 추가 — ① 교사 A 데이터 저장 후 로그아웃 시 계정 종속 데이터·큐·버스 초기화 및 UI 설정 유지, ② 루트 `vbRoleMergeSession` 으로 교사 A → 교사 B(`userId` 변경) 전환 시 A 의 학생/시험/결과/메모가 완전히 비워지고 B 에 노출되지 않음, ③ 학생 A → 학생 B 전환 시 `assignments`·`results` 격리, ④ `readSharedBus` ownerUserId 불일치 차단, ⑤ 401 → 토큰 갱신 재시도 및 갱신 실패 시 좀비 세션 정리(`ownerUserId` 보존·토큰 제거·배너/토스트 1회), ⑥ SSOT 유령 클라우드 시험 제거 및 `syncQueue` 예외 보존, ⑦ SW 업데이트 1회 새로고침 구조. 기존 버전 하드코딩 테스트(v114·v117·v1171·v1172·v118·v1181)도 `11.8.2` 로 갱신.
- **검증**: `npm run sync -- --check`, `npm test`, `npm run build`, `npm run test:oauth` 통과. Playwright 실브라우저 검증(로컬 `dist` + 라이브 `https://vocabridge.vercel.app`)으로 교사 A → 교사 B 전환 시 A 의 학생/시험/결과 0건 및 B 서버 데이터만 표시, 학생 A → 학생 B 격리, 401 좀비 세션 정리, 콘솔/페이지 에러 0건을 확인했습니다.

# VocaBridge v11.8.1 — DAY 1·2·3 빈 결과 버그 수정 · 상단 카테고리 필터 컴팩트 개편

## v11.8.1 변경 사항 (DAY 필터 스코프 기준 재계산 · 3단 컴팩트 필터 UI · 품사 '기타' 배지 숨김)
- **DAY 1·2·3 빈 결과 버그 수정 (`tutor/index.html`, `student/index.html`)**: 원인은 `getFilteredWords()`가 카테고리 필터를 적용하기 전에 `state.words` 맨 앞에서 `(dayNum-1)*30` 구간을 먼저 잘라낸 것이었습니다. 이제 **`getWordsForCurrentScope()`**(현재 상위 그룹 + 세부 카테고리/섹션/관용표현/유닛 필터만 적용, 검색·DAY·난이도 제외)를 먼저 구하고, 그 스코프 안에서 검색·난이도를 적용한 뒤 DAY 30개 슬라이스를 적용합니다. 토익 122p·기본 핵심·교재 워드북 어느 카테고리에서도 DAY 1·2·3이 0건이 되지 않습니다.
- **`#bank-day-select` 유령 DAY 제거**: 옵션을 `Math.ceil(state.words.length / WORDS_PER_DAY)`가 아니라 **`vbScopeMaxDay()`(`getWordsForCurrentScope().length / 30`)** 로 생성합니다. 토익 122p 01. 채용(81개)은 DAY 1~3만, 교재 워드북(446개)은 DAY 1~15만 표시하며, 선택 중이던 DAY가 새 스코프 범위를 넘으면 `vbNormalizeDayFilter()`가 자동으로 `DAY 전체`로 리셋합니다.
- **DAY로 출제 모달(`day-range-modal`) 스코프 기준 출제**: `vbDayScopeInfo()`가 현재 카테고리 스코프의 단어 수·`maxDay`·라벨(예: `토익 영단어 122p · 주제별 01~20 · 01. 채용`, `교재 워드북 · U03 품사 2 · 형용사`)을 계산해 모달 안 `#day-range-scope-note`에 `출제 범위: … · 81개 · DAY 1 ~ 3` 한 줄로 표시하고, 제출 시에도 `vbDayRangePool(scopeInfo.words, sDay, eDay)`로 실제 그 스코프에서 DAY 범위를 추출합니다.
- **상단 카테고리 필터 3단 컴팩트 개편**: 기존 6단 스택을 ① 상위 그룹 탭(모바일 2×2 그리드 `grid-cols-2 sm:flex sm:flex-wrap`, `전체 / 기본 핵심 / 토익 122p / 교재 워드북`) ② 세부 필터 1줄 바 ③ 검색·DAY·난이도+빠른 선택으로 압축했습니다. 토익 122p는 6개 섹션 칩 줄과 중복 요약 문구를 없애고 `#t122-section-select` + `#t122-topic-select`/`#t122-sub-select` + `#t122-include-idioms` + `#btn-toeic122-assign`만 한 바에 배치했습니다. 기본 핵심은 `#core-category-select` 드롭다운, 교재 워드북은 `#wordbook-vol-select` + `#wordbook-unit-select` 드롭다운 1줄 바로 정리했습니다. 기존 `v117`/`v118` 핵심 ID·데이터 속성(`#wordbook-unit-filter`, `#bank-group-tabs`, `#t122-topic-select`, `#t122-include-idioms`, `#btn-toeic122-assign`, `#af-scope-group`, `#af-scope` 등)은 그대로 유지합니다.
- **품사 '기타' 배지 숨김**: 122p 팩에서 품사가 `기타`인 항목이 목록을 채우던 문제를 `vbHideGenericPos()`로 정리해, 단어장 행/상세(교사)와 단어 카드(학생)에서 `pos === '기타'`면 품사 배지를 렌더링하지 않습니다.
- **회귀 테스트**: `tests/unit/v1181_day_filter_and_compact_ui.test.mjs` 추가 — 세 스코프 DAY 1·2·3 비어 있지 않음, 스코프별 DAY 옵션 수 동적 제한·초과 시 리셋, `day-range-modal` 스코프 출제, 컴팩트 UI·품사 '기타' 숨김 검증. 기존 버전 하드코딩 테스트(v114·v117·v1171·v1172·v118)도 `11.8.1`로 갱신.
- **검증**: `npm run sync -- --check`, `npm test`, `npm run build`, `npm run test:oauth` 통과. Playwright 실브라우저로 로컬·라이브 데스크톱(1280×800)·모바일(390×844)에서 토익 122p/교재 워드북 DAY 1·2·3 표시, 상단 필터 가로 넘침 0건·높이 단축, 콘솔/페이지 에러 0건을 확인했습니다.

# VocaBridge v11.8.0 — 『토익 영단어』 122쪽 PDF 전수 추출 · 전체 단어 카테고리 2단계 정리

## v11.8.0 변경 사항 (122쪽 토익 영단어 4,346개 추가 · 카테고리 체계 재정비 · 시험 출제 범위 2단계 선택)
- **『토익 영단어』 122쪽 PDF 전수 추출 (`shared/toeic-122p-pack.json`, 단일 원본 → `tutor/data/`·`student/data/` 동기화)**: 첨부 PDF(122쪽, 6개 탭)의 모든 행을 PyMuPDF 좌표·블록 파싱(`scripts/build_toeic_122p_pack.py`)으로 누락 없이 추출해 **총 4,346개(핵심 어휘 3,479 + 관용표현 867)** 팩으로 만들었습니다.
  - **주제별 01~20** (어휘 1,978 + 관용표현 854 = 2,832개): 01. 채용(81) · 02. 규칙/법률(104) · 03. 사무(103) · 04. 사무(156) · 05. 사무(136) · 06. 여가,공동체(127) · 07. 마케팅(82) · 08. 마케팅(96) · 09. 경제(150) · 10. 쇼핑(115) · 11. 제품개발(174) · 12. 생산(147) · 13. 고객서비스(177) · 14. 여행,공항(170) · 15. 계약(181) · 16. 상거래(199) · 17. 무역,배송(159) · 18. 숙박,식당(120) · 19. 수익(177) · 20. 회계(178). 원본의 `6.`·`7.`처럼 자릿수 없는 주제 번호는 `06.`·`07.`로 정규화하고, 라벨이 빠진 행(1228·1412·1861행)과 20번 주제 뒤 빈 라벨 행(p.24末尾~26)은 앞 주제를 이어 붙였습니다.
  - **관용표현 867개**: 주제별 표의 관용표현 칸(854)과 DAY별 표의 관용표현 칸(13)을 모두 모은 별도 세부 카테고리. 주제별 항목에는 `topicCategory`를 남겨 주제 필터에서 "관용표현 포함/제외"로 쓸 수 있게 했습니다.
  - **DAY별 주제 21~23** (p.56~63, 507개): day21 회사동향(181) · day22 미팅(201) · day23 사원복지(125).
  - **기출 날짜별** (p.68~75, 304개): 보카(35) · 파트 1(31) · 파트 2(4) · 파트 5(3) · LC(86) · RC(145).
  - **기출 리뷰** (p.90~91·97, 305개): S기출 5권 RC 1회차(85)·2회차(59)·4회차(23)·6회차(36) · 출 4권 LC 9회차(100)·1회차 파트 2(2).
  - **실전 정리** (p.99~100·105~107, 385개): 구동사·동의어(40) · Collocation(연어)(80) · 혼동어휘(6) · 전치사 숙어(90) · 전치사(2) 숙어(42) · 형용사+전치사(34) · 명사+전치사(41) · 동사+전치사(52). 원문에 뜻이 비어 있던 54개(주제별 p.7 6개: lawn·leisure·librarian·artifact·auditorium·cheerful, DAY별 p.61~62 48개)에는 표준 뜻을 채워 넣었고, 원문의 `★` 강조 표시는 `starred` 플래그로 분리해 단어·뜻을 깨끗하게 정리했습니다. 붙어 있던 줄바꿈 문장, 헤더 반복 행(`단어(구)`·`관용표현`·`단어`/`뜻`)과 구분선 행은 제거했습니다.
  - **무결성 검증**: `python3 scripts/build_toeic_122p_pack.py --verify --out shared/toeic-122p-pack.json` — 중복 ID 0건, 빈 단어/뜻 0건, 카테고리별 집계 일치(주제 20개·관용표현·DAY 3개·날짜 6개·리뷰 6개·실전 8개 = 세부 카테고리 44개).
- **전체 단어 카테고리 2단계 체계 (`tutor/index.html`, `student/index.html`)**: 단어장 필터를 **상위 그룹 칩 `전체 / 기본 핵심 / 토익 영단어 122p / 교재 워드북`** → 그룹별 세부 패널로 재정비했습니다. 기본 핵심은 기존 `CAT_LIST` 11개 카테고리를 칩으로 모두 노출(예전에 숨어 있던 1,031개 포함 4개 카테고리도 접근 가능), `토익 영단어 122p`는 **섹션 칩(주제별 01~20 / 관용표현 / DAY별 주제 21~23 / 기출 날짜별 / 기출 리뷰 / 실전 정리) + 주제·세부 카테고리 드롭다운 + `관용표현 포함` 체크박스 + `이 범위로 시험 만들기` 버튼**으로 구성했습니다. 모바일 390px에서는 드롭다운과 가로 스크롤 칩으로 좁게 유지합니다.
- **단어장 렌더링 성능**: 기존 페이지네이션(`BANK_PAGE_SIZE` 20/24)과 인덱스(`wordByIdMap`·검색 Blob)를 그대로 쓰고, 4,346개 신규 항목까지 검색 Blob에 `subCategory`·`topicCategory`·`example`·`idiom`·`idiomMeaning`을 추가해 한 페이지씩만 DOM을 그립니다.
- **`#assign-modal`(시험 출제 모달) 2단계 범위 선택**: `상위 그룹`(`현재 선택·단어장 필터 / 기본 핵심 TOEIC 어휘 / 토익 영단어 122p / 교재 워드북`) → `출제 단어 범위 · 카테고리` 드롭다운으로 나눠 고르고, `토익 영단어 122p`에서는 전체·관용표현 전체·주제별 01~20(주제마다 관용표현 포함/어휘만)·DAY·날짜별·리뷰·실전 정리 범위를 바로 고를 수 있습니다. 기존 시험 요청의 `볼륨(vol:)`·`단원(unit:)`·`wordbook-all`·`filtered`·`selection` 옵션과 `vbAssignScopeWordIds`/`vbAssignScopeMeta`/`vbAssignScopeOptionsHtml` 동작·문구는 그대로 호환됩니다.
- **기존 데이터 호환**: 내장 단어 id(`w1~w40`), `pdf-1~pdf-3003`, 워드북 id(`wb-*`)와 `assignments`·`exam_results` 구조는 바꾸지 않았습니다. 신규 팩은 고유 id `tp-v####`(어휘)·`tp-i####`(관용표현)를 쓰고 단어 텍스트 중복 검사를 하지 않아 기존 단어와 철자가 겹쳐도 빠지지 않습니다.
- **빌드·공유 동기화**: `scripts/sync-shared.mjs`가 `DATA_FILES = ['toeic-122p-pack.json']`을 `shared/` → `tutor/data/`·`student/data/`로 복사하고 `--check`로 불일치를 검사합니다. `scripts/build.mjs`의 `APP_FILES`에 `data/toeic-122p-pack.json`을 추가하고 tutor/student/dist 4개 사본이 `shared/`와 바이트 단위로 같은지 확인합니다. 서비스워커 캐시 `v11-8-0`과 `CORE_ASSETS`에도 팩을 넣었습니다.
- **회귀 테스트**: `tests/unit/v118_toeic_master_categories.test.mjs` 추가 — 팩 스키마·중복 ID 0건·빈 뜻/단어 0건·카테고리 목록/집계(20 주제·관용표현 867·섹션별 개수)·`vbToeic122Matches`/`vbToeic122ScopeIds`/`vbAssignScopeGroupOptionsHtml` 시험 출제 범위 선택 로직·HTML 배선·빌드/서비스워커/버전 확인. 기존 버전 하드코딩 테스트(v114·v117·v1171·v1172)도 v11.8.0으로 갱신했습니다.
- **검증**: `npm run sync -- --check`, `npm test`, `npm run build`, `npm run test:oauth` 통과. Playwright 실브라우저로 로컬 `dist`와 라이브 `https://vocabridge.vercel.app/`의 데스크톱(1280×800)·모바일(390×844)에서 새 카테고리 그룹 UI, 『토익 영단어』 주제별 필터·검색, `#assign-modal` 출제 범위 선택, 콘솔/페이지 에러 0건을 확인했습니다.

# VocaBridge v11.7.2 — 학생 받은 시험 UX 개편 · 최신순 정렬 · 즉시 동기화

## v11.7.2 변경 사항 (받은 시험 최상단 배치 · 서버 상태 동기화 · 포커스/탭 복귀 즉시 동기화)
- **받은 시험 최상단 배치 (`student/index.html` `renderStudentInbox`)**: 중단된 시험 임시 저장 배너 바로 아래에 `받은 시험`을 올리고, `내 이름`·`6자리 실시간 방 코드`·`시험 요청 코드(VB-...)` 보조 카드는 그 아래로 내렸습니다. `오늘의 학습` → `내 약점 · 오답 요약` → `자율 토익 Part 5 어휘 실전 연습` 순서로 이어지며 기존 DOM ID·데이터 속성(`#student-name-input`, `#btn-save-student-name`, `#student-room-code-input`, `#btn-join-peer-room`, `#student-code-input`, `#btn-import-test-code`, `#btn-manual-refresh-sync`, `data-start-exam`, `data-study-assignment`, `data-jump-grammar`)은 그대로 유지합니다.
- **최신순 정렬 및 기존 항목 서버 상태 반영 (`pullAutoSync`)**: `/rest/v1/assignments?select=*&order=created_at.desc&limit=25` 응답을 `unshift`로 넣어 순서가 뒤집히던 버그를 고쳤습니다. `vbSortAssignments`로 **미응시 먼저·같은 상태 안에서는 최신순(`createdAt desc`)**으로 정규화하고, 이미 로컬에 있는 시험도 서버 `status`가 `submitted`로 바뀌었거나 제목·메모·마감일·모드·문항 스냅샷·단어 목록이 갱신됐으면 반영합니다(로컬에서 막 제출한 `completed`는 서버의 이전 `assigned` 응답으로 되돌리지 않음).
- **즉시 동기화 트리거 + 로딩 상태**: 앱 부팅·로그인 직후 외에 **창 포커스 복귀(`window.focus`)**, **탭 복귀(`visibilitychange === 'visible'`)**, **`받은 시험` 탭 클릭/전환** 시 `VB_IMMEDIATE_SYNC_COOLDOWN_MS = 1500` 쿨다운으로 즉시 `pullAutoSync(true)`를 호출합니다. `syncLoading` 플래그를 추적해 처음 불러오는 동안(`state.assignments.length === 0 && syncLoading`)에는 "도착한 시험 요청이 없습니다." 대신 `선생님이 보낸 시험을 불러오는 중...` 로딩 표시를 보여 줍니다.
- **받은 시험 헤더 새로고침·상태 구분**: `받은 시험` 제목 옆에 동기화 상태 뱃지(`#student-inbox-sync-badge`)와 바로 누를 수 있는 `새로고침` 버튼(`#btn-manual-refresh-sync`)을 두고, 상태 칩 필터 **전체 / 미응시 / 완료**와 그룹 헤더(`새 시험 요청 · 미응시` → `응시 완료`)로 미응시와 완료 시험을 한눈에 구분합니다.
- **검증**: `npm run sync -- --check`, `npm test`, `npm run build`, `npm run test:oauth` 통과 + v11.7.2 회귀 테스트(`tests/unit/v1172_student_inbox_sync.test.mjs`) 추가. Playwright 실브라우저로 로컬 `dist`와 라이브 `https://vocabridge.vercel.app/student/`의 데스크톱(1280×800)·모바일(390×844) 배치·로딩·새로고침·미응시/완료 구분·최신순·0콘솔/페이지에러를 확인했습니다.

# VocaBridge v11.7.1 — 시험 제출 DB RPC service_role 판별 수정 · 클라이언트 서버 오류 처리

## v11.7.1 변경 사항 (시험 제출 500 오류 수정 · 서버 오류 안내 정확화)
- **원인**: 학생 시험 제출은 `submit-exam` Edge Function(인증·RLS·스냅샷 검증·채점)까지 정상 처리됐지만, 마지막 DB RPC `submit_exam_result_tx`가 구형 GUC `request.jwt.claim.role`만 확인하는 가드(`raise exception 'service_role required'`)에서 HTTP 500으로 실패해 `exam_results`에 저장되지 않았습니다. 호스팅 PostgREST / PostgreSQL 17.12는 `request.jwt.claims` JSON GUC만 채웁니다.
- **DB 마이그레이션 `011_v117_fix_service_role_guc_check.sql` (운영 적용 완료)**: `submit_exam_result_tx`, `process_billing_webhook_tx`, `promote_user_to_tutor`, `prevent_profile_role_change` 4개 함수의 role 판별을 `coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', auth.role()) is distinct from 'service_role'` 이중 호환으로 교체했습니다. 트리거의 `app.vb_self_onboard='on'` 예외와 service_role 전용 EXECUTE 권한 구분은 그대로 보존하며, 기존 데이터는 수정하지 않습니다.
- **클라이언트 오류 처리 (`student/index.html`, `tutor/index.html`)**: `postResultToCloud`가 HTTP 4xx/5xx를 `SUBMIT_EDGE_HTTP_*` 예외로 뭉개지 않고 서버 응답 `error`와 상태 코드를 `{ serverError: true, status, message }`로 구분해 반환합니다. 409(이미 제출됨)는 중복 성공/동기화 완료로 처리하고, 일시적 5xx는 최대 2회만 재시도한 뒤 실패를 정확히 안내하며, 4xx·최종 실패는 무한 네트워크 대기열에 넣지 않습니다. `submitExam`은 전송 전 "선생님께 결과를 보냈어요"라고 단정하지 않고 `"채점 완료 (XX점)! 서버로 결과를 전송합니다."` 안내 후 실제 저장 결과에 맞춰 결과 화면 문구를 갱신합니다.
- **검증**: `npm run sync -- --check`, `npm test`, `npm run build`, `npm run test:oauth` 통과 + v11.7.1 회귀 테스트(`tests/unit/v1171_submit_error_handling.test.mjs`) 추가.

# VocaBridge v11.7.0 — 교재 워드북(Vol.1~4 · Unit 01~16) 카테고리 · 시험 출제 범위 선택

## v11.7.0 변경 사항 (교재 부록 워드북 카테고리 · Unit 01~16 필터 · 시험 출제 범위 선택)
- **교재 부록 워드북 데이터 추가 (`data/grammar-wordbook-pack.json`, tutor·student 동일)**: 2026-12-09 사용자가 제공한 「TOEIC 기본문법 독학 교재」 부록 워드북(합본 PDF p.145~183)의 **Vol.1~4 · Unit 01~16**을 전수 추출했습니다. 핵심 어휘 **299개**(U01 24 · U02 21 · U03 22 · U04 21 · U05 20 · U06 16 · U07 18 · U08 19 · U09 19 · U10 18 · U11 17 · U12 18 · U13 18 · U14 18 · U15 15 · U16 15)와 관용표현 **147개**(단원별 10개, U12 9개·U13~16 각 7개) 총 **446개**입니다. 각 항목에 `unit` / `volume` / `unitTitle`(예: `U01 대명사`) / `word` / `pos` / `meaning` / `prepositions`·`collocation`(함께 외울 표현·파생어) / `exampleEn` / `exampleKo`(관용표현) / `category: '교재 워드북 (U01~16)'` / `bookSource: 'grammar-wordbook'` / `bookVol` / `bookUnit` 메타를 넣었고, 관용표현에는 도서 예문과 해석을 그대로 담았습니다.
- **기존 단어장과 철자가 겹쳐도 단원별 목록이 빠지지 않음**: 워드북은 고유 id(`wb-uNN-vNN`·`wb-uNN-iNN`)를 가진 별도 항목으로 로드합니다(단어 텍스트 중복 건너뛰기 없음). 기존 `toeic-pdf-pack.json` 팩을 먼저 불러온 뒤 이어서 붙어 기존 단어 id(`w*`·`wx-*`·`pdf-*`)와 시험·학습 기록은 그대로입니다. `중복 단어 정리`도 워드북 항목은 지우지 않습니다.
- **단어장 카테고리·단원 필터 (`tutor/index.html`, `student/index.html`)**: `CATEGORIES`·`CAT_LIST`에 `교재 워드북 (U01~16)`을 추가했습니다. 이 카테고리를 고르면 **Vol.1~4 칩과 Unit 01~16 칩**(단원별 개수 표시)이 나타나 원하는 단원(또는 Vol. 전체)만 걸러 볼 수 있고, `이 범위로 시험 만들기` 버튼으로 바로 출제할 수 있습니다. '결과 전체 선택'으로 필터 결과 전체를 한 번에 선택할 수 있습니다.
- **단어시험 제작 모달의 출제 범위·카테고리 선택 (`#assign-modal`)**: `출제 단어 범위 · 카테고리` 셀렉트를 추가해 `현재 선택한 단어` / `단어장 필터 결과` / `교재 워드북 전체` / `Vol.1~4 전체` / `Unit 01~16`(단원별)을 고르면 **시험 단어 수와 출제 단어 미리보기 칩, 기본 제목**이 즉시 갱신됩니다. 선택된 단어가 없어도 교재 워드북이 로드돼 있으면 모달을 열 수 있습니다. 모바일에서는 모달 본문이 세로로 스크롤됩니다(`max-h-[92vh]`).
- **검증**: `npm run sync -- --check`, `npm test`, `npm run build`, `npm run test:oauth` 통과 + v11.7.0 회귀 테스트(`tests/unit/v117_wordbook_category.test.mjs`: 워드북 JSON 무결성·446개·단원별 개수·Unit 01~16 매핑·카테고리/단원/출제 범위 필터링) 추가.

## v11.6.1 변경 사항 (QA 결함 M1~M4 · L1~L7 수정)
- **M1 교사 동기화 허브 첫 로드 초대 코드**: 허브를 열거나 교사 앱이 부팅될 때 아직 서버 학생 명단(`tutor_list_students`)을 불러오지 않았으면 바로 불러와, `학생 관리` 탭을 먼저 열지 않아도 초대 코드와 `[초대 링크 1탭 복사]` 버튼이 즉시 표시됩니다.
- **M2 `resolve_login_role` 무응답 대기 방지**: `shared/login-role.mjs`의 역할 확인 요청에 6초 `AbortController` 시간 상한을 걸고, `/tutor/` 가드가 타임아웃·오류에도 `vb-role-checking` 숨김을 반드시 풀고 `/`로 안전하게 돌려보냅니다.
- **M3 동의 기록 재시도**: 앱 부팅 시 로컬 동의 기록에 `syncedAt`이 없으면 `record_consent`를 백그라운드로 한 번 더 보내고, 성공하면 `syncedAt`을 기록합니다(코드 주석과 동작 일치).
- **M4 학생 전환 계정 카드 표기**: 비승인 계정이 `/tutor/`에서 `/student/`로 넘어가거나 세션 역할을 정규화할 때 `cloudSync.role`을 `'student'`로 맞춰 계정 카드가 `Google 계정 · 학생`으로 표시됩니다.
- **L1~L7**: 루트 다크모드 CSS 순서 수정(Google 버튼·안내문 다크 적용 및 대비 확보), `pageshow` busy 해제 가드, 교사 가드 500 오류 시 `/`에 안내 표시, 모바일 터치 타깃 38~44px 확대(루트 약관 링크·`/legal/` 뒤로가기·학생/교사 칩과 펼침 안내), 학생 온보딩 모달 `Esc` 닫기, 모바일 시험 요청 모달 `마감 기한` 날짜 입력 전체 폭, PKCE 기록 없는 `?code=...&state=...` 주소 파라미터 정리.
- **검증**: `npm run sync -- --check`, `npm test`, `npm run build`, `npm run test:oauth` 통과 + v11.6.1 회귀 테스트(`tests/unit/v1161_qa_fixes.test.mjs`) 추가.

## v11.6 변경 사항
- **통합 첫 화면 로그인 (`/`)**
  - 루트 화면의 `학생으로 시작` / `선생님으로 시작` 2갈래 진입을 없애고, **`Google로 계속하기` 버튼 하나**로 통합했습니다. 로그인 전 이용약관·개인정보처리방침 동의 게이트(만 14세 미만 법정대리인 동의 포함)와 `/legal/` 링크는 그대로 유지합니다.
  - `?invite=CODE` 로 들어오면 초대 코드를 보존해 두었다가, 로그인 후 `/student/?invite=CODE` 로 보내 기존의 학생 자동 연결(`link_student_by_invite_code`)이 그대로 동작합니다.
- **로그인 후 자동 모드 분기 (`resolve_login_role`)**
  - Google 로그인이 끝나면 서버 RPC `resolve_login_role()` 이 `auth.jwt() ->> 'email'` 을 `approved_tutor_emails` 와 대소문자·공백 무시(`lower(trim(...))`)로 대조합니다. **승인된 선생님 이메일이면 `profiles.role='tutor'` 로 확정하고 `/tutor/`**, 아니면 **`'student'` 로 확정하고 `/student/`** 로 이동합니다. 역할이 바뀌면 `role_change_audit` 에 기록합니다.
  - `/tutor/` 에 직접 들어와도 세션이 없으면 통합 로그인(`/`)으로, 서버가 선생님으로 확인해 주지 않으면 `/student/` 로 보내는 가드(`vbGuardTutorPage`)를 넣었습니다. 확인이 끝날 때까지 화면은 숨긴 상태로 둡니다. 학생 앱도 로그인된 계정이 승인된 선생님이면 `/tutor/` 로 보냅니다.
- **선생님 이메일 화이트리스트 (마이그레이션 `010`)**
  - `public.approved_tutor_emails (email primary key, note, created_at)` 테이블을 추가했습니다. RLS를 켜고 정책을 만들지 않으며 anon/authenticated 권한을 회수해 **일반 사용자는 직접 읽거나 쓸 수 없습니다**. 운영자가 Supabase SQL 편집기에서 직접 등록·삭제합니다(초기 목록은 비어 있음).
    ```sql
    insert into public.approved_tutor_emails(email, note) values ('teacher@example.com', '홍길동 선생님');
    delete from public.approved_tutor_emails where lower(email) = 'teacher@example.com';
    ```
  - 앱의 `[선생님으로 시작하기]` 셀프 온보딩 UI와 `rpc/become_tutor` 직접 호출을 모두 제거했습니다. `become_tutor()` RPC는 **화이트리스트에 있는 이메일만** `'tutor'` 로 승격하고, 없으면 `{ok:false, role:'student', error:'tutor_email_not_approved'}` 를 돌려주며 예전에 교사였던 계정도 학생으로 되돌립니다.
- **약관 개정**: 제3조의 "선생님 역할은 이용자가 앱에서 직접 개설" 문구를 운영자 승인 이메일 화이트리스트 기준으로 바꿔 약관 버전을 `1.1`(개인정보 `1.0`)로 올렸습니다. 기존 기기에서는 다음 로그인 때 한 번 다시 동의를 받습니다.
- **운영 DB 적용**: `supabase/migrations/010_v116_tutor_email_allowlist.sql` — 운영 Supabase에 2026-12-21 적용 완료(테이블 0건·RLS 켜짐·정책 0개·RPC 3개 생성 확인). 선생님 계정은 운영자가 `approved_tutor_emails` 에 직접 등록합니다.
- **검증**: 단위 166개 + 회귀 39개 = **205개 통과**(v11.6.1에서 QA 결함 수정 회귀 테스트 추가)(v11.6 신규 11개: 역할 분기·화이트리스트 010·통합 로그인·초대 코드 보존·`/tutor/` 가드·약관 문구). `npm run test:oauth` 통합 로그인 모의 **32항목 통과**(루트 로그인 → `/student/`·`/tutor/`, 초대 자동 연결, `/tutor/` 가드, 오류 복귀).

## v11.5 변경 사항
> 실브라우저(390px 휴대폰 · 1280px 데스크톱 · A4 인쇄)로 학생 학습(FSRS 카드·시험·오답·문법·영작·쉐도잉), 교사 대시보드, 온보딩, 빈 상태를 직접 검수하고 고친 결과입니다.

- **1단어 학습 카드: 휴대폰에서 평가 버튼이 뜻을 덮던 문제 수정 (핵심)**
  - 예전에는 휴대폰에서 `뜻 확인`을 눌러도 sticky 평가 버튼이 방금 펼친 뜻·예문을 그대로 가렸습니다. 이제 카드가 화면 높이에 맞춰지고, 뜻·예문 영역만 안에서 스크롤되며 평가 버튼은 카드 아래에 고정됩니다(`vbStudyFitViewport`).
  - 모드 탭(단어 카드·지문 독해·영작 첨삭·발음 쉐도잉·3분 진단)은 상단에 붙어 있어 카드가 스크롤돼도 학습 방식을 바꿀 수 있습니다. Anki 내보내기 버튼은 도구 줄로 옮겨 5개 탭이 390px에서도 모두 보입니다. 선택한 탭은 자동으로 가운데로 스크롤됩니다.
- **FSRS 학습 피드백**: 평가를 고르면 `직전 평가 · comply 앎 → 2일 뒤 다시`처럼 다음 복습 간격을 조용히 보여 줍니다(점수·연속기록 같은 게임 요소 없음).
- **시험 응시 화면**
  - **답안 현황 칩**: 문항 번호를 눌러 바로 이동하고, 응답/미응답/현재 문항을 색으로 구분합니다.
  - **미응답 문항 수 버그 수정**: 답안은 순서(index)로 저장되는데 `itemId`로 세던 탓에 제출할 때 늘 "11개 모두 미응답"으로 잘못 안내했습니다.
  - **응시 중 하단 탭 숨김 + 시험 나가기**: 실수로 탭을 눌러 시험이 이탈로 기록되던 문제를 막고, `X` 버튼으로 나가면 답안을 기기에 저장한 뒤 시험함에서 이어서 응시할 수 있습니다. 남은 시간 1분 이하에서는 타이머가 빨갛게 바뀝니다.
  - 확인 창의 버튼 문구가 늘 "삭제"였던 문제를 고쳐, 시험 제출은 **제출하고 채점**, 학생 삭제만 **삭제**로 나옵니다.
- **오답·취약 동선**: 취약 카드에서 `오답 복습 전체 보기`로 바로 이동합니다(390px에서는 하단 탭에 오답이 없어 막혀 있던 동선).
- **발음 쉐도잉 화면**: 단어/예문 듣기(US·UK·AU·0.65x), 강세 음절, 따라 말할 문장, 마이크 판정, 3단계 안내, 이전/다음 단어를 한 화면에 정리했습니다.
- **영작 첨삭(자체 엔진) 정확도**
  - 철자 제안을 **인접 글자 전위 · 같은 글자 중복/누락**만 잡도록 좁혀, 사전(토익 어휘장)에 없는 정상 단어를 엉뚱하게 고치던 문제(`posted → poseed`, `Monday → money`)를 없앴습니다. `recieved → received`, `comittee → committee`는 그대로 잡습니다.
  - 굴절형(received·postponed)을 사전에 포함해 정상 문장을 오타로 보지 않습니다. 고유명사는 검사에서 뺍니다.
- **한국어 조사 처리**: `김토익와(과)`, `'comply'을(를)`처럼 두 형태를 같이 쓰던 문구를 받침에 맞는 한 형태로 바꿨습니다(`shared/korean-text.mjs`).
- **접근성**: 아이콘만 있던 다크 모드·글자 크기 버튼에 이름과 눌림 상태(`aria-pressed`)를 넣고, 휴대폰에서 상단 버튼 터치 영역을 40px로 키웠습니다.
- **어휘 콘텐츠 전수 정제 (교재 데이터팩)**
  - 표제어 철자 오류 20건(`reasssure→reassure`, `commision→commission`, `accomodation→accommodation` …)과 예문 속 오타 17건(`hygine`, `workders`, `dwepartment` …)을 고쳤습니다.
  - 표제어에 붙어 있던 출처 시트 표기(`★`, `(+to)`, `preferable (+ to) facilitate`)를 정리하고, 전치사는 짝꿍 표현으로 옮겼습니다.
  - 두 단어가 한 칸에 붙은 행(`dentifrice disembark`, `qualify qualified` …)과 셀이 뒤섞여 깨진 뜻·예문(`io다n양한 시민들`, `폐sa업le 세일`)을 바로잡았습니다.
  - 중간에 잘린 예문 132건은 짝꿍 표현으로 옮기거나 지웠습니다(문장이 끊긴 채 남아 있던 문제).
- **오답 보기 품질**: 같은 품사·같은 파트에서 첫 글자·어미·길이가 비슷한 단어를 우선해 Part 5 오답처럼 보이게 했습니다.
- **검증**: 단위 **116개 + 회귀 39개 = 155개 통과**(v11.5 신규 19개). `npm run sync -- --check`·`npm run build` 통과. 실브라우저 확인: 390px/1280px 학생·교사 화면, 시험 응시·이탈·재개, A4 인쇄 PDF 1장, 빈 상태·다크 모드.

## v11.4 변경 사항
## v11.4 변경 사항
- **요금제·유료 한도·결제 UI 완전 제거 (무료 서비스)**
  - 앱에서 요금제(`tutor_basic`/`tutor_pro`/`academy`) 표기와 "무료 요금제 기본 3명" 안내, 한도 초과 시 업그레이드를 권하던 막다른 토스트를 모두 지웠습니다. 이제 누구나 학생 수 제한 없이 씁니다.
  - 서버의 학생 수 쿼터 트리거(`trg_enforce_student_quota`)를 끄는 마이그레이션 `009`를 추가했습니다. `subscriptions`·`billing_webhook_events` 테이블과 과거 마이그레이션(003/004)·웹훅 함수 코드는 이력 보존을 위해 그대로 두었고, 결제를 다시 켜지 않는다면 Supabase에서 `billing-webhook` 함수를 배포 해제해도 됩니다.
- **교사 셀프 온보딩 (운영자 SQL 불필요)**
  - 로그인한 이용자가 선생님 앱의 안내 카드에서 **[선생님으로 시작하기]** 를 누르면 바로 교사 역할이 열립니다(`rpc/become_tutor`, 마이그레이션 `009`). 역할 변경은 RPC 안에서만 허용되고 `role_change_audit`에 이력이 남습니다.
  - 기존 "관리자 승인 대기" 안내는 "선생님으로 시작해 보세요"로 바뀌었고, 학생 초대·출제·동기화가 즉시 동작합니다.
- **법적 최소셋: 이용약관·개인정보처리방침·만 14세 미만 동의**
  - 앱 안에 약관/개인정보 모달(`shared/legal-content.mjs`, `shared/legal-ui.mjs/.css`)을 두고, 로그인 전에 **(필수) 약관·개인정보 동의 + 나이 확인 + 만 14세 미만이면 법정대리인 동의**를 받습니다. 동의는 기기에 남기고, 로그인 후 `record_consent` RPC로 서버(`user_consents`)에도 기록합니다.
  - 개인정보처리방침에 Supabase·Vercel·Google·Hugging Face·Microsoft Azure(음성 합성 사용 시)·CDN·PeerJS **국외 이전 고지 표**를 넣었습니다.
  - 같은 내용을 공개 페이지 **`/legal/`** 로도 빌드해(로그인·앱스토어 심사용 URL) 문구가 갈라지지 않게 단일 원본에서 생성합니다. 루트 화면·앱 연결 창에서 링크합니다.
  - 출시 전 운영자 공개 연락처(이메일)를 `shared/legal-content.mjs`의 `VB_LEGAL_CONTACT_EMAIL`에 넣어 주세요. 비워 두면 "앱 공지·운영자 문의"로 표시됩니다.
- **P2P 실시간 방 보안 보강**
  - 6자리 코드는 이제 "방 이름"일 뿐 권한이 아닙니다. 방을 열 때 32자 이상 암호학적 세션 토큰을 만들고, **초대 링크(`?room=&key=`)의 토큰이 맞거나 선생님이 화면에서 직접 허용한 학생**만 입장합니다. 6자리 코드만으로는 들어올 수 없습니다.
  - 승인되지 않은 연결·토큰 없는 메시지는 무시하고, 학생이 보낸 `RESULT`는 **선생님 기기의 정답 스냅샷으로 다시 채점**해 점수·정오답을 덮어씁니다(위조 점수 차단, `verifiedBy: host_recompute`). 메시지 크기 상한(512KB)도 두었습니다.
  - `Math.random` 6자리 코드를 `crypto.getRandomValues`로 교체했습니다.
- **외부 공개 문법 API 제거 → 자체 영작 점검 엔진**
  - 브라우저에서 호출하던 외부 공개 문법 검사 API를 없애고 `shared/writing-feedback.mjs`(규칙 기반 + 사전 철자 검사)로 대체했습니다. 상용/자동화 금지 약관 위반 소지와 문장 외부 전송 문제를 함께 없앴습니다.
  - 토익 학습자 빈출 오류(전치사 결합, 불가산 명사 복수, 주어-동사 수 일치, 비교급 중복, did/have 뒤 시제, 관사, 중복 단어, 띄어쓰기)와 철자 제안(`recieved → receive`)을 앱 안에서 즉시 보여 줍니다.
- **보안 헤더·SRI**
  - `vercel.json`·`netlify.toml`에 **CSP**(`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'self'`, 허용 호스트 목록), HSTS(2년), COOP, `X-Permitted-Cross-Domain-Policies`를 추가했습니다.
  - 외부 CDN 스크립트(lucide·PeerJS·Chart.js·Pretendard·Tesseract·compromise·PDF.js)에 **SRI(`integrity=sha384-…`)와 `crossorigin`** 을 적용했습니다. CDN 버전을 올릴 때는 해시도 함께 갱신해야 합니다.
- **검증**: 단위 98개 + 회귀 39개 = **137개 통과**(신규 16개: 요금제 미노출·셀프 온보딩·약관 동의·국외 이전 고지·CSP/SRI·세션 토큰·위조 RESULT 재채점·자체 영작 엔진). `npm run sync -- --check`·`npm run build` 통과, `dist/`에 `/legal/` 페이지 생성.
- **운영 DB 적용 필요**: `supabase/migrations/009_v114_free_service_self_onboarding_legal.sql` (적용 전 `pg_dump` 백업 권장). 적용 전에는 교사 셀프 온보딩 RPC와 동의 기록이 동작하지 않습니다(앱은 안내 토스트로 실패를 알립니다).

## v11.3 변경 사항
- **A4 인쇄가 깨지던 문제 수정 (`student/index.html`, `tutor/index.html`, `shared/report-ui.*`)**
  - 인쇄용 `@media print` 규칙을 앱마다 **한 벌로 통일**하고, 미리보기와 인쇄가 같은 시트(`#print-sheet-area`) 하나만 출력하도록 정리했습니다. 화면의 모달·배경·탭은 인쇄에서 완전히 빠집니다.
  - 인쇄 페이지가 **회색으로 덮이던 문제**를 고쳤습니다. 테마의 `body{background:var(--vb-bg)!important}` 규칙이 인쇄의 흰 배경을 덮어쓰던 것이 원인이었고, 인쇄 블록을 스타일시트 마지막으로 옮겨 항상 흰 종이가 나옵니다. 야간 모드에서 인쇄해도 흰 바탕·검은 글씨입니다.
  - `@page { size: A4; margin: 14mm 12mm 12mm }`로 용지·여백을 고정하고, 문항·해설 줄이 페이지 경계에서 잘리지 않게 했습니다. 해설지가 무조건 새 장에서 시작하던 규칙을 없애 6문항짜리 시험지는 한 장에 나옵니다.
  - 해설지의 `101. (C) comply comply`처럼 정답과 표제어가 겹쳐 찍히던 문제를 고쳤습니다.
- **첫 화면의 예시 학생·예시 시험 제거**
  - `김민수 학생`·`이서연 학생`과 `토익 Part 5·6 핵심 전치사 필수 테스트`를 기본 상태에서 지웠습니다. 새로 설치하면 빈 상태에서 목표 점수 온보딩으로 시작합니다.
  - 예전 버전이 기기에 저장해 둔 예시 데이터도 id·제목을 함께 확인해 자동으로 걷어 냅니다(실제 학생·시험은 건드리지 않음).
- **어휘 데이터 정제**
  - 확장팩 짝꿍 표현 가운데 단어와 무관하게 들어간 값 93건을 바로잡고(`cease → cope with`, `offend → make a contract with` 등), 품사 표기가 섞이거나 셀 줄바꿈이 깨진 73건을 정리했습니다.
  - `comply`의 파생어로 `complication`이 나오던 문제를 고쳤습니다(`comply/compliance/compliant`와 `complicate/complication`을 다른 가족으로 구분).
  - 뜻에 남아 있던 `a)`·`n)`·`v)` 표기(교재 데이터팩 1,188건)와 어원 칸의 자동 문장(`예문 연계 표현: …`)·셀 파편을 걷어 냈습니다.
  - `data/toeic-pdf-pack.json`의 교재 출처 표기(`ETS 4권 LC`, `ETS 5권 RC`, `day21 회사동향` 등 3,003건)를 지웠습니다.
- **표기 통일**: 오프라인 배너·홈 화면 안내의 `6,350단어` 하드코딩을 실제 단어 수로 바꾸고, 문법 문항 수를 실제 값인 **630문항**으로 통일했습니다.
- **접근성**: 10~12px 회색 라벨(`2.31:1`)을 `--vb-label` 변수로 바꿔 흰 바탕 5.8:1 · 회색 바탕 5.2:1(WCAG AA 4.5:1 이상)로 올렸습니다. 야간 모드는 `#A3ABB8`로 따로 지정했습니다.
- **검증**: 단위 82개 + 회귀 39개 통과. Playwright로 A4 인쇄 PDF를 실제 출력해 1~2쪽(문제지·해설지)을 눈으로 확인했습니다(회색 배경 0, 헤더 1회, `comply comply` 0).

## v11.2 변경 사항
- **단어 학습창 고도화 (`shared/vocab-forms.mjs`, `shared/nav-ui.mjs`)**:
  - **능동 인출 3단 전환 (`영단어→뜻` · `예문 빈칸 추론` · `뜻→영단어`)** 및 **복습 순서 필터 (`잊기 직전 순` · `오답·별표` · `안 본 새 단어`)** 추가.
  - MIT 오픈소스 `words/stemmer`(Porter Stemmer) + 라틴 이형태 정규화로 **품사별 파생어 대조표(명사·동사·형용사·부사)** 제공, `words/metaphone`(Metaphone) + Damerau-Levenshtein으로 **발음·철자 혼동 주의 어휘** 정밀 구분.
  - **토익 Part 5 품사 자리 판별 해설**, 불가산 명사 주의 안내, 실전 덩어리 표현(청크), 카드 내 **1문항 Part 5 빈칸 체크(4지선다 + '모름')** 추가.
- **학생 '내 약점 · 오답 요약' 및 '자율 토익 Part 5 어휘 실전 연습' (`shared/study-plan.mjs`, `shared/today-ui.mjs`)**:
  - 학생 홈과 오답 탭에서 자주 틀린 단어·'모름' 선택 단어·반복 망각 단어·취약 문법 단원을 한눈에 보고 원클릭 복습 가능.
  - 선생님 출제가 없어도 약점/오늘 복습/주제 범위로 **10·20·30문항 토익 Part 5 어휘 실전 연습(4지선다 + '모름')** 응시 및 복습 일정(FSRS-6) 자동 반영.
- **선생님 리포트 정밀 진단 및 A4 Part 5 인쇄지 (`shared/report-ui.mjs`)**:
  - **'모름(기본 미암기)' 비중 vs '함정 보기 오선택' 비중** 분리 진단, 최근 성적 추이, `'모름' 단어만 보강 시험`·`망설인 단어+오답 시험` 원클릭 출제, 동명이인·이름 변경 안전 매칭(`studentId` 우선) 적용.
  - A4 인쇄 시험지에 **토익 Part 5 빈칸 4지선다 문제지**와 **정답·해설지**(동일 시드로 보기 순서 일치) 모드 추가.

## v11.1 변경 사항
- **인앱 브라우저 안내**: 카카오톡·네이버·인스타그램·라인 등 앱 안 화면에서 열었을 때 Google 로그인 차단 안내 배너와 **현재 링크 복사** 버튼을 첫 화면과 두 앱 로그인 창에 표시합니다(`vbIsInAppBrowser`).
- **업데이트 적용 개선**: 서비스워커 캐시를 `v11-1`로 갱신하고, 새 버전이 준비되면 원클릭 **지금 새로고침** 막대를 띄웁니다.
- **선생님 학생 관리 보강**: 무료 한도(3명) 초과 시 유령 로컬 학생이 남거나 성공 토스트가 중복 출력되던 문제를 고쳤고, **코드 재발급** 확인창과 초대 안내 문구 복사를 통일했습니다. 아직 교사 권한이 없는 계정은 상시 안내 카드와 학생 앱 이동 버튼을 보여 줍니다.
- **결과 분석 '모름' 구분**: 선생님 결과 분석(`shared/report-ui.mjs`)과 채점 상세에서 학생이 **모름**을 고른 문항과 오답 보기를 골라 틀린 문항을 구분해 보여 줍니다.
- **학생 초대코드 편의·쉬운 한국어·C안 색상 통일**: 12자리 초대코드 입력창에 공백·하이픈·소문자·전체 초대 링크/메시지를 붙여넣어도 자동으로 추출·정규화하며(`vbNormalizeInviteCode`), 개발자·학술 용어를 쉬운 한국어로 순화하고 잔존 에메랄드(`#059669`)를 C안 코발트(`#3258C4`)·정답 초록(`#227A54`)으로 통일했습니다.

## v11 변경 사항 (선생님 학생 관리)
- 선생님 앱에 **학생 관리** 탭: 내 학생 목록(연결됨 · 초대 대기 · 이 기기만), 학생 추가·수정(이름·목표·메모), 초대 링크 복사, 초대코드 재발급, 연결 해제, 삭제, 학생별 결과로 바로 이동.
- 학생을 추가하면 로그인 상태에서 바로 서버에 등록되고 12자리 초대코드가 나옵니다. 학생은 링크를 열고 Google로 로그인하면 연결됩니다.
- **삭제**는 선생님의 학생 카드만 지웁니다. 학생의 Google 계정과 지난 시험 결과는 남습니다. **연결 해제**는 연결만 끊고 새 초대코드를 만듭니다.
- 서버 요금제 학생 수 한도(무료 3명)에 걸리면 그 사실을 알려 줍니다.
- **마이그레이션 008 필요**: `supabase/migrations/008_v11_tutor_roster.sql` — `tutor_list_students` · `tutor_reissue_invite` · `tutor_unlink_student` RPC(자기 학생만), 그리고 `students.auth_user_id`를 학생 본인(초대코드)만 채울 수 있게 하는 트리거. 적용 전에는 학생 관리 탭이 이 기기 목록만 보여 주고 안내를 띄웁니다.

## v10.4 변경 사항
기기 8종(작은 폰 360·375, 아이폰 390, 가로 폰 844×390, 아이패드 세로·가로, 노트북 1280, 큰 모니터 1920)에서 학생·교사 전 탭을 점검해 고쳤습니다. 공통 원본 `shared/responsive-ui.mjs`·`.css`.
### 휴대폰
- 하단 탭에 "단어"·"문법"이 따로 있으면 화면 위의 같은 "단어 | 문법" 전환 막대를 숨겨 학습 카드가 더 많이 보입니다(360px 폰처럼 하단 탭이 "학습" 하나로 묶이면 그대로 유지).
- 학습 화면 "1 / 100"이 두 줄로 깨지던 문제 수정.
- 교사 앱 상단 제목이 "단어…"로 잘리던 문제 → 휴대폰에서는 "단어장·결과·수업·문법" 짧은 이름, 390px 미만은 제목 대신 하단 탭으로 현재 화면 표시.
- **가로 화면**: 학습 카드가 하단 "뜻 확인" 버튼에 완전히 가려지던 문제 수정(버튼 고정 해제, 부제목·전환 막대 숨김), 교사 선택 막대 높이 축소.
### PC
- 사이드바가 있는데도 "단어 | 문법" 전환 막대가 함께 보이던 문제 수정(1024px 이상, 가로 아이패드 포함).
- 키보드: `/` 누르면 단어 검색창으로 이동(단어장·학습 화면), `Esc`로 계정·연결 창 닫기.
- 1600px 이상 큰 모니터: 긴 문단이 너무 넓게 늘어지지 않게 폭 제한.
### 검증
- 단위 58개 + 회귀 39개, 소셜 로그인 브라우저 모의 14항목 통과.
- 8개 기기 × 학생 5탭·교사 4탭: 페이지 오류 0, 가로 스크롤 0, 화면 밖으로 넘치는 요소 0.

---

# VocaBridge v10.3 — 품질 개선

## v10.3 변경 사항
- **로그인된 계정 카드**: 로그인하면 소셜 버튼·이메일 입력칸 대신 계정 카드(이름, Google/카카오/이메일, 교사/학생, 로그아웃)를 보여 줍니다.
- **저장 실패 알림**: 기기 저장 공간이 가득 차거나 시크릿 모드라서 학습 기록 저장이 실패하면 조용히 잃지 않고 한 번 알려 줍니다.
- **접근성**: 이름 없던 발음 버튼, 라벨 없던 입력칸·선택칸(이름, 방 코드, 시험 코드, 단어 검색, DAY·난이도, 결과 코드, 이메일·비밀번호)에 화면 읽기용 이름을 붙였습니다. 링크·요약(summary)에도 키보드 초점 표시.
- **터치 영역**: 휴대폰·태블릿에서 상단 아이콘 버튼(도움말·글자 크기·다크 모드·로그인)과 "무작위 10" 같은 글자 버튼의 누르는 영역을 넓혔습니다.
- 서비스워커 캐시 v10-3.
- 검증: 단위 56개 + 회귀 39개, 소셜 로그인 브라우저 모의 14항목, 학생·교사 × 휴대폰·PC·다크 전 탭 화면 점검(페이지 오류 0, 가로 스크롤 0, 이름/라벨 없는 컨트롤 0).

---

# VocaBridge v10.2 — Google · 카카오 로그인

## v10.2 변경 사항
### 소셜 로그인
- **Google · 카카오로 계속하기**: 교사·학생 앱의 계정 창(① 로그인·가입)에서 한 번에 로그인합니다. 처음이면 계정이 자동으로 만들어집니다.
- **PKCE 방식**: 토큰을 주소창(#access_token)에 싣지 않고, 이 탭에서 시작한 로그인 코드만 세션으로 바꿉니다(10분 제한). 비보안 환경에서는 Supabase 기본 방식으로 자동 대체.
- 카카오 계정에 이메일이 없으면 닉네임으로 표시합니다. 오류(서버 미설정·Redirect 미등록·KOE205·취소·시간 초과)는 알기 쉬운 안내로 보여 줍니다.
- 교사 앱에서 아직 교사 권한이 없는 계정이면 안내합니다(승인 SQL은 문서 참고).
- 로그아웃 시 서버 세션도 끊습니다. 초대 링크(?invite=)로 들어와 소셜 로그인하면 선생님 반에 자동 연결(실패 시 안내).
- 버튼 디자인: Google·카카오 브랜드 가이드 색상과 로고, 46px 터치 영역, 진행 표시, 다크 모드.
- 공통 원본: `shared/social-auth.mjs`, `shared/social-auth.css` (`npm run sync`로 두 앱에 주입)
- **설정 방법: [docs/social-login-setup.md](docs/social-login-setup.md)**, 키 자리: `.env.example`, CLI 설정 조각: `supabase/config.social-auth.toml`

### 품질 개선
- 소셜 로그인 복귀 직후 `currentSyncState` 초기화 전 접근 오류가 나던 문제 수정
- 학생 첫 방문 목표 설정 창이 초대 링크·로그인 창을 가리던 문제 수정(로그인 흐름이 끝난 뒤 표시)
- 배포본(dist)에 아이콘·학습 데이터(data/*.json)가 빠져 서비스워커 설치(오프라인)가 실패하던 문제 수정
- 배포 주소 첫 화면(`/`)이 404이던 문제 → 학생/선생님 선택 화면 추가
- 서비스워커 캐시 v10-2, 로그인 복귀 주소(?code=)는 캐시하지 않음
- Vercel·Netlify 보안 헤더(nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy), sw.js no-cache

### 검증
- `npm test` 단위 테스트(소셜 로그인 8개 추가) + 회귀 39개
- `npm run build && npm run test:oauth` 가짜 Supabase로 브라우저에서 학생(카카오)·교사(Google) PKCE 왕복·로그아웃·오류 복귀 14항목

---

# VocaBridge v8 — 교사용 · 학생용 토익 어휘·문법 교육 플랫폼

## v8 변경 사항
### 교육 내용
- **토익 전용으로 정리**: 수능 분류와 문구를 모두 없애고 단어를 토익 6개 분류로 다시 나눴습니다.
  | 분류 | 단어 수 |
  |---|---|
  | TOEIC Part 5·6 (문법·어휘) | 629 |
  | TOEIC Part 7 (독해·비즈니스) | 310 |
  | TOEIC LC (Part 1~4 듣기) | 989 |
  | TOEIC 900+ (고급 독해) | 756 |
  | TOEIC Part 7 (기술·산업·환경) | 536 |
  | TOEIC Part 5·6 (연결어·어법) | 369 |
  예전 기기에 저장된 수능 분류(직접 추가·수정한 단어, 선택해 둔 필터)는 앱을 처음 열 때 토익 분류로 자동으로 옮겨집니다(`LEGACY_CAT_MAP`).
- **단어 3,589개 (기존 4,200개)**: 토익과 관계없거나 민감한 단어·표현 611개를 뺐습니다. 단어 번호(`wx-N`)는 그대로 두어 학생의 복습 기록이 어긋나지 않습니다. 영국식 철자 중복 12개를 정리하고 17개를 미국식 철자로 바꿨습니다.
- **템플릿 예문 없음**: 자동으로 만든 문장을 쓰던 단어 1,006개에 토익 상황 예문·해석·짝꿍 표현·품사·뜻을 새로 썼습니다. 모든 단어에 실제 예문과 발음기호가 있습니다. 짝꿍 표현이나 출제 포인트가 없는 단어는 빈칸을 채우지 않고 그 항목을 숨깁니다. 기본 단어 19개(w22~w40)의 수능 예문도 토익 예문으로 바꿨습니다.
- **문법 31단원 620문항 (기존 294문항)**: 모든 단원이 20문항이며 문항·해설은 VocaBridge용으로 새로 쓴 토익 Part 5 형식입니다.

### 학습 흐름
- **오늘의 학습 (학생)**: 받은 시험 → 단어 복습 → 새 단어 → 문법 복습 → 문법 연습을 할 일 목록으로 보여 줍니다. 점수·연속 기록 같은 게임 요소는 없고, 날짜가 바뀌면 새로 시작합니다.
- **문법 학습**: 학습 현황(진단) → 단원 개념 → 10문항 세트(보기 순서를 섞고 바로 해설) → 틀린 문항은 FSRS 문법 복습. 토익 Part 5 실전 모의(30문항 10분)는 유형별 결과와 약한 단원을 보여 줍니다. 단원별 숙달도 표시.
- **예문 빈칸 = 토익 Part 5 어휘 문제**: 예문 속 단어의 실제 형태(과거형·복수형·-ing·비교급 등)를 찾아 빈칸으로 만들고 보기 4개를 같은 형태로 맞춥니다(예: postponed / canceled / approved / submitted). 동의어나 뜻이 겹쳐 정답이 둘이 될 수 있는 보기는 넣지 않습니다. 규칙은 `shared/vocab-forms.mjs`.
- **선생님 결과 분석**: 학생별 현황과 문법 유형별 정답률을 선생님이 낸 시험의 채점된 답으로만 계산합니다(학생의 자율 학습 기록은 전송하지도 보여 주지도 않음). 약한 단원으로 보강 시험을 바로 내고, 문법 시험지·정답지를 A4로 인쇄합니다.
- **시험 중 고른 답은 코발트색**: 예전에는 고른 보기가 초록색이라 정답처럼 보였습니다. 초록(정답)·빨강(오답)은 채점 뒤에만 씁니다.
- **문법 시험 출제**: 선생님이 단원을 골라 문법 시험을 보내면 학생은 결과 화면에서 해설을 보고 다시 풀 수 있습니다. 공유 코드(`VB-...`)·클라우드 어느 경로로 보내도 같은 문항이 갑니다.

### 서버 · 보안 (배포 시 확인)
- **마이그레이션 007 필요**: `supabase/migrations/007_v8_grammar_progress.sql` — `exam_results.progress_report jsonb` 열 추가(객체만, 16KB 이하). 학생이 보낸 학습 리포트는 서버에서 숫자와 단원 코드만 남겨 저장합니다.
- **submit-exam**: 문법 문항(`qType: 'grammar'`)을 서버에서 다시 채점합니다. 문항 키는 `g단원:번호` 형식만 받습니다.
- **결제 웹훅 서명 방식 변경**: 서명 대상이 원문 body에서 `${x-webhook-timestamp}.${원문 body}`로 바뀌었습니다(HMAC-SHA256, 16진수). 시각 헤더만 바꿔 다시 보내는 재전송 공격을 막습니다. 웹훅을 보내는 쪽이 아직 body만 서명한다면 옮기는 동안만 `BILLING_WEBHOOK_ALLOW_LEGACY_SIG=1`을 설정하고, 옮긴 뒤 지우세요.
- **Tailwind를 빌드할 때 컴파일**: `npm run build`가 각 앱의 `tailwind.config`로 쓰는 클래스만 담은 CSS를 만들어 HTML 안에 넣습니다. 배포본은 `cdn.tailwindcss.com`(개발용 런타임)을 쓰지 않습니다. 빌드 전에 `npm install`이 필요합니다.
- 서비스워커 캐시 이름 `v8-0`.


## V6 변경 사항 (단어 학습 화면)
- 떠올리기 먼저: 단어만 보고 뜻을 떠올린 뒤 `뜻 확인`(Space/Enter)을 눌러야 평가 버튼이 나타남. 상단 눈 아이콘으로 끄고 켬(저장됨)
- 뜻·예문을 단어 바로 아래로, 평가 버튼(모름/헷갈림/앎/쉬움 + 다음 간격 + 1~4)은 모바일에서 하단 탭 위에 고정
- 평가 되돌리기: 상단 `○○ 평가 취소` 또는 Z 키 → FSRS 일정·별표·숙지 상태까지 원복
- 이번 학습 집계(평가 수, 바로 떠올림 %)
- 상단 도구는 아이콘 한 줄로 정리, 색 박스 5개 → 한 장의 상세 카드(함께 쓰는 표현/출제 포인트/어원/헷갈리는 단어/받아쓰기/메모). 상세는 뜻 확인 후에만 열림(답 노출 방지)
- 다음 버튼은 `건너뛰기`(평가 기록 없음)

## V5.1 점검 수정
- 다크 모드에서 바탕·사이드바·상단바·전환 버튼이 밝게 남던 문제 수정.
- 선생님 앱 "1단어 수업 화면"의 복습 4버튼을 학생 앱과 같은 모양·이름(모름/헷갈림/앎/쉬움)으로 통일.
- 시험 진행 막대 색을 주 색상으로 통일, 모바일 상단 제목 잘림 완화, 단어장 행 키보드 조작(Tab·Enter·Space) 추가.
- 서비스워커 캐시 이름 v5-1.

## V5 변경 사항 (디자인 C안)
- **색·글꼴 정리**: 보라 그라데이션·반투명 블러·이모지 제거. 회색 바탕 + 흰 면, 주 색상은 차분한 코발트(#3258C4) 하나, 오답 빨강·정답 초록만 보조로 사용. Plus Jakarta Sans/JetBrains Mono 제거, Pretendard 단일 글꼴.
  - 색 변경은 `<script>tailwind.config = …</script>`(indigo/violet/purple/emerald/rose/slate 팔레트 재정의)와 `/* ===== VocaBridge v5 theme */` CSS 블록에 모여 있음.
- **선생님 단어장**: 카드 그리드 → 표(한 페이지 20개) + 오른쪽 상세 패널(발음·짝꿍 표현·예문·문법·우리 반 오답률). 보조 기능은 `···` 메뉴로, 주 동작은 하단 검은 바의 "시험 만들기".
- **학생 앱**: 모바일 하단 탭 3개(오늘 / 시험 / 학습) + 화면 상단 전환(받은 시험·오답 복습, 단어·문법). 채점 결과는 `맞은 수 / 전체` + 문항별 막대 + 틀린 단어 목록. 복습 4버튼을 크게(모름/헷갈림/앎/쉬움).
- 서비스워커 캐시 이름 v5로 변경.

## V4 변경 사항 (오픈소스 반영)
- **진짜 FSRS-6 스케줄러**: 기존 근사식을 ts-fsrs(MIT)의 FSRS-6 공식·기본 파라미터로 교체. 기존 학습 기록과 호환.
- **목표 기억률 3단계**: 여유 85% / 표준 90% / 시험 직전 95% (복습 화면에서 선택).
- **시험 자동 등급**: 정답 여부 + 응답 시간(망설임)으로 모름/불확실/앎/쉬움 4단계 자동 반영. 한 단어가 여러 문항에 나오면 가장 낮은 등급 1회만 반영.
- **학습 카드 4버튼 + 간격 미리보기 + 키보드 1~4**.
- **7일 복습 예정량 그래프, 반복 망각 단어(leech) 목록**.
- **받아쓰기 타이핑 트레이너**: 듣고 철자 입력, 글자 단위 즉시 피드백.
- `shared/fsrs-engine.mjs`가 단일 원본. 수정 후 `npm run sync`로 두 앱에 반영 (`npm run build`는 불일치 시 실패).
- 출처·라이선스: `THIRD_PARTY_NOTICES.md`

## 디렉터리 구조
```text
vocabridge_fullstack/
├── tutor/                  # 교사 전용 PWA (index.html, manifest.webmanifest, sw.js)
├── student/                # 학생 전용 PWA (index.html, manifest.webmanifest, sw.js)
├── shared/                 # 공통 ESM 모듈 단일 원본 (npm run sync로 두 앱에 주입)
│   ├── vocab-forms.mjs     #   v8 단어 변화형 · 예문 빈칸(Part 5식 보기)
│   ├── fsrs-engine.mjs     #   FSRS-6 스케줄러
│   ├── grammar-engine.mjs  #   문법 31단원 630문항 · 세트 · 모의고사 · 복습
│   ├── grammar-ui.*        #   문법 탭 화면
│   ├── study-plan.mjs      #   오늘의 학습 계획 · 학습 리포트
│   ├── today-ui.*          #   오늘의 학습 카드
│   └── report-ui.*         #   선생님 결과 분석
├── supabase/
│   ├── migrations/         # 001 -> 002 -> ... -> 006 -> 007 순차 마이그레이션
│   └── functions/          # submit-exam (서버 재채점), billing-webhook (HMAC+트랜잭션)
├── server/                 # Cloudflare Workers Web 표준 Neural TTS 프록시 예제
├── tests/                  # 단위/실행형 보안 테스트, 회귀 검사, RLS 격리 SQL, Playwright E2E
├── scripts/
│   ├── build.mjs           # dist/ 프로덕션 빌드 스크립트
│   └── verify_staging.sh   # Stage 0~5 스테이징 검증 스크립트
└── dist/                   # 빌드 산출물 (Vercel / Netlify 배포 대상)
```

## 로컬 빌드 및 테스트 (Node 20 이상)
```bash
npm install     # tailwindcss(빌드용), @playwright/test(E2E용)
npm run sync    # shared/*.mjs를 고친 뒤 두 앱에 반영
npm run build   # 동기화 확인 → dist/ 생성 (8개 파일, Tailwind CSS 내장)
npm test        # 단위·보안·문법·v8 학습 테스트(42) + Gate-0/V3 회귀(39)
```
급하게 Tailwind 없이 빌드해야 할 때만 `node scripts/build.mjs --allow-cdn` (CDN 스크립트를 그대로 내보냄).

## 스테이징 백업, 마이그레이션 및 검증 순서
1. **사전 DB 백업**: 마이그레이션 적용 전 스테이징/운영 DB 스냅샷을 백업합니다.
   ```bash
   pg_dump "$SUPABASE_DB_URL" --format=custom --file="backup_$(date +%Y%m%d_%H%M%S).dump"
   ```
2. **스테이징 환경변수 설정 및 검증 실행**:
   ```bash
   export STAGING_CONFIRM="yes"
   export PROD_PROJECT_REFS="<운영_프로젝트_REF>"
   export SUPABASE_PROJECT_REF="<스테이징_프로젝트_REF>"
   export SUPABASE_URL="https://<스테이징_프로젝트_REF>.supabase.co"
   export SUPABASE_ANON_KEY="<스테이징_ANON_KEY>"
   export SUPABASE_DB_URL="postgresql://postgres:<비밀번호>@db.<스테이징_프로젝트_REF>.supabase.co:5432/postgres"

   # 선택(실계정 JWT E2E까지 모두 PASS 처리하려면 설정, 미설정 시 SKIP으로 보고됨):
   # export TUTOR_A_TOKEN="..." TUTOR_B_TOKEN="..." STUDENT_A_TOKEN="..." STUDENT_B_TOKEN="..."
   # export TEST_STUDENT_A_ID="..." TEST_ASSIGNMENT_A_ID="..." BILLING_WEBHOOK_SECRET="..."

   bash scripts/verify_staging.sh
   ```
3. **배포**: 마이그레이션 007을 적용하고 Edge Function(`submit-exam`, `billing-webhook`)을 다시 배포한 뒤, `npm run build`로 만든 `dist/` 폴더를 Vercel 또는 Netlify에 배포하면 `/tutor`와 `/student`가 독립 PWA로 서비스됩니다.

## v8.1 (2026-12-02) 단어 미리보기 창 · 뒤로가기 안내창
- 단어 학습 화면의 "헷갈리기 쉬운 단어 / 관련 단어"를 누르면 화면을 바꾸지 않고 떠 있는 창(모바일 바텀시트, 넓은 화면 가운데 카드)으로 보여 줌. 창 안에서 다른 단어를 누르면 한 겹씩 쌓이고, 뒤로가기·Esc·바깥 클릭·닫기로 한 겹씩 닫힘. "이 단어 학습하기"는 지금 학습 덱 바로 다음 칸에 넣고 이동.
- 브라우저·안드로이드 뒤로가기: 열린 창(미리보기, 기존 모달 전부)이 있으면 그 창만 닫음. 없으면 "이전 화면으로 / 앱 종료 / 계속하기" 안내창. 시험 중이면 답이 사라질 수 있다고 경고.
- 단일 원본: shared/nav-ui.mjs, shared/nav-ui.css (npm run sync 로 두 앱에 주입). 테스트 tests/unit/v81_nav.test.mjs.
