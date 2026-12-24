# VocaBridge V2 동기화 프로토콜 (`docs/sync-protocol.md`)

## 1. 계층별 데이터 역할
- **Supabase PostgreSQL (Source of Truth)**: 인증된 계정의 학생·시험·결과 기준 데이터.
- **IndexedDB (`vocabridge_offline_db_v2`)**: 대용량 오프라인 동기화 큐(`sync_queue`) 및 시험 임시 답안(`exam_drafts`) 영속 보관 (미지원 환경 시 `localStorage` 자동 폴백).
- **Supabase Realtime WebSocket**: `assignments` / `exam_results` 변경 이벤트 수신 시 즉시 `pullAutoSync()` 트리거 (30초 Phoenix Heartbeat 유지).
- **주기적 폴링 (보조)**: Realtime 연결 중 30초, 미연결 시 10초 간격으로 누락 이벤트 보완.

## 2. 시험 제출 경로 (Server-Verified First)
1. 학생 제출 시 `POST /functions/v1/submit-exam` (JWT 인증 + 서버 측 `words_snapshot` 대조 재채점)을 우선 호출.
2. Edge Function 미배포(404) 환경에서만 RLS 보호 `POST /rest/v1/exam_results`로 폴백 (`assignment_id` + `idempotency_key` 필수 포함).
3. 401/403 오류는 재시도하지 않고 `로그인 만료` 안내; 네트워크/5xx 오류는 IndexedDB + `localStorage` 큐에 저장 후 지수 백오프(3s→6s→12s→최대 60s)로 자동 재전송.

## 3. v8 추가 사항
- 문법 시험 문항은 시험 스냅샷(`examItemsSnapshot`)에 `qType: 'grammar'`, 문항 키(`g단원:번호`), 단원 코드, 해설과 함께 저장되어 공유 코드(`VB-...`) · 클라우드 · 서버 재채점이 모두 같은 문항을 씁니다.
- 학생 결과에는 자율 학습 기록이 붙지 않습니다(`exam_results.progress_report`는 비워 보냄, 예전 앱이 보낸 값도 화면에 쓰지 않음). 선생님 앱의 결과 분석은 직접 낸 시험의 채점된 답만 사용합니다.
