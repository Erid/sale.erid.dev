-- =============================================================================
-- Migration 0013: Refresh search_items RPC after column drops + seed reset
-- =============================================================================
-- The search_items function uses `returns setof public.items`. PostgreSQL bakes
-- the table's row descriptor into the compiled function body at definition time.
-- Migration 0012 dropped payment_status and fulfillment_status from items,
-- leaving the function pointing at a stale descriptor. `create or replace`
-- recompiles it against the current table shape.
-- =============================================================================

create or replace function public.search_items(
  query      text    default null,
  list_slug  text    default null
)
returns setof public.items
language sql
stable
set search_path = ''
as $$
  select i.*
  from public.items i
  where (
    list_slug is null
    or exists (
      select 1 from public.list_items li
      join public.lists l on l.id = li.list_id
      where li.item_id = i.id
        and l.slug      = list_slug
        and l.is_public = true
    )
  )
  and (
    query is null
    or query = ''
    or to_tsvector('simple',
         coalesce(i.name, '') || ' ' ||
         coalesce(i.description, '') || ' ' ||
         coalesce(i.name_en, '') || ' ' ||
         coalesce(i.description_en, ''))
       @@ websearch_to_tsquery('simple', query)
  )
  order by
    case
      when query is null or query = '' then 0
      else -ts_rank(
        to_tsvector('simple',
          coalesce(i.name, '') || ' ' ||
          coalesce(i.description, '') || ' ' ||
          coalesce(i.name_en, '') || ' ' ||
          coalesce(i.description_en, '')),
        websearch_to_tsquery('simple', query)
      )
    end,
    i.created_at desc;
$$;

grant execute on function public.search_items(text, text)
  to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Reset stale availability_status on items that have no active customer_items
-- record. Items from before migration 0012 may still carry 'requested' or
-- 'sold' from the old model; since they have no customer_items rows the
-- trigger never corrected them.
-- ---------------------------------------------------------------------------
update public.items
set availability_status = 'available'
where not exists (
  select 1 from public.customer_items ci
  where ci.item_id = public.items.id
    and ci.state in ('open', 'sold')
);
