-- =============================================================================
-- Tags
-- =============================================================================
create table public.tags (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  name_en     text        not null,
  slug        text        unique not null,
  created_at  timestamptz not null default now()
);

alter table public.tags enable row level security;

-- See the note in schemas/02_categories.sql — anon's excess default grant
-- must be explicitly revoked before granting back only what's intended.
revoke all on public.tags from anon;
grant select on public.tags to anon, authenticated;
grant insert, update, delete on public.tags to authenticated;

create policy "tags_public_read"
  on public.tags for select
  to anon, authenticated
  using (true);

create policy "tags_authenticated_all"
  on public.tags for all
  to authenticated
  using (true)
  with check (true);
