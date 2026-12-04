#!/usr/bin/env bash
# VocaBridge V3 — Stage 0..5 Supabase Staging Verification Script
# Does NOT echo secrets/DB URLs, enforces project-ref consistency, uses Supabase CLI migration workflow,
# passes apikey header on HTTP checks, separates gateway 401 from JWT authz checks, and reports PASS/FAIL/SKIP honestly.

set -euo pipefail

PASS_CNT=0
FAIL_CNT=0
SKIP_CNT=0
REPORT_LINES=()

record() {
  local status="$1" name="$2" detail="${3:-}"
  case "$status" in
    PASS) PASS_CNT=$((PASS_CNT+1)) ;;
    FAIL) FAIL_CNT=$((FAIL_CNT+1)) ;;
    SKIP) SKIP_CNT=$((SKIP_CNT+1)) ;;
  esac
  REPORT_LINES+=("[$status] $name${detail:+ — $detail}")
}

echo "=== Stage 0: Preconditions & Project Ref Safety Guard ==="
for cmd in supabase curl jq; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "ERROR: missing required command: $cmd" >&2; exit 1; }
done

: "${SUPABASE_PROJECT_REF:?Set SUPABASE_PROJECT_REF}"
: "${SUPABASE_URL:?Set SUPABASE_URL}"
: "${SUPABASE_ANON_KEY:?Set SUPABASE_ANON_KEY}"

if [[ "${STAGING_CONFIRM:-}" != "yes" ]]; then
  echo "ERROR: Set STAGING_CONFIRM=yes after confirming '$SUPABASE_PROJECT_REF' is a non-production staging project." >&2
  exit 1
fi

if [[ -n "${PROD_PROJECT_REFS:-}" ]]; then
  IFS=',' read -ra PROD_ARR <<< "$PROD_PROJECT_REFS"
  for pref in "${PROD_ARR[@]}"; do
    if [[ "$SUPABASE_PROJECT_REF" == "$pref" ]]; then
      echo "ERROR: Refusing to run against blocked production project ref: $SUPABASE_PROJECT_REF" >&2
      exit 1
    fi
  done
fi

API_HOST="${SUPABASE_URL#https://}"
API_HOST="${API_HOST#http://}"
API_HOST="${API_HOST%%/*}"
API_HOST="${API_HOST%%:*}"
EXPECTED_API_HOST="${SUPABASE_PROJECT_REF}.supabase.co"
if [[ "$API_HOST" != "$EXPECTED_API_HOST" ]]; then
  echo "ERROR: SUPABASE_URL host ($API_HOST) does not match SUPABASE_PROJECT_REF ($EXPECTED_API_HOST)" >&2
  exit 1
fi

if [[ -n "${SUPABASE_DB_URL:-}" ]]; then
  DB_AFTER_AT="${SUPABASE_DB_URL#*@}"
  DB_HOST="${DB_AFTER_AT%%[:/]*}"
  EXPECTED_DB_HOST="db.${SUPABASE_PROJECT_REF}.supabase.co"
  if [[ "$DB_HOST" != "$EXPECTED_DB_HOST" && "${ALLOW_POOLER_HOST:-0}" != "1" ]]; then
    echo "ERROR: DB host ($DB_HOST) does not match $EXPECTED_DB_HOST (set ALLOW_POOLER_HOST=1 for pooler)" >&2
    exit 1
  fi
  echo "  Project Ref: $SUPABASE_PROJECT_REF | API Host: $API_HOST | DB Host: $DB_HOST (verified)"
else
  echo "  Project Ref: $SUPABASE_PROJECT_REF | API Host: $API_HOST (SUPABASE_DB_URL omitted)"
fi
record PASS "Stage 0 Project Ref & Host Consistency" "$API_HOST"

echo "=== Stage 1: Supabase CLI Migration History & db push ==="
supabase link --project-ref "$SUPABASE_PROJECT_REF"
echo "  Migration history BEFORE push:"
supabase migration list
supabase db push
echo "  Migration history AFTER push:"
supabase migration list
record PASS "Stage 1 Supabase CLI Migrations (001..007)" "applied via supabase db push"

echo "=== Stage 2: Database RLS & Permission Matrix ==="
if [[ -n "${SUPABASE_DB_URL:-}" ]] && command -v psql >/dev/null 2>&1; then
  if psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f tests/security/rls_verification.sql; then
    record PASS "Stage 2 RLS SQL Verification Matrix" "tests/security/rls_verification.sql"
  else
    record FAIL "Stage 2 RLS SQL Verification Matrix" "SQL assertion failed"
  fi
else
  record SKIP "Stage 2 RLS SQL Verification Matrix" "SUPABASE_DB_URL or psql not provided"
fi

echo "=== Stage 3: Edge Function Deployment ==="
supabase functions deploy submit-exam --project-ref "$SUPABASE_PROJECT_REF"
supabase functions deploy billing-webhook --project-ref "$SUPABASE_PROJECT_REF" --no-verify-jwt
record PASS "Stage 3 Edge Functions Deploy" "submit-exam (JWT on), billing-webhook (HMAC)"

echo "=== Stage 4: HTTP Gateway & Real-JWT Security Smoke Checks ==="
# 4.1 Gateway unauthenticated rejection (401/403)
CODE_GW=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/functions/v1/submit-exam"   -H "apikey: $SUPABASE_ANON_KEY"   -H "Content-Type: application/json" -d '{"assignment_id":"00000000-0000-0000-0000-000000000000","answers":[]}')
if [[ "$CODE_GW" == "401" || "$CODE_GW" == "403" ]]; then
  record PASS "Gateway Unauthenticated submit-exam Rejection" "HTTP $CODE_GW"
else
  record FAIL "Gateway Unauthenticated submit-exam Rejection" "HTTP $CODE_GW (expected 401/403)"
fi

# 4.2 Invalid JWT rejection
CODE_BAD_JWT=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/functions/v1/submit-exam"   -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer invalid.jwt.token"   -H "Content-Type: application/json" -d '{"assignment_id":"00000000-0000-0000-0000-000000000000","answers":[]}')
if [[ "$CODE_BAD_JWT" == "401" || "$CODE_BAD_JWT" == "403" ]]; then
  record PASS "Invalid JWT Rejection on submit-exam" "HTTP $CODE_BAD_JWT"
else
  record FAIL "Invalid JWT Rejection on submit-exam" "HTTP $CODE_BAD_JWT (expected 401/403)"
fi

# 4.3 Anon REST read block check
ANON_RES=$(curl -s -w "\n%{http_code}" "$SUPABASE_URL/rest/v1/students?select=id&limit=1"   -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $SUPABASE_ANON_KEY")
ANON_CODE=$(echo "$ANON_RES" | tail -n1)
ANON_BODY=$(echo "$ANON_RES" | sed '$d')
if [[ "$ANON_CODE" == "401" || "$ANON_CODE" == "403" || "$ANON_BODY" == "[]" ]]; then
  record PASS "Anon REST Read Blocked on students" "HTTP $ANON_CODE"
else
  record FAIL "Anon REST Read Blocked on students" "HTTP $ANON_CODE"
fi

# 4.4 Billing webhook missing timestamp/signature rejection + optional HMAC/replay test
CODE_HOOK=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/functions/v1/billing-webhook"   -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" -d '{"id":"smoke_1"}')
if [[ "$CODE_HOOK" == "401" ]]; then
  record PASS "Billing Webhook Missing Timestamp/Signature" "HTTP 401"
else
  record FAIL "Billing Webhook Missing Timestamp/Signature" "HTTP $CODE_HOOK (expected 401)"
fi

if [[ -n "${BILLING_WEBHOOK_SECRET:-}" ]] && command -v openssl >/dev/null 2>&1; then
  EXPIRED_TS=$(( $(date +%s) - 600 ))
  HOOK_PAYLOAD='{"id":"evt_replay_test","tutor_id":"11111111-1111-4111-8111-111111111111","plan_code":"tutor_pro","status":"active"}'
  # v8: signature covers "<timestamp>.<raw body>"
  HOOK_SIG=$(printf '%s.%s' "$EXPIRED_TS" "$HOOK_PAYLOAD" | openssl dgst -sha256 -hmac "$BILLING_WEBHOOK_SECRET" -hex | awk '{print $NF}')
  CODE_REPLAY=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/functions/v1/billing-webhook"     -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json"     -H "x-webhook-timestamp: $EXPIRED_TS" -H "x-webhook-signature: $HOOK_SIG" -d "$HOOK_PAYLOAD")
  if [[ "$CODE_REPLAY" == "401" ]]; then
    record PASS "Billing Webhook Expired Timestamp Replay Rejection" "HTTP 401"
  else
    record FAIL "Billing Webhook Expired Timestamp Replay Rejection" "HTTP $CODE_REPLAY (expected 401)"
  fi
  # v8: a captured signature cannot be replayed with a fresh timestamp header
  FRESH_TS=$(date +%s)
  CODE_SWAP=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/functions/v1/billing-webhook"     -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json"     -H "x-webhook-timestamp: $FRESH_TS" -H "x-webhook-signature: $HOOK_SIG" -d "$HOOK_PAYLOAD")
  if [[ "$CODE_SWAP" == "401" ]]; then
    record PASS "Billing Webhook Timestamp-Bound Signature" "HTTP 401"
  else
    record FAIL "Billing Webhook Timestamp-Bound Signature" "HTTP $CODE_SWAP (expected 401)"
  fi
else
  record SKIP "Billing Webhook Expired Timestamp Replay Rejection" "BILLING_WEBHOOK_SECRET or openssl not set"
  record SKIP "Billing Webhook Timestamp-Bound Signature" "BILLING_WEBHOOK_SECRET or openssl not set"
fi

# 4.5 Real-JWT Student A/B Cross-Account & Role Permission Checks
if [[ -n "${STUDENT_A_TOKEN:-}" && -n "${STUDENT_B_TOKEN:-}" && -n "${TEST_ASSIGNMENT_A_ID:-}" ]]; then
  STU_A_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$SUPABASE_URL/rest/v1/assignments?id=eq.$TEST_ASSIGNMENT_A_ID&select=id"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $STUDENT_A_TOKEN")
  if [[ "$STU_A_CODE" == "200" ]]; then
    record PASS "Student A Can Read Own Assignment" "HTTP 200"
  else
    record FAIL "Student A Can Read Own Assignment" "HTTP $STU_A_CODE"
  fi

  STU_B_READ=$(curl -s "$SUPABASE_URL/rest/v1/assignments?id=eq.$TEST_ASSIGNMENT_A_ID&select=id"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $STUDENT_B_TOKEN")
  if [[ "$STU_B_READ" == "[]" ]]; then
    record PASS "Student B Cannot Read Student A Assignment" "0 rows"
  else
    record FAIL "Student B Cannot Read Student A Assignment" "unexpected rows"
  fi

  STU_CW_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/rest/v1/custom_words"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $STUDENT_A_TOKEN"     -H "Content-Type: application/json" -d '{"word":"forbidden","meaning":"금지"}')
  if [[ "$STU_CW_CODE" == "401" || "$STU_CW_CODE" == "403" ]]; then
    record PASS "Student A Cannot Insert Teacher custom_words" "HTTP $STU_CW_CODE"
  else
    record FAIL "Student A Cannot Insert Teacher custom_words" "HTTP $STU_CW_CODE"
  fi

  STU_B_SUBMIT=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$SUPABASE_URL/functions/v1/submit-exam"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $STUDENT_B_TOKEN"     -H "Content-Type: application/json" -d "{\"assignment_id\":\"$TEST_ASSIGNMENT_A_ID\",\"answers\":[{\"itemId\":\"x\",\"userAns\":\"y\"}]}")
  if [[ "$STU_B_SUBMIT" == "403" || "$STU_B_SUBMIT" == "401" ]]; then
    record PASS "Student B Cannot Submit Student A Assignment" "HTTP $STU_B_SUBMIT"
  else
    record FAIL "Student B Cannot Submit Student A Assignment" "HTTP $STU_B_SUBMIT"
  fi
else
  record SKIP "Real-JWT Student Cross-Account Isolation & Submit" "STUDENT_A_TOKEN / STUDENT_B_TOKEN / TEST_ASSIGNMENT_A_ID not set"
fi

# 4.6 Optional Tampered Payload + Idempotency Submit Check (requires disposable TEST_ASSIGNMENT_A_ID + TEST_FIRST_ITEM_ID)
if [[ "${RUN_SUBMIT_TAMPER_E2E:-0}" == "1" && -n "${STUDENT_A_TOKEN:-}" && -n "${TEST_ASSIGNMENT_A_ID:-}" && -n "${TEST_FIRST_ITEM_ID:-}" ]]; then
  SUB1=$(curl -s "$SUPABASE_URL/functions/v1/submit-exam"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $STUDENT_A_TOKEN"     -H "Content-Type: application/json"     -d "{\"assignment_id\":\"$TEST_ASSIGNMENT_A_ID\",\"score\":100,\"answers\":[{\"itemId\":\"$TEST_FIRST_ITEM_ID\",\"qType\":\"meaning\",\"correctAnswer\":\"FORGED\",\"userAns\":\"FORGED\"}]}")
  SUB2=$(curl -s "$SUPABASE_URL/functions/v1/submit-exam"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $STUDENT_A_TOKEN"     -H "Content-Type: application/json"     -d "{\"assignment_id\":\"$TEST_ASSIGNMENT_A_ID\",\"answers\":[{\"itemId\":\"$TEST_FIRST_ITEM_ID\",\"userAns\":\"FORGED\"}]}")
  SCORE1=$(echo "$SUB1" | jq -r '.score // -1')
  DUP2=$(echo "$SUB2" | jq -r '.duplicate // false')
  if [[ "$SCORE1" == "0" && ( "$DUP2" == "true" || $(echo "$SUB2" | jq -r '.error // empty') != "" ) ]]; then
    record PASS "Server Anti-Tampering Grading & Duplicate Idempotency" "score=$SCORE1"
  else
    record FAIL "Server Anti-Tampering Grading & Duplicate Idempotency" "score=$SCORE1 dup2=$DUP2"
  fi
else
  record SKIP "Server Anti-Tampering Grading & Duplicate Idempotency" "set RUN_SUBMIT_TAMPER_E2E=1 with disposable assignment & itemId"
fi

# 4.7 Optional Invite Code 5-Fail Rate-Limit Persistence Check
if [[ "${RUN_INVITE_RATE_LIMIT_TEST:-0}" == "1" && -n "${STUDENT_B_TOKEN:-}" ]]; then
  LAST_ERR=""
  for i in 1 2 3 4 5 6; do
    INV_RES=$(curl -s -X POST "$SUPABASE_URL/rest/v1/rpc/link_student_by_invite_code"       -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $STUDENT_B_TOKEN"       -H "Content-Type: application/json" -d '{"p_invite_code":"INVALID00000"}')
    LAST_ERR=$(echo "$INV_RES" | jq -r '.error // empty')
  done
  if [[ "$LAST_ERR" == "rate_limited" ]]; then
    record PASS "Invite Code 5-Fail Rate Limit Persistence" "6th attempt -> rate_limited"
  else
    record FAIL "Invite Code 5-Fail Rate Limit Persistence" "6th error=$LAST_ERR"
  fi
else
  record SKIP "Invite Code 5-Fail Rate Limit Persistence" "set RUN_INVITE_RATE_LIMIT_TEST=1 with STUDENT_B_TOKEN"
fi

# 4.8 Real-JWT Tutor A/B Isolation
if [[ -n "${TUTOR_A_TOKEN:-}" && -n "${TUTOR_B_TOKEN:-}" && -n "${TEST_STUDENT_A_ID:-}" ]]; then
  TUT_A_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$SUPABASE_URL/rest/v1/students?id=eq.$TEST_STUDENT_A_ID&select=id"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $TUTOR_A_TOKEN")
  TUT_B_READ=$(curl -s "$SUPABASE_URL/rest/v1/students?id=eq.$TEST_STUDENT_A_ID&select=id"     -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $TUTOR_B_TOKEN")
  if [[ "$TUT_A_CODE" == "200" && "$TUT_B_READ" == "[]" ]]; then
    record PASS "Tutor A/B Cross-Account Isolation" "Tutor A=200, Tutor B=0 rows"
  else
    record FAIL "Tutor A/B Cross-Account Isolation" "Tutor A=$TUT_A_CODE"
  fi
else
  record SKIP "Real-JWT Tutor Cross-Account Isolation" "TUTOR_A_TOKEN / TUTOR_B_TOKEN / TEST_STUDENT_A_ID not set"
fi

echo ""
echo "=== Stage 5: Staging Verification Report ==="
for line in "${REPORT_LINES[@]}"; do
  echo "  $line"
done
echo "Summary: PASS=$PASS_CNT FAIL=$FAIL_CNT SKIP=$SKIP_CNT"

if [[ "$FAIL_CNT" -gt 0 ]]; then
  echo "STAGING VERIFICATION FAILED (FAIL=$FAIL_CNT)" >&2
  exit 1
fi
if [[ "$SKIP_CNT" -gt 0 ]]; then
  echo "STAGING VERIFICATION INCOMPLETE (PASS=$PASS_CNT, SKIP=$SKIP_CNT — see skipped items above)"
  exit 0
fi
echo "ALL LIVE STAGING CHECKS PASSED ($PASS_CNT/$PASS_CNT)!"
