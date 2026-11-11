-- =============================================================================
-- Migration 0010: Add created_at to tags
-- =============================================================================
-- Brings public.tags in line with public.categories, which already has
-- created_at timestamptz not null default now(). This unblocks
-- getAdminTags() in lib/admin/queries.ts which selects created_at.
-- =============================================================================

alter table public.tags
  add column if not exists created_at timestamptz not null default now();
