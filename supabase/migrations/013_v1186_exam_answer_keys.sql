-- Migration 013: 시험을 내기 전에는 정답이 학생 기기로 가지 않게 한다.
--
-- 원인: 학생은 자기 assignments 행을 통째로 읽는다(실시간 알림에도 같은 내용이 실린다).
--       exam_items_snapshot 에 acceptableAnswers(정답)와 정답을 알려 주는 뜻·단어·예문·해설이 함께 있어,
--       화면에는 안 보여도 브라우저 개발자 도구로 제출 전에 꺼내 볼 수 있었다.
--
-- 바꾸는 것
--  1) exam_answer_keys: 정답이 든 원래 문항을 따로 둔다. 시험을 낸 선생님과 서버만 읽는다.
--  2) assignments.exam_items_snapshot: 제출 전에는 문제를 푸는 데 필요한 값만 남긴다.
--     선생님 앱은 지금처럼 원래 문항을 보내면 되고, 저장하는 순간 DB가 나눠 담는다(옛 화면도 그대로 된다).
--  3) 제출되면(status = 'submitted') 원래 문항을 되돌려, 학생이 결과·오답을 보고 다시 풀 수 있게 한다.
--  4) 이미 보낸 시험 중 아직 내지 않은 것도 같은 방식으로 나눠 담는다. 낸 시험은 그대로 둔다.
--
-- 적용 순서: submit-exam Edge Function → 앱 → 이 파일. (docs/exam-answer-protection.md)
--            submit-exam 을 먼저 바꾸지 않으면 제출이 422 로 실패한다.
-- 되돌리기: supabase/rollback/013_v1186_exam_answer_keys_down.sql
-- 가리는 규칙은 shared/exam-mask.mjs 와 같아야 한다. 확인: tests/security/exam_answer_keys.sh

begin;

-- =========================================================================
-- 1) 정답 보관 표
-- =========================================================================
create table if not exists public.exam_answer_keys (
  -- 새 시험은 assignments 행보다 먼저 담기므로 참조 검사를 커밋 때로 미룬다.
  assignment_id uuid primary key references public.assignments(id) on delete cascade deferrable initially deferred,
  items jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.exam_answer_keys enable row level security;
revoke all on table public.exam_answer_keys from public, anon, authenticated;
grant select on table public.exam_answer_keys to authenticated;
grant all on table public.exam_answer_keys to service_role;

drop policy if exists exam_answer_keys_tutor_select on public.exam_answer_keys;
create policy exam_answer_keys_tutor_select on public.exam_answer_keys
  for select to authenticated
  using (
    public.is_tutor()
    and exists (
      select 1 from public.assignments a
      where a.id = exam_answer_keys.assignment_id and a.tutor_id = auth.uid()
    )
  );

-- =========================================================================
-- 2) 문항 가리기 (shared/exam-mask.mjs 와 같은 규칙)
-- =========================================================================

-- 녹음 파일 이름: 소문자로 바꾸고 끝 문장부호를 뗀 글의 FNV-1a 32비트 (shared/voice-files.mjs vbVoiceName)
create or replace function public.vb_voice_name(p_text text)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  b bytea := convert_to(lower(regexp_replace(coalesce(p_text, ''), '[.!?,;:[:space:]]+$', '')), 'UTF8');
  h bigint := 2166136261;
begin
  for i in 0 .. length(b) - 1 loop
    h := ((h # get_byte(b, i)) * 16777619) & 4294967295;
  end loop;
  return lpad(to_hex(h), 8, '0');
end;
$$;

create or replace function public.vb_mask_exam_items(p_items jsonb)
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'masked', true,
      'itemId', 'q' || n,
      'wordId', 'q' || n,
      'qType', q,
      'options', case when jsonb_typeof(it -> 'options') = 'array' then it -> 'options' else '[]'::jsonb end,
      'word', case q
        when 'collocation' then ''
        when 'spelling' then left(ans, 1) || repeat('_', greatest(char_length(ans) - 1, 0))
        else coalesce(it ->> 'word', '') end,
      'meaning', case when q = 'spelling' then coalesce(it ->> 'meaning', '') else '' end,
      'ipa', case when q = 'meaning' then coalesce(it ->> 'ipa', '') else '' end,
      'pos', case when q = 'collocation' then '' else coalesce(it ->> 'pos', '') end,
      'exampleEn', case when q = 'collocation' and blanked is distinct from it ->> 'exampleEn' then coalesce(blanked, '') else '' end,
      'exampleKo', case when q = 'collocation' then coalesce(it ->> 'exampleKo', '') else '' end,
      'grammar', ''
    )
    || case when q = 'spelling' then jsonb_build_object('voice', public.vb_voice_name(ans)) else '{}'::jsonb end
    || case when q = 'grammar' and n = 1 then jsonb_build_object('unitId', coalesce(it ->> 'unitId', '')) else '{}'::jsonb end
    order by n), '[]'::jsonb)
  from (
    select
      e.n,
      e.it,
      coalesce(e.it ->> 'qType', '') as q,
      a.ans,
      case when a.ans <> '' then regexp_replace(
        e.it ->> 'exampleEn',
        '(?<![A-Za-z''’-])(?:'
          || regexp_replace(regexp_replace(a.ans, '([.*+?^${}()|\[\]\\])', '\\\1', 'g'), '\s+', '\\s+', 'g')
          || case when btrim(e.it ->> 'word') ~ '^[A-Za-z]{3,}$'
               then '|' || regexp_replace(btrim(e.it ->> 'word'), '[ey]$', '', 'i') || '(?:s|es|ed|ing|e|y|ies|ied)?' else '' end
          || ')(?![A-Za-z-])',
        '____', 'gi') end as blanked
    from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end)
      with ordinality as e(it, n)
    cross join lateral (
      select btrim(coalesce(case when jsonb_typeof(e.it -> 'acceptableAnswers') = 'array'
        then e.it -> 'acceptableAnswers' ->> 0 end, '')) as ans
    ) a
  ) s;
$$;

-- 정답이 하나라도 든 문항 목록인지
create or replace function public.vb_exam_items_have_answers(p_items jsonb)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $$
  select jsonb_typeof(p_items) = 'array'
    and jsonb_path_exists(p_items, '$[*].acceptableAnswers[*]');
$$;

revoke all on function public.vb_voice_name(text) from public, anon, authenticated;
revoke all on function public.vb_mask_exam_items(jsonb) from public, anon, authenticated;
revoke all on function public.vb_exam_items_have_answers(jsonb) from public, anon, authenticated;

-- =========================================================================
-- 3) 이미 보낸 시험: 내지 않은 것만 나눠 담는다
-- =========================================================================
drop trigger if exists trg_guard_assignment_snapshot on public.assignments;

insert into public.exam_answer_keys (assignment_id, items)
select id, exam_items_snapshot
from public.assignments
where status <> 'submitted' and public.vb_exam_items_have_answers(exam_items_snapshot)
on conflict (assignment_id) do update set items = excluded.items;

update public.assignments
set exam_items_snapshot = public.vb_mask_exam_items(exam_items_snapshot)
where status <> 'submitted' and public.vb_exam_items_have_answers(exam_items_snapshot);

-- =========================================================================
-- 4) 앞으로 저장되는 시험
-- =========================================================================
create or replace function public.guard_assignment_snapshot_immutability()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full jsonb;
begin
  if tg_op = 'UPDATE' then
    if old.status in ('in_progress', 'submitted')
       and new.exam_items_snapshot is distinct from old.exam_items_snapshot then
      raise exception 'Cannot modify exam_items_snapshot after exam has started or been submitted';
    end if;
    new.updated_at := now();
  end if;

  if new.status = 'submitted' then
    -- 제출됨: 원래 문항을 되돌린다. 보관한 것이 없으면(013 이전에 낸 시험) 그대로 둔다.
    if tg_op = 'UPDATE' and old.status is distinct from 'submitted' then
      select k.items into v_full from public.exam_answer_keys k where k.assignment_id = new.id;
      if v_full is not null then
        new.exam_items_snapshot := v_full;
      end if;
    end if;
  elsif public.vb_exam_items_have_answers(new.exam_items_snapshot) then
    -- 제출 전: 정답이 든 원래 문항은 따로 담고, 학생이 읽는 행에는 가린 문항만 남긴다.
    insert into public.exam_answer_keys (assignment_id, items)
    values (new.id, new.exam_items_snapshot)
    on conflict (assignment_id) do update set items = excluded.items;
    new.exam_items_snapshot := public.vb_mask_exam_items(new.exam_items_snapshot);
  end if;
  return new;
end;
$$;

create trigger trg_guard_assignment_snapshot
  before insert or update on public.assignments
  for each row execute procedure public.guard_assignment_snapshot_immutability();

commit;

-- PostgREST 스키마 캐시 갱신(새 표가 바로 보이게)
notify pgrst, 'reload schema';
