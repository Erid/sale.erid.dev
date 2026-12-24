-- =============================================================================
-- search_items — the items buyers can find, in the order they see them
-- =============================================================================
-- `returns setof public.items` bakes the table's row descriptor into the
-- function at CREATE FUNCTION time, unlike the plpgsql function bodies in
-- 01_functions.sql — so this one has to run after public.items exists.
--
-- With a list_slug it searches that public collection, in the seller's order.
-- Without one it searches every public collection, newest item first. It checks
-- is_public itself because RLS lets a signed-in seller read private lists too.
--
-- Every word of the query has to start a word in the item, so results appear
-- while the buyer is still typing. Accents don't matter: "lampara" finds
-- "Lámpara". There is no index: one collection is small enough to scan.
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
  with wanted as (
    select string_agg(quote_literal(lexeme) || ':*', ' & ')::tsquery as words
    from unnest(to_tsvector('simple', translate(lower(query), 'áéíóúüñ', 'aeiouun')))
  ),
  listed as (
    select li.item_id, min(li.sort_order) as sort_order
    from public.list_items li
    join public.lists l on l.id = li.list_id
    where l.is_public = true
      and (list_slug is null or l.slug = list_slug)
    group by li.item_id
  )
  select i.*
  from listed
  join public.items i on i.id = listed.item_id
  cross join wanted
  cross join lateral to_tsvector('simple', translate(
    lower(concat_ws(' ', i.name, i.description, i.name_en, i.description_en)),
    'áéíóúüñ', 'aeiouun'
  )) as item_words
  where coalesce(query, '') = '' or item_words @@ wanted.words
  order by
    ts_rank(item_words, wanted.words) desc nulls last,
    case when list_slug is not null then listed.sort_order end,
    i.created_at desc;
$$;

-- Callable by anon/authenticated; RLS on public.items still governs which
-- rows come back, so the grant alone does not leak private-list items.
grant execute on function public.search_items(text, text)
  to anon, authenticated;
