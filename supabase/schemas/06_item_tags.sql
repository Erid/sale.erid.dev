-- =============================================================================
-- Item <-> Tags (many-to-many)
-- =============================================================================
create table public.item_tags (
  item_id uuid not null references public.items(id) on delete cascade,
  tag_id  uuid not null references public.tags(id) on delete cascade,
  primary key (item_id, tag_id)
);

create index item_tags_tag_idx on public.item_tags (tag_id);

alter table public.item_tags enable row level security;

-- See the note in schemas/02_categories.sql and schemas/04_items.sql — anon's
-- excess default grant must be explicitly revoked before granting read-only.
revoke all on public.item_tags from anon;
grant select on public.item_tags to anon;
grant select, insert, update, delete on public.item_tags to authenticated;

-- The anon "read via public list" policy is deferred to
-- schemas/09_item_public_read_policies.sql — see the note in 04_items.sql.
create policy "item_tags_authenticated_all"
  on public.item_tags for all
  to authenticated
  using (true)
  with check (true);
