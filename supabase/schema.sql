-- BANIDO Supabase schema. Run once in Supabase SQL Editor.
create table if not exists public.users (
  id uuid primary key,
  username text not null unique,
  username_key text not null unique,
  password_salt text not null,
  password_hash text not null,
  role text not null default 'user' check (role in ('user','admin','guest')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  platform text not null,
  account text not null,
  category text not null,
  reason text not null,
  evidence text not null default '',
  notes text not null default '',
  status text not null default 'draft' check (status in ('draft','ready','submitted','review','resolved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reports_user_created_idx
  on public.reports(user_id, created_at desc);

-- Browser clients never access these tables directly.
-- The Node.js server uses the Supabase service-role key stored only as a server secret.
alter table public.users enable row level security;
alter table public.reports enable row level security;
