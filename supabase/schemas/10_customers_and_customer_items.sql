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

-- See the note in schemas/02_categories.sql and schemas/04_items.sql — anon's
-- excess default grant must be explicitly revoked. Full revoke here (not
-- just a narrowing) since customers are never anon-visible at all.
revoke all on public.customers from anon;
grant select, insert, update, delete on public.customers to authenticated;

create policy "customers_admin_all" on public.customers
  for all
  to authenticated
  using (true)
  with check (true);

-- =============================================================================
-- Customer Items — one row per customer-item interaction lifecycle
-- =============================================================================
-- Replaced the earlier item_requests model: a single item can go through many
-- customer_items rows over time (requested, cancelled, requested again, sold),
-- each carrying its own payment/fulfillment state and lifecycle timestamps.
-- =============================================================================
create table public.customer_items (
  id                  uuid        primary key default gen_random_uuid(),
  item_id             uuid        not null references public.items(id) on delete cascade,
  -- Empty when the seller sold the item without noting who bought it.
  customer_id         uuid        references public.customers(id) on delete restrict,

  state               text        not null default 'open'
                        constraint customer_items_state_check
                        check (state in ('open', 'cancelled', 'sold', 'refunded')),

  payment_status      text        not null default 'unpaid'
                        constraint customer_items_payment_status_check
                        check (payment_status in ('unpaid', 'paid')),

  fulfillment_status  text        not null default 'pending_pickup'
                        constraint customer_items_fulfillment_status_check
                        check (fulfillment_status in ('pending_pickup', 'delivered')),

  notes               text,

  requested_at        timestamptz not null default now(),
  sold_at             timestamptz,
  cancelled_at        timestamptz,
  paid_at             timestamptz,
  delivered_at        timestamptz,
  refunded_at         timestamptz,

  constraint customer_items_request_has_customer_check
    check (customer_id is not null or state <> 'open')
);

-- Prevent more than one open request per item at a time
create unique index customer_items_one_open_per_item_idx
  on public.customer_items (item_id)
  where state = 'open';

create index customer_items_item_idx
  on public.customer_items (item_id, requested_at desc);

create index customer_items_customer_idx
  on public.customer_items (customer_id, requested_at desc);

alter table public.customer_items enable row level security;

-- See the note in schemas/02_categories.sql and schemas/04_items.sql — anon's
-- excess default grant must be explicitly revoked. Full revoke here (not
-- just a narrowing) since customer_items are never anon-visible at all.
revoke all on public.customer_items from anon;
grant select, insert, update, delete on public.customer_items to authenticated;

create policy "customer_items_admin_all" on public.customer_items
  for all
  to authenticated
  using (true)
  with check (true);

create trigger customer_items_sync_availability
  after insert or update or delete on public.customer_items
  for each row execute function public.sync_item_availability();
