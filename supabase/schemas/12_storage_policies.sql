-- =============================================================================
-- Storage: item-images bucket policies
-- =============================================================================
-- The bucket itself (public read, 10MB limit, images only) is declared in
-- supabase/config.toml under [storage.buckets.item-images] — config as code,
-- applied by the CLI on start/reset. storage.buckets is a data table, and
-- pg-delta rejects data statements (insert/update/delete) in declarative
-- schema files, so it can't be created here.
--
-- These four policies are also NOT picked up by `db schema declarative sync`
-- even with `--schema public,storage` — storage.objects policies are a
-- documented pg-delta/migra gap (see supabase/cli#3919). This file is the
-- readable source of truth for what the policies should be, but the version
-- that actually runs is hand-appended to the bottom of the squashed baseline
-- migration (supabase/migrations/*_init_declarative_schema.sql). If you
-- change a policy here, update it there too.
-- =============================================================================

-- Public read for anonymous users (folder-scoped to avoid bucket listing)
create policy "item_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] is not null
  );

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
