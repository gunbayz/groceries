-- Groceries PWA — Supabase schema
-- Paste into: Supabase dashboard → SQL Editor → New query → Run

create table if not exists public.grocery_state (
  room        text primary key,
  payload     jsonb       not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

alter table public.grocery_state enable row level security;

drop policy if exists "anon read"   on public.grocery_state;
drop policy if exists "anon insert" on public.grocery_state;
drop policy if exists "anon update" on public.grocery_state;

-- Access is gated by knowing the room code, so make it long and random.
create policy "anon read"   on public.grocery_state for select using (true);
create policy "anon insert" on public.grocery_state for insert with check (true);
create policy "anon update" on public.grocery_state for update using (true) with check (true);
