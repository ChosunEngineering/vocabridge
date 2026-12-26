-- Migration 013 되돌리기: 정답이 든 원래 문항을 assignments 로 되돌리고 예전 방식으로 돌아간다.
-- 앱과 submit-exam 은 두 방식을 모두 처리하므로 이 파일만 실행하면 된다.
-- 되돌리면 제출 전 정답이 다시 학생 기기로 간다. 정답 보관 표는 지우지 않고 남긴다.

begin;

drop trigger if exists trg_guard_assignment_snapshot on public.assignments;

update public.assignments a
set exam_items_snapshot = k.items
from public.exam_answer_keys k
where k.assignment_id = a.id and a.status <> 'submitted';

create or replace function public.guard_assignment_snapshot_immutability()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status in ('in_progress', 'submitted')
     and new.exam_items_snapshot is distinct from old.exam_items_snapshot then
    raise exception 'Cannot modify exam_items_snapshot after exam has started or been submitted';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_guard_assignment_snapshot
  before update on public.assignments
  for each row execute procedure public.guard_assignment_snapshot_immutability();

commit;
