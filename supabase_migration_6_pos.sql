-- Perfect Flow — migration 6: coffee-shop POS (admin + allow-listed access)

-- ---------- access control ----------
-- jbsibayan12@gmail.com is always treated as admin (checked in code below);
-- anyone else needs their email added here by the admin.
create table if not exists pos_access (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  added_by uuid references profiles(id),
  created_at timestamptz default now()
);

alter table pos_access enable row level security;

create policy "Admin can view the POS allow-list"
  on pos_access for select using (auth.jwt() ->> 'email' = 'jbsibayan12@gmail.com');

create policy "Admin can remove from the POS allow-list"
  on pos_access for delete using (auth.jwt() ->> 'email' = 'jbsibayan12@gmail.com');

-- Checks admin OR allow-listed. security definer so it can read pos_access
-- (which is otherwise locked to admin-only) on behalf of any caller.
create or replace function is_pos_user()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select auth.jwt() ->> 'email' = 'jbsibayan12@gmail.com'
     or exists (select 1 from pos_access where email = auth.jwt() ->> 'email');
$$;

grant execute on function is_pos_user() to authenticated;

-- Admin-only; validates the target email already has a Perfect Flow
-- account before granting access, since direct inserts on pos_access
-- are blocked (no insert policy above).
create or replace function grant_pos_access(target_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.jwt() ->> 'email' <> 'jbsibayan12@gmail.com' then
    raise exception 'Only the admin can grant POS access';
  end if;
  if not exists (select 1 from auth.users where email = target_email) then
    raise exception 'No Perfect Flow account found for that email';
  end if;
  insert into pos_access (email, added_by) values (target_email, auth.uid())
  on conflict (email) do nothing;
end;
$$;

grant execute on function grant_pos_access(text) to authenticated;

-- ---------- menu ----------
create table if not exists pos_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric not null check (price >= 0),
  active boolean default true,
  sort_order int default 0,
  created_at timestamptz default now()
);

alter table pos_items enable row level security;

create policy "POS users can view menu items"
  on pos_items for select using (is_pos_user());
create policy "POS users can add menu items"
  on pos_items for insert with check (is_pos_user());
create policy "POS users can edit menu items"
  on pos_items for update using (is_pos_user());
create policy "POS users can delete menu items"
  on pos_items for delete using (is_pos_user());

-- ---------- orders ----------
create table if not exists pos_orders (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references profiles(id),
  payment_method text not null check (payment_method in ('cash', 'gcash', 'card')),
  total numeric not null check (total >= 0),
  created_at timestamptz default now()
);

alter table pos_orders enable row level security;

create policy "POS users can view orders"
  on pos_orders for select using (is_pos_user());
create policy "POS users can create orders"
  on pos_orders for insert with check (is_pos_user());

create table if not exists pos_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references pos_orders(id) on delete cascade not null,
  item_name text not null,
  item_price numeric not null,
  quantity int not null check (quantity > 0)
);

alter table pos_order_items enable row level security;

create policy "POS users can view order items"
  on pos_order_items for select using (is_pos_user());
create policy "POS users can add order items"
  on pos_order_items for insert with check (is_pos_user());
