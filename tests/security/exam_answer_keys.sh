#!/usr/bin/env bash
# 시험 정답 보호(마이그레이션 013)를 이 컴퓨터의 임시 PostgreSQL 에서 확인한다. 운영 DB 에는 접속하지 않는다.
# 사용: PGBIN=/usr/lib/postgresql/16/bin bash tests/security/exam_answer_keys.sh   (root 면 postgres 계정으로 실행한다)
set -euo pipefail
cd "$(dirname "$0")/../.."
PGBIN="${PGBIN:-$(dirname "$(command -v initdb || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")}"
DIR="$(mktemp -d)"
AS=(); [ "$(id -u)" = 0 ] && { chown postgres "$DIR"; AS=(setpriv --reuid=postgres --regid=postgres --clear-groups); }
(cd "$DIR" && "${AS[@]}" "$PGBIN/initdb" -D "$DIR/d" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null 2>&1)
(cd "$DIR" && "${AS[@]}" "$PGBIN/pg_ctl" -D "$DIR/d" -o "-k $DIR -c listen_addresses=" -l "$DIR/log" -w start >/dev/null)
trap '(cd "$DIR" && "${AS[@]}" "$PGBIN/pg_ctl" -D "$DIR/d" -m immediate stop >/dev/null)' EXIT
run() { psql -h "$DIR" -U postgres -d postgres -v ON_ERROR_STOP=1 -qAt "$@"; }
quiet() { run "$@" 2>&1 | grep -v 'NOTICE' || true; }
M=supabase/migrations/013_v1186_exam_answer_keys.sql

run -f tests/security/supabase_stub.sql
sed '/^-- >>> BEGIN 013_/,/^-- <<< END 013_/d' supabase/schema.sql > "$DIR/before.sql"
PGOPTIONS='-c client_min_messages=warning' run -f "$DIR/before.sql"
run -f tests/security/exam_answer_keys_setup.sql >/dev/null
PGOPTIONS='-c client_min_messages=warning' run -f "$M"
PGOPTIONS='-c client_min_messages=warning' run -f "$M"   # 두 번 실행해도 같아야 한다
run -f tests/security/exam_answer_keys_check.sql 2>&1 | grep -E 'ok:|FAIL|ERROR' | sed 's/^.*NOTICE:  //'
[ "${PIPESTATUS[0]}" = 0 ]

# DB 와 화면(shared/exam-mask.mjs)의 가리는 규칙이 같은지, 앱 단어 전체로 만든 문항으로 비교한다.
node tests/security/exam_mask_cases.mjs > "$DIR/cases.jsonl"
run -c "create table public.t_cases (line jsonb)"
run -c "copy public.t_cases from stdin with (format csv, delimiter e'\x01', quote e'\x02')" < "$DIR/cases.jsonl"
run -c "do \$\$ declare n int; begin
  select count(*) into n from public.t_cases where public.vb_mask_exam_items(line -> 'items') is distinct from line -> 'masked';
  if n > 0 then raise exception 'FAIL: 가리는 규칙이 다른 문항 묶음 %', n; end if; end \$\$"
echo "ok: 가리는 규칙이 같다 ($(run -c "select sum(jsonb_array_length(line -> 'items')) from public.t_cases")문항)"

# 되돌리기
run -f supabase/rollback/013_v1186_exam_answer_keys_down.sql
[ "$(run -c "select bool_and(exam_items_snapshot = (select items from public.t_items)) from public.assignments")" = t ] && echo "ok: 되돌리면 원래 문항으로 돌아온다"
