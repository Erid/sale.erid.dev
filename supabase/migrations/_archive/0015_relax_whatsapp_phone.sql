-- =============================================================================
-- Migration 0015: Relax whatsapp_phone constraint to allow E.164 format
-- The previous constraint required digits-only (^[0-9]{8,15}$).
-- We now store all phone numbers in E.164 (+50688887777), matching the
-- customers.phone format. wa.me URLs strip non-digits at the point of use.
-- =============================================================================

alter table public.lists
  drop constraint lists_whatsapp_phone_format,
  add constraint lists_whatsapp_phone_format
    check (whatsapp_phone ~ '^[0-9+\s\-().]{7,25}$');
