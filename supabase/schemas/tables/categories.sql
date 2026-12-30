-- =============================================================================
-- Categories
-- =============================================================================
create table public.categories (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  name_en     text        not null,
  slug        text        unique not null,
  created_at  timestamptz not null default now()
);

alter table public.categories enable row level security;

-- The hosted project gives anon and authenticated full access to every new
-- table; the local one lets them neither read nor write it (ADR-012 in
-- docs/architecture.md). RLS
-- alone would still block anon's writes, because no policy allows them, but
-- the grants should say what is meant: revoke everything from anon first,
-- then grant back only what is needed.
revoke all on public.categories from anon;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "categories_authenticated_all"
  on public.categories for all
  to authenticated
  using (true)
  with check (true);
