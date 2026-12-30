-- =============================================================================
-- Storage: item-images bucket policies
-- =============================================================================
-- The bucket itself (public read, 10MB limit, images only) is declared in
-- supabase/config.toml under [storage.buckets.item-images] — config as code,
-- applied by the CLI on start/reset. storage.buckets is a data table, and
-- pg-delta rejects data statements (insert/update/delete) in declarative
-- schema files, so it can't be created here.
--
-- `pnpm db:generate` includes changes to these policies (checked with CLI
-- 3.8.0). Earlier versions left them out without a warning
-- (supabase/cli#3919), which is why older migrations add them by hand. After
-- changing a policy here, check that the new migration has it.
-- =============================================================================

-- Visitors have no policy, so they can't list photos, which would reveal those of private items.
-- They still see the catalog's photos, because a public bucket serves a file by its address without
-- asking these policies. Sellers need to read in order to replace and delete files.
create policy "item_images_authenticated_select"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'item-images');

create policy "item_images_authenticated_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'item-images');

-- Upsert = INSERT + SELECT + UPDATE, so authenticated needs UPDATE too.
create policy "item_images_authenticated_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'item-images')
  with check (bucket_id = 'item-images');

create policy "item_images_authenticated_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'item-images');
