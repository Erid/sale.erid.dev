-- =============================================================================
-- List <-> Items (many-to-many)
-- =============================================================================
create table public.list_items (
  list_id    uuid not null references public.lists(id) on delete cascade,
  item_id    uuid not null references public.items(id) on delete cascade,
  sort_order int  not null default 0,
  primary key (list_id, item_id)
);

create index list_items_list_sort_idx on public.list_items (list_id, sort_order);
create index list_items_item_idx      on public.list_items (item_id);

alter table public.list_items enable row level security;

-- See the note in schemas/02_categories.sql and schemas/04_items.sql — anon's
-- excess default grant must be explicitly revoked before granting read-only.
revoke all on public.list_items from anon;
grant select on public.list_items to anon;
grant select, insert, update, delete on public.list_items to authenticated;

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
