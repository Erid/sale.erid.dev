-- =============================================================================
-- Migration 0012: customers + customer_items
-- Replaces item_requests. Drops payment_status and fulfillment_status from
-- items (they now live on the customer_items transaction record).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Drop old item_requests table (no compatibility needed)
-- ---------------------------------------------------------------------------
drop table if exists public.item_requests cascade;

-- ---------------------------------------------------------------------------
-- 2. Drop payment_status and fulfillment_status from items
--    availability_status is kept and will be synced by trigger.
-- ---------------------------------------------------------------------------
alter table public.items
  drop column if exists payment_status,
  drop column if exists fulfillment_status;

-- ---------------------------------------------------------------------------
-- 3. customers
-- ---------------------------------------------------------------------------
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

-- Index for fast name/phone search
create index customers_name_idx   on public.customers (lower(name));
create index customers_phone_idx  on public.customers (phone);

alter table public.customers enable row level security;

create policy "customers_admin_all" on public.customers
  for all
  to authenticated
  using (true)
  with check (true);

-- ---------------------------------------------------------------------------
-- 4. customer_items — one row per customer-item interaction lifecycle
-- ---------------------------------------------------------------------------
create table public.customer_items (
  id                  uuid        primary key default gen_random_uuid(),
  item_id             uuid        not null references public.items(id) on delete cascade,
  customer_id         uuid        not null references public.customers(id) on delete restrict,

  state               text        not null default 'open'
                        constraint customer_items_state_check
                        check (state in ('open', 'cancelled', 'sold')),

  payment_status      text        not null default 'unpaid'
                        constraint customer_items_payment_status_check
                        check (payment_status in ('unpaid', 'paid')),

  fulfillment_status  text        not null default 'pending_pickup'
                        constraint customer_items_fulfillment_status_check
                        check (fulfillment_status in ('pending_pickup', 'delivered')),

  notes               text,

  -- Timestamps for lifecycle events
  requested_at        timestamptz not null default now(),
  sold_at             timestamptz,
  cancelled_at        timestamptz,
  paid_at             timestamptz,
  delivered_at        timestamptz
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

create policy "customer_items_admin_all" on public.customer_items
  for all
  to authenticated
  using (true)
  with check (true);

-- ---------------------------------------------------------------------------
-- 5. Trigger: sync items.availability_status from customer_items
--    Priority: sold > open (requested) > available
-- ---------------------------------------------------------------------------
create or replace function public.sync_item_availability()
returns trigger
language plpgsql
security definer
as $$
declare
  v_item_id uuid;
  v_new_status text;
begin
  -- Determine which item was affected
  if tg_op = 'DELETE' then
    v_item_id := old.item_id;
  else
    v_item_id := new.item_id;
  end if;

  -- Compute new availability: sold > open/requested > available
  select
    case
      when exists (
        select 1 from public.customer_items
        where item_id = v_item_id and state = 'sold'
      ) then 'sold'
      when exists (
        select 1 from public.customer_items
        where item_id = v_item_id and state = 'open'
      ) then 'requested'
      else 'available'
    end
  into v_new_status;

  update public.items
    set availability_status = v_new_status
  where id = v_item_id;

  return null;
end;
$$;

create trigger customer_items_sync_availability
  after insert or update or delete on public.customer_items
  for each row execute function public.sync_item_availability();

-- ---------------------------------------------------------------------------
-- 6. RPC: request_item — atomically create/upsert a customer then open a
--    customer_items row. Raises an exception if the item already has an open
--    request (the partial unique index enforces this, but we give a clean msg).
-- ---------------------------------------------------------------------------
create or replace function public.request_item(
  p_item_id    uuid,
  p_phone      text,
  p_name       text,
  p_notes      text default null,
  p_req_notes  text default null
)
returns uuid          -- returns the new customer_items.id
language plpgsql
security definer
as $$
declare
  v_customer_id  uuid;
  v_record_id    uuid;
begin
  -- Upsert customer by phone (unique key)
  insert into public.customers (name, phone, notes)
    values (p_name, p_phone, p_notes)
  on conflict (phone) do update
    set name = excluded.name
  returning id into v_customer_id;

  -- Insert the open customer_items row; the partial unique index will raise
  -- a 23505 unique_violation if there is already an open request for the item.
  insert into public.customer_items (item_id, customer_id, notes)
    values (p_item_id, v_customer_id, p_req_notes)
  returning id into v_record_id;

  return v_record_id;
end;
$$;
