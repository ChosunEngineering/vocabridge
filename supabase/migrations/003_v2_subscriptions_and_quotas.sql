-- Migration 003: Subscriptions, Plan Quotas & Idempotent Billing Webhook Events (Phase 5)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid unique not null references auth.users(id) on delete cascade,
  plan_code text not null default 'free' check (plan_code in ('free', 'tutor_basic', 'tutor_pro', 'academy')),
  status text not null default 'active' check (status in ('active', 'past_due', 'cancelled', 'expired')),
  student_limit int not null default 3,
  current_period_end timestamptz,
  provider text default '',
  provider_subscription_id text unique,
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_webhook_events (
  event_id text primary key,
  provider text not null,
  event_type text not null,
  processed_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
alter table public.billing_webhook_events enable row level security;

-- Tutors can ONLY read their own subscription; updates occur strictly via server-verified webhook (service role)
drop policy if exists "subscriptions_tutor_select_own" on public.subscriptions;
create policy "subscriptions_tutor_select_own" on public.subscriptions
  for select to authenticated
  using (tutor_id = auth.uid());

-- Enforce student limit quota at DB level on student insert
create or replace function public.enforce_tutor_student_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit int;
  v_current int;
begin
  select coalesce(s.student_limit, 3) into v_limit
  from public.subscriptions s
  where s.tutor_id = new.tutor_id and s.status = 'active';
  if v_limit is null then v_limit := 3; end if;

  select count(*) into v_current from public.students where tutor_id = new.tutor_id;
  if v_current >= v_limit then
    raise exception 'Student quota exceeded for current plan (limit: %)', v_limit;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_student_quota on public.students;
create trigger trg_enforce_student_quota
  before insert on public.students
  for each row execute procedure public.enforce_tutor_student_quota();
