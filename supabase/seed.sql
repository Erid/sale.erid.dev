-- =============================================================================
-- Seed data — loaded after every `supabase db reset`
-- =============================================================================
-- Only reference/demo data belongs here. DML is not captured by `db diff`, so
-- anything here must be applied by hand if it needs to exist on a remote
-- project too (see docs/architecture.md).
--
-- name_en currently duplicates name for every row below — migration 0008
-- backfilled it that way and nobody has translated these to Spanish since.
-- Fix this by editing the `name` column via the admin UI once real ES copy
-- exists; this file intentionally mirrors current production data as-is
-- rather than inventing translations.
-- =============================================================================

insert into public.categories (id, name, name_en, slug) values
  ('11111111-0001-0000-0000-000000000000', 'Toys',        'Toys',        'toys'),
  ('11111111-0002-0000-0000-000000000000', 'Books',       'Books',       'books'),
  ('11111111-0003-0000-0000-000000000000', 'Baby / Kids', 'Baby / Kids', 'baby-kids'),
  ('11111111-0004-0000-0000-000000000000', 'Home',        'Home',        'home'),
  ('11111111-0005-0000-0000-000000000000', 'Kitchen',     'Kitchen',     'kitchen'),
  ('11111111-0006-0000-0000-000000000000', 'Electronics', 'Electronics', 'electronics'),
  ('11111111-0007-0000-0000-000000000000', 'Clothes',     'Clothes',     'clothes'),
  ('11111111-0008-0000-0000-000000000000', 'Furniture',   'Furniture',   'furniture'),
  ('11111111-0009-0000-0000-000000000000', 'Misc',        'Misc',        'misc')
on conflict (slug) do nothing;

insert into public.tags (id, name, name_en, slug) values
  ('22222222-0001-0000-0000-000000000000', 'Montessori',  'Montessori',  'montessori'),
  ('22222222-0002-0000-0000-000000000000', 'Toddler',     'Toddler',     'toddler'),
  ('22222222-0003-0000-0000-000000000000', 'Board Game',  'Board Game',  'board-game'),
  ('22222222-0004-0000-0000-000000000000', 'Wooden',      'Wooden',      'wooden'),
  ('22222222-0005-0000-0000-000000000000', 'Barely Used', 'Barely Used', 'barely-used'),
  ('22222222-0006-0000-0000-000000000000', 'Bundle',      'Bundle',      'bundle'),
  ('22222222-0007-0000-0000-000000000000', 'Kitchen',     'Kitchen',     'kitchen'),
  ('22222222-0008-0000-0000-000000000000', 'Decor',       'Decor',       'decor')
on conflict (slug) do nothing;
