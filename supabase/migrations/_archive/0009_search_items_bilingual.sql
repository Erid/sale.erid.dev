-- =============================================================================
-- Migration 0009: Update search_items RPC for bilingual content
-- =============================================================================
-- Replaces the RPC to include name_en / description_en in tsvector and ts_rank.
-- Switches from 'english' to 'simple' to match the index and preserve Spanish stems.
-- Signature is unchanged — no JS call-site changes required.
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

-- Grant to anon and authenticated; RLS on items table still enforces access.
grant execute on function public.search_items(text, text)
  to anon, authenticated;
