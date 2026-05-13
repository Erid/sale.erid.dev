-- =============================================================================
-- Migration 0006: Add width/height dimensions to item_images
-- =============================================================================
-- These are required (NOT NULL) — all inserts must provide measured dimensions.
-- The seed script and future admin uploader measure dimensions before insert.
-- =============================================================================

alter table public.item_images
  add column width  int not null default 0,
  add column height int not null default 0;

-- Remove the defaults after adding so new inserts must be explicit
alter table public.item_images
  alter column width  drop default,
  alter column height drop default;
