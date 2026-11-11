-- =============================================================================
-- Migration 0002: Row Level Security policies
-- =============================================================================
-- Admin model: any authenticated Supabase user has full access.
-- Public model: anonymous users can read data from public lists only.
-- =============================================================================

-- -------------------------
-- Enable RLS on all tables
-- -------------------------
alter table public.categories  enable row level security;
alter table public.items        enable row level security;
alter table public.item_images  enable row level security;
alter table public.tags         enable row level security;
alter table public.item_tags    enable row level security;
alter table public.lists        enable row level security;
alter table public.list_items   enable row level security;

-- =============================================================================
-- CATEGORIES — public read, authenticated full access
-- =============================================================================
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "categories_authenticated_all"
  on public.categories for all
  to authenticated
  using (true)
  with check (true);

-- =============================================================================
-- TAGS — public read, authenticated full access
-- =============================================================================
create policy "tags_public_read"
  on public.tags for select
  to anon, authenticated
  using (true);

create policy "tags_authenticated_all"
  on public.tags for all
  to authenticated
  using (true)
  with check (true);

-- =============================================================================
-- LISTS — anon can read public lists; authenticated full access
-- =============================================================================
create policy "lists_anon_read_public"
  on public.lists for select
  to anon
  using (is_public = true);

create policy "lists_authenticated_all"
  on public.lists for all
  to authenticated
  using (true)
  with check (true);

-- =============================================================================
-- LIST_ITEMS — anon can read if the parent list is public
-- =============================================================================
create policy "list_items_anon_read"
  on public.list_items for select
  to anon
  using (
    exists (
      select 1 from public.lists l
      where l.id = list_items.list_id
        and l.is_public = true
    )
  );

create policy "list_items_authenticated_all"
  on public.list_items for all
  to authenticated
  using (true)
  with check (true);

-- =============================================================================
-- ITEMS — anon can read items that belong to at least one public list
-- =============================================================================
create policy "items_anon_read_via_public_list"
  on public.items for select
  to anon
  using (
    exists (
      select 1 from public.list_items li
      join public.lists l on l.id = li.list_id
      where li.item_id = items.id
        and l.is_public = true
    )
  );

create policy "items_authenticated_all"
  on public.items for all
  to authenticated
  using (true)
  with check (true);

-- =============================================================================
-- ITEM_IMAGES — anon can read images for items in public lists
-- =============================================================================
create policy "item_images_anon_read"
  on public.item_images for select
  to anon
  using (
    exists (
      select 1 from public.list_items li
      join public.lists l on l.id = li.list_id
      where li.item_id = item_images.item_id
        and l.is_public = true
    )
  );

create policy "item_images_authenticated_all"
  on public.item_images for all
  to authenticated
  using (true)
  with check (true);

-- =============================================================================
-- ITEM_TAGS — anon can read tags for items in public lists
-- =============================================================================
create policy "item_tags_anon_read"
  on public.item_tags for select
  to anon
  using (
    exists (
      select 1 from public.list_items li
      join public.lists l on l.id = li.list_id
      where li.item_id = item_tags.item_id
        and l.is_public = true
    )
  );

create policy "item_tags_authenticated_all"
  on public.item_tags for all
  to authenticated
  using (true)
  with check (true);
