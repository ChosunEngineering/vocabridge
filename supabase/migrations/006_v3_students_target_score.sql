-- Migration 006: Align public.students schema with V2/V3 tutor cloud auto-sync payload
-- Strictly additive migration. Does NOT modify 001..005.

alter table public.students
  add column if not exists target_score text not null default '';
