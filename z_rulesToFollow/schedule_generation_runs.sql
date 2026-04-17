-- ============================================================
-- SCHEDULE GENERATION RUNS (CANCELLATION + RUNTIME STATE)
-- ============================================================
-- Apply this in Supabase SQL editor to enable cross-instance
-- cancellation persistence for /api/scheduling/generate.

create table if not exists schedule_generation_runs (
  run_id uuid primary key,
  status text not null default 'pending',
  cancel_requested boolean not null default false,
  started_at timestamptz,
  finished_at timestamptz,
  cancel_requested_at timestamptz,
  cancel_acknowledged_at timestamptz,
  cancel_latency_ms int,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_schedule_generation_runs_status
  on schedule_generation_runs(status);

create index if not exists idx_schedule_generation_runs_updated_at
  on schedule_generation_runs(updated_at desc);

create index if not exists idx_schedule_generation_runs_cancel_requested
  on schedule_generation_runs(cancel_requested)
  where cancel_requested = true;

create trigger trg_schedule_generation_runs_updated
  before update on schedule_generation_runs
  for each row execute function set_updated_at();
