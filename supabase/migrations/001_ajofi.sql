create extension if not exists pgcrypto;

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount numeric not null check (amount > 0),
  max_members integer not null check (max_members between 2 and 20),
  creator_wallet text not null,
  pda text unique not null,
  current_turn integer not null default 0,
  member_count integer not null default 0,
  frequency text not null,
  description text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  wallet text not null,
  has_paid boolean not null default false,
  joined_at timestamptz not null default now(),
  unique(group_id,wallet)
);

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  member_wallet text not null,
  amount numeric not null,
  round_number integer not null,
  transaction_signature text unique not null,
  status text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  message text not null,
  total_amount numeric,
  recipient_truncated text,
  created_at timestamptz not null default now()
);

create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  recipient_wallet text not null,
  amount numeric not null,
  round_number integer not null,
  transaction_signature text unique not null,
  created_at timestamptz not null default now()
);

alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.contributions enable row level security;
alter table public.notifications enable row level security;
alter table public.payouts enable row level security;

create policy "Public group metadata" on public.groups for select using (true);
create policy "Public payout records" on public.payouts for select using (true);
create policy "Public contribution records" on public.contributions for select using (true);
