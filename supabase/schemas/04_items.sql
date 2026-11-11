-- =============================================================================
-- Items
-- =============================================================================
-- payment_status and fulfillment_status used to live here but were moved to
-- customer_items in the customers/sales rework — a single item can have many
-- customer_items rows over its lifetime (requested, cancelled, sold again),
-- so per-sale payment/fulfillment state belongs on that row, not on the item.
-- availability_status stays here as a read-optimized cache, kept in sync by
-- the sync_item_availability trigger defined on customer_items.
-- =============================================================================
create table public.items (
  id                    uuid        primary key default gen_random_uuid(),
  name                  text        not null,
  name_en               text,
  slug                  text        unique not null,
  description           text,
  description_en        text,
  price                 numeric(10,2) not null default 0,
  comparison_price      numeric(10,2),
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
  category_id           uuid        references public.categories(id) on delete set null,
  location_area         text,
  comparison_url        text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

-- Bilingual full-text search index — 'simple' config avoids destroying
-- Spanish stems while still indexing English tokens in name_en/description_en.
create index items_search_idx
  on public.items
  using gin (
    to_tsvector('simple',
      coalesce(name, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(name_en, '') || ' ' ||
      coalesce(description_en, ''))
  );

create index items_slug_idx          on public.items (slug);
create index items_category_idx      on public.items (category_id);
create index items_availability_idx  on public.items (availability_status);
create index items_created_at_idx    on public.items (created_at desc);

alter table public.items enable row level security;

-- See the note in schemas/02_categories.sql — anon's excess default grant
-- must be explicitly revoked before granting back only what's intended.
-- anon gets read-only, and RLS further restricts which rows come back (only
-- items in a public list, via the anon_read_via_public_list policy below).
revoke all on public.items from anon;
grant select on public.items to anon;
grant select, insert, update, delete on public.items to authenticated;

-- The anon "read via public list" policy needs public.list_items and
-- public.lists to exist first (RLS policy expressions are validated against
-- real tables at CREATE POLICY time, unlike plpgsql function bodies) — see
-- schemas/09_item_public_read_policies.sql, created right after list_items.
create policy "items_authenticated_all"
  on public.items for all
  to authenticated
  using (true)
  with check (true);
