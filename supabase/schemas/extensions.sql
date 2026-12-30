-- =============================================================================
-- Extensions
-- =============================================================================
-- Declared explicitly so pg-delta's declarative planner knows about them —
-- without this file it treats the tree as a "legacy" export with implicit
-- extensions and refuses to plan a sync, since it can't tell whether an
-- extension was intentionally omitted (and should be dropped) or just never
-- written down.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
