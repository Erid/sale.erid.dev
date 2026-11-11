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

-- Hosted Supabase auto-grants full table access (select/insert/update/delete/
-- etc.) to anon and authenticated on every new public table by default —
-- this is the opposite of what earlier testing against the local CLI stack
-- suggested (see docs/REVIEW.md, "request_item was directly executable by
-- anon" and the lists-table finding for how this was caught). RLS alone
-- would still block anon writes here since there's no anon insert/update/
-- delete policy, but relying on that instead of matching grants to intent
-- is fragile — revoke everything from anon first, then grant back only
-- what's actually needed.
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
