-- =============================================================================
-- Migration 0001: Initial schema for sell.erid.dev garage sale app
-- =============================================================================

-- -------------------------
-- Updated_at trigger helper
-- -------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -------------------------
-- Categories
-- -------------------------
create table public.categories (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  slug        text        unique not null,
  created_at  timestamptz not null default now()
);

-- -------------------------
-- Items
-- -------------------------
create table public.items (
  id                    uuid        primary key default gen_random_uuid(),
  name                  text        not null,
  slug                  text        unique not null,
  description           text,
  price                 numeric(10,2) not null default 0,
  currency              text        not null default 'USD'
                          constraint items_currency_check
                          check (currency in ('USD', 'CRC')),
  quantity              int         not null default 1,
  condition             text        not null default 'good'
                          constraint items_condition_check
                          check (condition in ('new', 'like_new', 'excellent', 'good', 'fair', 'needs_repair')),
  availability_status   text        not null default 'available'
                          constraint items_availability_status_check
                          check (availability_status in ('available', 'requested', 'sold')),
  payment_status        text        not null default 'unpaid'
                          constraint items_payment_status_check
                          check (payment_status in ('unpaid', 'paid')),
  fulfillment_status    text        not null default 'pending_pickup'
                          constraint items_fulfillment_status_check
                          check (fulfillment_status in ('pending_pickup', 'delivered')),
  category_id           uuid        references public.categories(id) on delete set null,
  location_area         text,
  comparison_url        text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

-- Full-text search index on name + description
create index items_search_idx
  on public.items
  using gin (
    to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, ''))
  );

create index items_slug_idx                on public.items (slug);
create index items_category_idx           on public.items (category_id);
create index items_availability_idx       on public.items (availability_status);
create index items_created_at_idx         on public.items (created_at desc);

-- -------------------------
-- Item Images
-- -------------------------
create table public.item_images (
  id            uuid        primary key default gen_random_uuid(),
  item_id       uuid        not null references public.items(id) on delete cascade,
  storage_path  text        not null,
  alt_text      text,
  sort_order    int         not null default 0,
  is_primary    boolean     not null default false,
  created_at    timestamptz not null default now()
);

create index item_images_item_id_sort_idx on public.item_images (item_id, sort_order);

-- -------------------------
-- Tags
-- -------------------------
create table public.tags (
  id    uuid  primary key default gen_random_uuid(),
  name  text  not null,
  slug  text  unique not null
);

-- -------------------------
-- Item <-> Tags (many-to-many)
-- -------------------------
create table public.item_tags (
  item_id uuid not null references public.items(id) on delete cascade,
  tag_id  uuid not null references public.tags(id) on delete cascade,
  primary key (item_id, tag_id)
);

create index item_tags_tag_idx on public.item_tags (tag_id);

-- -------------------------
-- Lists / Boards
-- -------------------------
create table public.lists (
  id              uuid        primary key default gen_random_uuid(),
  name            text        not null,
  slug            text        unique not null,
  description     text,
  is_public       boolean     not null default false,
  show_sold_items boolean     not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger lists_set_updated_at
  before update on public.lists
  for each row execute function public.set_updated_at();

create index lists_public_slug_idx
  on public.lists (slug)
  where is_public = true;

-- -------------------------
-- List <-> Items (many-to-many)
-- -------------------------
create table public.list_items (
  list_id    uuid not null references public.lists(id) on delete cascade,
  item_id    uuid not null references public.items(id) on delete cascade,
  sort_order int  not null default 0,
  primary key (list_id, item_id)
);

create index list_items_list_sort_idx on public.list_items (list_id, sort_order);
create index list_items_item_idx      on public.list_items (item_id);
