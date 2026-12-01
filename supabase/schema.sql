-- Bill Splitter database setup.
-- Paste this into Supabase → SQL Editor → New query, then click Run.

create table if not exists public.splits (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at     timestamptz not null default now(),
  name           text not null default '',
  mode           text not null check (mode in ('even', 'items')),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  tax_cents      integer not null check (tax_cents >= 0),
  tip_cents      integer not null check (tip_cents >= 0),
  tip_percent    numeric not null check (tip_percent >= 0),
  total_cents    integer not null check (total_cents >= 0),
  people         jsonb not null default '[]'::jsonb, -- [{name, subtotal, tax, tip, total}] in cents
  items          jsonb not null default '[]'::jsonb  -- [{name, price_cents, shared_by: [names]}]
);

create index if not exists splits_user_created_idx on public.splits (user_id, created_at desc);

-- Row Level Security: each signed-in user can only see and change their own splits.
alter table public.splits enable row level security;

drop policy if exists "Users read own splits" on public.splits;
create policy "Users read own splits" on public.splits
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own splits" on public.splits;
create policy "Users insert own splits" on public.splits
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own splits" on public.splits;
create policy "Users delete own splits" on public.splits
  for delete to authenticated using ((select auth.uid()) = user_id);
