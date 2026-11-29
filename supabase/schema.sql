-- JalRaksha database schema (Supabase Postgres)
-- All tables have Row Level Security (RLS) enabled with NO anon/public policies.
-- All database access occurs server-side using the Supabase service-role key.

create extension if not exists pgcrypto;

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lat double precision not null,
  lng double precision not null,
  raw_text text not null check (char_length(raw_text) between 1 and 500),
  lang text not null check (lang in ('en', 'hi', 'hinglish', 'other')),
  issue_types text[] not null default '{}',
  symptoms text[] not null default '{}',
  severity smallint not null check (severity in (1, 2, 3)),
  illness_reported boolean not null default false,
  parse_source text not null check (parse_source in ('gemini', 'fallback')),
  is_synthetic boolean not null default false
);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  centroid_lat double precision not null,
  centroid_lng double precision not null,
  radius_m integer not null,
  complaint_ids uuid[] not null default '{}',
  score numeric not null,
  level text not null check (level in ('watch', 'warning', 'critical')),
  reason text not null,
  near_risk_segment boolean not null default false,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  window_start timestamptz not null,
  window_end timestamptz not null
);

create index if not exists idx_complaints_created_at on public.complaints (created_at desc);
create index if not exists idx_complaints_is_synthetic on public.complaints (is_synthetic);
create index if not exists idx_alerts_status_level_updated on public.alerts (status, level, updated_at desc);

alter table public.complaints enable row level security;
alter table public.alerts enable row level security;
