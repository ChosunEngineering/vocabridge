-- Migration 007 (v8): 학습 리포트 저장 칸 + 토익 Part 5 문법 문항 지원
-- Strictly additive migration. Does NOT modify 001..006.
--  - exam_results.progress_report: 학생 기기가 보낸 학습 리포트(어휘 복습 현황 · 문법 단원별 정답률).
--    submit-exam Edge Function이 숫자·단원 코드만 남겨(sanitize) service_role로 기록한다.
--  - 문법 문항(qType 'grammar')은 Edge Function 채점 목록(ALLOWED_QTYPES)에서 허용한다. DB 변경 없음.

alter table public.exam_results
  add column if not exists progress_report jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'exam_results_progress_report_shape'
      and conrelid = 'public.exam_results'::regclass
  ) then
    alter table public.exam_results
      add constraint exam_results_progress_report_shape
      check (
        progress_report is null
        or (jsonb_typeof(progress_report) = 'object' and pg_column_size(progress_report) <= 16384)
      );
  end if;
end;
$$;

comment on column public.exam_results.progress_report is
  'v8 learning report: {v, at, vocab{studied,due,solid,leeches}, grammar{units[{u,n,c,m,s,t}],wrong,due,at}, today{newWords,reviews,grammar}} — written only by submit-exam (service_role)';
