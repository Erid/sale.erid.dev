-- =============================================================================
-- Anon read policies for items / item_images / item_tags via a public list
-- =============================================================================
-- One rule for three tables: a visitor sees an item, its photos and its tags
-- when the item is in a public list. Kept together so that they stay the same.
-- The grants and the sellers' policies are with each table in tables/.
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
