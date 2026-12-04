# Phase 0 — 시험 생성 · 배정 · 응시 · 제출 데이터 흐름도

## 1. 기존 흐름 (V1 -> 결함 지점)
1. 교사 `assign-form` 제출 -> `newAssign` 로컬 생성 -> `autoPushAssignment(newAssign)` 호출
   - `POST /rest/v1/assignments` (`Prefer: return=minimal`로 서버 발급 UUID를 받지 않음)
   - 실패 시 빈 `catch`로 무시됨
2. 학생 `pullAutoSync()` -> `GET /rest/v1/assignments` -> `id: 'cloud-' + row.id`로 저장
3. 학생 `startExam()` -> `buildExamQuestions()` -> 5초/응답마다 `saveExamDraft()` (`localStorage`)
4. 학생 `submitExam()` -> `autoPushResult(record)` -> `POST /rest/v1/exam_results`
   - **결함**: `assignment_id` 미전송, `idempotency_key` 미전송, 권한 오류(401/403)와 네트워크 오류 미구분

## 2. V2 목표 흐름 (P0 수정 후)
1. 교사 Supabase Auth 로그인 (`POST /auth/v1/token?grant_type=password`) -> JWT `access_token` 확보
2. 교사 `autoPushAssignment(newAssign)`:
   - `idempotency_key` 생성, `status: 'assigned'`, `Prefer: return=representation`으로 서버 UUID 수령 후 로컬 `cloudId`에 기록
   - 401/403 시 `로그인 만료/권한 오류` 상태 표시(재시도 안 함), 네트워크 오류 시 영속 재시도 큐(`vocabridge_sync_queue_v1`)에 저장 후 지수 백오프 재전송
3. 학생 Supabase Auth 로그인 (초대 코드로 학생 프로필 연결 RPC 호출 가능) -> `pullAutoSync()`로 본인 배정 시험만 수신 (`cloudId = row.id`)
4. 학생 `submitExam()` -> `autoPushResult(record)`:
   - `assignment_id: cloudAssignmentId` + `idempotency_key` 포함해 `POST /rest/v1/exam_results` 전송
   - 서버 `2xx` 확인 후에만 `동기화 완료` 표시, 실패 시 `임시 답안/결과 보존 + 재전송 대기` 상태로 전환
