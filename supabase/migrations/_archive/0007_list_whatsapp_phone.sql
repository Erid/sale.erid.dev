-- =============================================================================
-- Migration 0007: Add per-list WhatsApp phone column
-- The phone is hidden from anon/authenticated via table-level REVOKE + column-
-- level GRANTs so it can only be read by the service_role (used in the
-- /api/whatsapp route handler). Explicit column grants prevent `select=*`
-- from exposing the phone via PostgREST.
-- =============================================================================

alter table public.lists
  add column whatsapp_phone text;

-- Backfill existing rows with the initial phone number.
-- In production this is replaced via the admin UI; here it matches
-- the seed demo value so the demo list keeps working after migration.
update public.lists
  set whatsapp_phone = '50660010684'
  where whatsapp_phone is null;

alter table public.lists
  alter column whatsapp_phone set not null,
  add constraint lists_whatsapp_phone_format
    check (whatsapp_phone ~ '^[0-9]{8,15}$');

-- Table-level revoke to neutralise any existing wildcard grants,
-- then grant SELECT on every column EXCEPT whatsapp_phone.
-- This is the pattern that actually prevents PostgREST/anon from reading it.
revoke select on public.lists from anon;
revoke select on public.lists from authenticated;

grant select (id, name, slug, description, is_public, show_sold_items, created_at, updated_at)
  on public.lists to anon;
grant select (id, name, slug, description, is_public, show_sold_items, created_at, updated_at)
  on public.lists to authenticated;

-- service_role retains full table access (it bypasses RLS and grants by default)
