-- =============================================================================
-- Item Images
-- =============================================================================
create table public.item_images (
  id            uuid        primary key default gen_random_uuid(),
  item_id       uuid        not null references public.items(id) on delete cascade,
  storage_path  text        not null,
  alt_text      text,
  sort_order    int         not null default 0,
  is_primary    boolean     not null default false,
  width         int         not null,
  height        int         not null,
  created_at    timestamptz not null default now()
);

create index item_images_item_id_sort_idx on public.item_images (item_id, sort_order);

alter table public.item_images enable row level security;

-- See the note in tables/categories.sql — anon's
-- excess default grant must be explicitly revoked before granting read-only.
revoke all on public.item_images from anon;
grant select on public.item_images to anon;
grant select, insert, update, delete on public.item_images to authenticated;

-- What anon may read is in policies/item_public_read.sql, together with the
-- same rule for the other item tables.
create policy "item_images_authenticated_all"
  on public.item_images for all
  to authenticated
  using (true)
  with check (true);
