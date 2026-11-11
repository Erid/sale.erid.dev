-- =============================================================================
-- Migration 0014: Add 'refunded' state to customer_items
-- =============================================================================
-- A fully-completed sale (paid + delivered) can now be refunded. The refunded
-- state causes the sync_item_availability trigger to set the item back to
-- 'available' (no open or sold records remain, so it falls through to available).
-- =============================================================================

-- Drop and recreate the check constraint to include 'refunded'
alter table public.customer_items
  drop constraint customer_items_state_check;

alter table public.customer_items
  add constraint customer_items_state_check
  check (state in ('open', 'cancelled', 'sold', 'refunded'));

-- Add refunded_at timestamp for audit trail
alter table public.customer_items
  add column if not exists refunded_at timestamptz;
