-- =============================================================================
-- Migration 0004: Storage bucket for item images
-- Note: Run this against the remote project or via Supabase dashboard.
--       The storage.buckets table is managed by Supabase infrastructure.
-- =============================================================================

-- Create the item-images bucket (public read, 10MB limit, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-images',
  'item-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Public read for anonymous users (folder-scoped to avoid bucket listing)
create policy "item_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] is not null
  );

-- Authenticated users can upload
create policy "item_images_authenticated_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'item-images');

-- Authenticated users can overwrite (upsert = INSERT + SELECT + UPDATE)
create policy "item_images_authenticated_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'item-images')
  with check (bucket_id = 'item-images');

-- Authenticated users can delete
create policy "item_images_authenticated_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'item-images');
