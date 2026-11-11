-- =============================================================================
-- Migration 0008: Add bilingual (EN/ES) sidecar columns
-- =============================================================================
-- Items: optional English name and description
alter table public.items
  add column if not exists name_en        text,
  add column if not exists description_en text;

-- Categories: required English name (backfill from Spanish then enforce not null)
alter table public.categories add column if not exists name_en text;
update public.categories set name_en = name where name_en is null;
alter table public.categories alter column name_en set not null;

-- Tags: required English name (backfill from Spanish then enforce not null)
alter table public.tags add column if not exists name_en text;
update public.tags set name_en = name where name_en is null;
alter table public.tags alter column name_en set not null;

-- Rebuild FTS index to cover both languages using 'simple' config
-- 'simple' avoids destroying Spanish stems while still indexing English tokens.
drop index if exists public.items_search_idx;
create index items_search_idx on public.items
  using gin (
    to_tsvector('simple',
      coalesce(name, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(name_en, '') || ' ' ||
      coalesce(description_en, ''))
  );
