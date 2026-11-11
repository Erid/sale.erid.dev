-- =============================================================================
-- Migration 0011: item_requests table + comparison_price on items
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Add comparison_price to items (optional; used to show savings badge)
-- ---------------------------------------------------------------------------
alter table public.items
  add column if not exists comparison_price numeric(10,2);

-- ---------------------------------------------------------------------------
-- item_requests: tracks buyer contact when admin marks item as "requested"
-- ---------------------------------------------------------------------------
create table public.item_requests (
  id               uuid        primary key default gen_random_uuid(),
  item_id          uuid        not null references public.items(id) on delete cascade,
  requester_name   text        not null,
  requester_phone  text        not null,
  notes            text,
  status           text        not null default 'open'
                     constraint item_requests_status_check
                     check (status in ('open', 'fulfilled', 'cancelled')),
  created_at       timestamptz not null default now()
);

create index item_requests_item_idx
  on public.item_requests (item_id, created_at desc);

-- RLS: only authenticated users (admins) can access requests
alter table public.item_requests enable row level security;

create policy "item_requests_admin_all" on public.item_requests
  for all
  to authenticated
  using (true)
  with check (true);
