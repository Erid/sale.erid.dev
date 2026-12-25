-- Written by hand: the generator doesn't pick up storage.objects policies.
-- Visitors could list every photo, including those of private items.
drop policy "item_images_public_read" on storage.objects;

create policy "item_images_authenticated_select"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'item-images');
