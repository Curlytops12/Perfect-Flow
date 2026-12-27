-- Perfect Flow — migration 8: private "Brain" tasks, synced from the owner's Mac.
-- Only the owner account can read or write these rows.

create table if not exists brain_tasks (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id integer not null,
  title text not null,
  kind text not null,
  role text not null,
  due text,
  priority integer not null,
  state text not null,
  source text,
  created double precision not null,
  done_at double precision,
  updated double precision not null,
  primary key (owner, id)
);

create table if not exists brain_captures (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text text not null check (char_length(text) <= 8000),
  created_at timestamptz not null default now()
);

alter table brain_tasks enable row level security;
alter table brain_captures enable row level security;

drop policy if exists "Brain tasks are owner only" on brain_tasks;
create policy "Brain tasks are owner only" on brain_tasks for all
  using (owner = auth.uid() and auth.jwt() ->> 'email' = 'jbsibayan12@gmail.com')
  with check (owner = auth.uid() and auth.jwt() ->> 'email' = 'jbsibayan12@gmail.com');

drop policy if exists "Brain captures are owner only" on brain_captures;
create policy "Brain captures are owner only" on brain_captures for all
  using (owner = auth.uid() and auth.jwt() ->> 'email' = 'jbsibayan12@gmail.com')
  with check (owner = auth.uid() and auth.jwt() ->> 'email' = 'jbsibayan12@gmail.com');
