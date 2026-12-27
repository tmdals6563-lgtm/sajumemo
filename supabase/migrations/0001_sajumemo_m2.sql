-- ============================================================================
-- SajuMemo M2 — AI report storage, deny-by-default RLS, atomic follow-up counter
-- ============================================================================
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- The Cloudflare Worker talks to these tables ONLY with the service_role key, which lives in
-- the Worker secret store (never in the browser, never in git).
--
-- Privacy by design:
--   * reports.chart_snapshot / partner_chart_snapshot hold the SANITIZED chart payload only
--     (no name, no email, no raw birth date/time, no city). A CHECK constraint rejects rows
--     that carry personal keys even if application code regresses.
--   * The buyer's email address is used once (Resend) and never stored.
--   * Access tokens are stored as SHA-256 hashes only.
--   * report_followups rows are deleted with the report (ON DELETE CASCADE).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- updated_at helper
-- ----------------------------------------------------------------------------
create or replace function public.sajumemo_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- reports — one row per paid report (created only by the verified payment webhook)
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  -- SHA-256 hex of the 256-bit opaque access token (raw token is never stored)
  access_token_hash text not null unique check (access_token_hash ~ '^[0-9a-f]{64}$'),
  product_id text not null check (product_id in ('newyear2027', 'full', 'couple', 'bundle')),
  lang text not null default 'ko' check (lang in ('ko', 'en', 'ja')),
  -- Calculated chart only: day master, pillars + elements, element counts, ten gods, luck.
  chart_snapshot jsonb,
  partner_chart_snapshot jsonb,
  report_json jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'generating', 'ready', 'failed', 'deleted')),
  followup_remaining integer not null default 3 check (followup_remaining >= 0),
  followup_total integer not null default 3
    check (followup_total between 1 and 10 and followup_remaining <= followup_total),
  provider_order_id text,
  provider_event_id text,
  email_delivery_status text
    check (email_delivery_status is null or email_delivery_status in ('sent', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  deleted_at timestamptz,
  -- Belt & braces over the API validator: no personal fields in the stored chart.
  constraint reports_chart_snapshot_no_pii check (
    chart_snapshot is null
    or not (chart_snapshot ?| array['nickname', 'email', 'name', 'birthDate', 'birthTime', 'city', 'input'])
  ),
  constraint reports_partner_chart_snapshot_no_pii check (
    partner_chart_snapshot is null
    or not (partner_chart_snapshot ?| array['nickname', 'email', 'name', 'birthDate', 'birthTime', 'city', 'input'])
  )
);

-- One report per paid order (guards against duplicate webhook deliveries racing each other).
create unique index if not exists reports_provider_order_id_key
  on public.reports (provider_order_id)
  where provider_order_id is not null;

create index if not exists reports_expires_at_idx on public.reports (expires_at);
create index if not exists reports_status_idx on public.reports (status);

drop trigger if exists reports_touch_updated_at on public.reports;
create trigger reports_touch_updated_at
  before update on public.reports
  for each row execute function public.sajumemo_touch_updated_at();

-- ----------------------------------------------------------------------------
-- report_followups — question / answer log for the follow-up panel
-- ----------------------------------------------------------------------------
create table if not exists public.report_followups (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 300),
  answer text,
  evidence_tags text[] not null default '{}'
    check (evidence_tags <@ array['day_master', 'elements', 'ten_gods', 'luck']::text[]),
  status text not null default 'pending' check (status in ('pending', 'answered', 'failed')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  constraint report_followups_answer_when_answered check (status <> 'answered' or answer is not null)
);

create index if not exists report_followups_report_id_idx
  on public.report_followups (report_id, created_at);

-- ----------------------------------------------------------------------------
-- webhook_events — payment webhook idempotency ledger
-- ----------------------------------------------------------------------------
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('lemonsqueezy', 'polar')),
  idempotency_key text not null unique,
  event_name text not null,
  status text not null default 'received'
    check (status in ('received', 'processed', 'failed', 'ignored')),
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}$'),
  error_code text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists webhook_events_received_at_idx on public.webhook_events (received_at);

-- ----------------------------------------------------------------------------
-- Row Level Security: deny-by-default
--   * RLS is enabled on every table.
--   * anon / authenticated have ALL privileges revoked and an explicit USING(false) policy,
--     so even a leaked anon key can read nothing and write nothing.
--   * Only service_role (Worker secret, bypasses RLS) can access these tables.
-- ----------------------------------------------------------------------------
alter table public.reports enable row level security;
alter table public.report_followups enable row level security;
alter table public.webhook_events enable row level security;

revoke all on table public.reports from public, anon, authenticated;
revoke all on table public.report_followups from public, anon, authenticated;
revoke all on table public.webhook_events from public, anon, authenticated;

grant all on table public.reports to service_role;
grant all on table public.report_followups to service_role;
grant all on table public.webhook_events to service_role;

drop policy if exists sajumemo_deny_all on public.reports;
create policy sajumemo_deny_all on public.reports
  for all to anon, authenticated using (false) with check (false);

drop policy if exists sajumemo_deny_all on public.report_followups;
create policy sajumemo_deny_all on public.report_followups
  for all to anon, authenticated using (false) with check (false);

drop policy if exists sajumemo_deny_all on public.webhook_events;
create policy sajumemo_deny_all on public.webhook_events
  for all to anon, authenticated using (false) with check (false);

-- ----------------------------------------------------------------------------
-- Atomic follow-up slot decrement (race-safe RPC)
-- ----------------------------------------------------------------------------
-- A single UPDATE is atomic in Postgres: under READ COMMITTED a concurrent caller waits on the
-- row lock and then re-evaluates the WHERE clause against the NEW row version
-- (EvalPlanQual). So with followup_remaining = 1 and two simultaneous requests, exactly one
-- row comes back; the other sees followup_remaining = 0 and gets zero rows (→ 409).
-- The report must be ready, not deleted, and not expired.
create or replace function public.consume_followup_slot(p_report_id uuid)
returns table (remaining integer)
language sql
security definer
set search_path = public
as $$
  update public.reports r
     set followup_remaining = r.followup_remaining - 1,
         updated_at = now()
   where r.id = p_report_id
     and r.deleted_at is null
     and r.status = 'ready'
     and r.expires_at > now()
     and r.followup_remaining > 0
  returning r.followup_remaining;
$$;

-- Gives a consumed slot back when the LLM call failed (never above followup_total).
create or replace function public.restore_followup_slot(p_report_id uuid)
returns table (remaining integer)
language sql
security definer
set search_path = public
as $$
  update public.reports r
     set followup_remaining = r.followup_remaining + 1,
         updated_at = now()
   where r.id = p_report_id
     and r.deleted_at is null
     and r.followup_remaining < r.followup_total
  returning r.followup_remaining;
$$;

-- Optional housekeeping (pg_cron / manual): hard-delete reports past their expiry.
create or replace function public.purge_expired_reports(p_grace_days integer default 0)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from public.reports
   where expires_at < now() - make_interval(days => greatest(coalesce(p_grace_days, 0), 0));
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.sajumemo_touch_updated_at() from public, anon, authenticated;
revoke all on function public.consume_followup_slot(uuid) from public, anon, authenticated;
revoke all on function public.restore_followup_slot(uuid) from public, anon, authenticated;
revoke all on function public.purge_expired_reports(integer) from public, anon, authenticated;

grant execute on function public.sajumemo_touch_updated_at() to service_role;
grant execute on function public.consume_followup_slot(uuid) to service_role;
grant execute on function public.restore_followup_slot(uuid) to service_role;
grant execute on function public.purge_expired_reports(integer) to service_role;

comment on table public.reports is 'SajuMemo M2 paid reports. Sanitized chart only; access tokens stored hashed. service_role only.';
comment on table public.report_followups is 'SajuMemo M2 follow-up Q/A log (max 300 chars per question). Deleted with the report.';
comment on table public.webhook_events is 'SajuMemo M2 payment webhook idempotency ledger. service_role only.';
comment on function public.consume_followup_slot(uuid) is 'Atomically decrement followup_remaining when > 0; returns remaining or no row.';
