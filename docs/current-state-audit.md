# Phase 0 — 현재 코드베이스 정밀 조사 보고서 (Current State Audit)

> 이 문서는 V1 → V2 전환 때의 조사 기록입니다. 아래 단어 수·파일 크기는 그 당시 값입니다. v8 현재 상태(토익 단어 3,589개, 문법 31단원 620문항)는 `README.md`의 "v8 변경 사항"을 보세요.

## 1. 파일 구성 및 실측 크기
- `tutor/index.html`: 1074.7 KB (단일 HTML, 4,200단어 압축 배열 + 8대 심층 문법 유닛 + AI 인지 엔진 + OCR 포함)
- `student/index.html`: 1046.9 KB (단일 HTML, 4,200단어 압축 배열 + 8대 심층 문법 유닛 + 시험 러너 + 임시저장 포함)
- `supabase/schema.sql`: 4개 테이블(`students`, `custom_words`, `assignments`, `exam_results`) 정의

## 2. 실제 코드에서 확인된 P0 결함 (Fact)
1. **익명 공개 RLS 정책 존재 (`supabase/schema.sql`)**:
   - 확인된 정책: `Allow anon read assignments`, `Allow anon insert assignments`, `Allow anon read results`, `Allow anon insert results`
   - `profiles` 테이블 및 `students.auth_user_id` 미존재.
2. **`exam_results.assignment_id` 누락 (`student/index.html` -> `autoPushResult`)**:
   - `POST /rest/v1/exam_results` 요청 본문에 `assignment_id`와 `idempotency_key`가 빠져 있어 서버 DB에서 결과와 시험 간 외래키 연결이 끊어짐.
3. **빈 `catch` 블록 및 동기화 상태 미표시**:
   - `tutor/index.html` 빈 catch: 12건, `student/index.html` 빈 catch: 15건.
   - `autoPushAssignment`, `autoPushResult`, `pullAutoSync`에서 네트워크/인증 오류를 삼키고 UI에 실패·대기 상태를 노출하지 않음.
4. **PWA 경로 불일치 및 서비스 워커 미등록**:
   - `manifest.json`과 `sw.js`가 루트 `./index.html`을 가리키나 실제 진입점은 `tutor/index.html`, `student/index.html`.
   - `serviceWorker.register`: 교사용=False, 학생용=False.
   - `<link rel="manifest">`: 교사용=False, 학생용=False.
5. **TTS 프록시 런타임 불일치 (`server/tts_proxy_example.js`)**:
   - Cloudflare Workers 주석이 있으나 Node 전용 `process.env`와 `Buffer.from`을 사용.

## 3. localStorage 키 목록
- 교사용: `vocabridge_auto_sync`, `vocabridge_shared_bus_v1`, `vocabridge_tutor_v2`, `vocabridge_wordlist.json`
- 학생용: `vocabridge_auto_sync`, `vocabridge_exam_draft_v1`, `vocabridge_shared_bus_v1`, `vocabridge_student_v2`, `vocabridge_wordlist.json`

## 4. ASSUMPTION (확인 필요 항목)
- `ASSUMPTION-1`: 실제 운영 Supabase 프로젝트의 기존 테이블에 이미 쌓인 운영 행(row) 존재 여부는 외부 환경이므로 마이그레이션은 100% 멱등성(`IF NOT EXISTS`, `DROP POLICY IF EXISTS`) 기준으로 작성한다.
- `ASSUMPTION-2`: 학생 계정 로그인 전 과외 현장의 즉시 체험/오프라인 호환을 위해 `VB-...`/`VBR-...` 수동 코드 및 `BroadcastChannel` 보조 기능은 보존하되, 클라우드 DB 접근은 인증된 JWT(`authenticated`)에만 허용한다.
