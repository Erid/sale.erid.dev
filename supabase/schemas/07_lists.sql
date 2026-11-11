-- =============================================================================
-- Lists / Boards
-- =============================================================================
-- whatsapp_phone is hidden from anon via table-level REVOKE + a column-level
-- GRANT covering only the safe columns below, so it can only be read by
-- authenticated (admin) and service_role (used in the /api/whatsapp route
-- handler). This is what actually stops `select=*` from exposing the phone
-- to anon via PostgREST — RLS alone only filters rows, not columns. Never
-- `select *` from this table as anon in application code; always list
-- columns explicitly, or the query will fail.
-- =============================================================================
create table public.lists (
  id              uuid        primary key default gen_random_uuid(),
  name            text        not null,
  slug            text        unique not null,
  description     text,
  is_public       boolean     not null default false,
  show_sold_items boolean     not null default true,
  whatsapp_phone  text        not null
                    constraint lists_whatsapp_phone_format
                    -- E.164-ish: digits, plus leading +, spaces, hyphens, parens/dots
                    check (whatsapp_phone ~ '^[0-9+\s\-().]{7,25}$'),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger lists_set_updated_at
  before update on public.lists
  for each row execute function public.set_updated_at();

create index lists_public_slug_idx
  on public.lists (slug)
  where is_public = true;

-- service_role bypasses RLS and column grants by default, so it keeps full
-- access without any explicit grant here.
--
-- Hosted Supabase auto-grants full table access to anon/authenticated on new
-- tables by default (see the note in schemas/02_categories.sql) — revoke
-- everything first, since a bare "revoke select" (the original form of this
-- statement) left anon's other default privileges (insert/update/delete/...)
-- untouched and, more importantly, left a *table-level* select grant that
-- silently overrides the column-level grants below on hosted Supabase. Only
-- the explicit column grants should govern what anon/authenticated can read.
revoke all on public.lists from anon;
revoke all on public.lists from authenticated;

grant select (id, name, slug, description, is_public, show_sold_items, created_at, updated_at)
  on public.lists to anon;

-- authenticated (admin) needs full table access for CRUD, including
-- whatsapp_phone which the anon column grant above excludes — full table
-- select, not the column-restricted grant anon gets.
grant select, insert, update, delete on public.lists to authenticated;

alter table public.lists enable row level security;

create policy "lists_anon_read_public"
  on public.lists for select
  to anon
  using (is_public = true);

create policy "lists_authenticated_all"
  on public.lists for all
  to authenticated
  using (true)
  with check (true);
