set local check_function_bodies = off;

drop index "public"."items_search_idx";

create or replace function public.search_items (
  query     text default null::text,
  list_slug text default null::text
)
  returns SETOF public.items
  language sql
  stable
  set search_path to ''
  AS $function$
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
$function$;
