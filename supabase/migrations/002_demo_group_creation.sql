alter table public.groups
  add column if not exists contribution_amount numeric,
  add column if not exists pda text;

alter table public.groups alter column pda drop not null;
alter table public.groups enable row level security;

grant select, insert on public.groups to anon, authenticated;

drop policy if exists "Public group metadata" on public.groups;
create policy "Public group metadata"
  on public.groups
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Demo group creation" on public.groups;
create policy "Demo group creation"
  on public.groups
  for insert
  to anon, authenticated
  with check (
    name <> ''
    and amount > 0
    and contribution_amount = amount
    and max_members between 2 and 20
    and creator_wallet <> ''
    and frequency in ('Daily', 'Weekly', 'Monthly')
    and status = 'active'
  );
