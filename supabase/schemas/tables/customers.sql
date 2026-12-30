-- =============================================================================
-- Customers
-- =============================================================================
create table public.customers (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  phone       text        not null,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint customers_phone_format_check
    check (phone ~ '^[0-9+\s\-().]{7,25}$'),
  constraint customers_phone_unique
    unique (phone)
);

create trigger set_customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

create index customers_name_idx   on public.customers (lower(name));
create index customers_phone_idx  on public.customers (phone);

alter table public.customers enable row level security;

-- See the note in tables/categories.sql — anon's
-- excess default grant must be explicitly revoked. Full revoke here (not
-- just a narrowing) since customers are never anon-visible at all.
revoke all on public.customers from anon;
grant select, insert, update, delete on public.customers to authenticated;

create policy "customers_admin_all" on public.customers
  for all
  to authenticated
  using (true)
  with check (true);
