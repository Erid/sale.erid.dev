set local check_function_bodies = off;

create or replace function public.save_item (
  item_data   jsonb,
  tag_ids     uuid[],
  list_ids    uuid[],
  existing_id uuid   default null::uuid
)
  returns uuid
  language plpgsql
  set search_path to ''
  AS $function$
declare
  draft public.items := jsonb_populate_record(null::public.items, item_data);
  saved_id uuid;
begin
  if existing_id is null then
    insert into public.items
      (name, name_en, slug, description, description_en, price, currency, quantity,
       condition, category_id, location_area, comparison_url, comparison_price)
    values
      (draft.name, draft.name_en, draft.slug, draft.description, draft.description_en,
       draft.price, draft.currency, draft.quantity, draft.condition, draft.category_id,
       draft.location_area, draft.comparison_url, draft.comparison_price)
    returning id into saved_id;
  else
    update public.items set
      name = draft.name, name_en = draft.name_en, slug = draft.slug,
      description = draft.description, description_en = draft.description_en,
      price = draft.price, currency = draft.currency, quantity = draft.quantity,
      condition = draft.condition, category_id = draft.category_id,
      location_area = draft.location_area, comparison_url = draft.comparison_url,
      comparison_price = draft.comparison_price
    where id = existing_id returning id into strict saved_id;
  end if;

  delete from public.item_tags where item_id = saved_id and not (tag_id = any(tag_ids));
  insert into public.item_tags (item_id, tag_id)
    select saved_id, unnest(tag_ids) on conflict do nothing;

  -- Serialize appends to the same list so concurrent creations get distinct positions.
  perform id from public.lists where id = any(list_ids) order by id for update;
  delete from public.list_items where item_id = saved_id and not (list_id = any(list_ids));
  insert into public.list_items (item_id, list_id, sort_order)
    select saved_id, target, coalesce((
      select max(li.sort_order) + 1 from public.list_items li where li.list_id = target
    ), 0)
    from unnest(list_ids) target
    on conflict do nothing;

  return saved_id;
end;
$function$;

revoke all on function "public"."save_item"(jsonb, uuid[], uuid[], uuid) from public, anon;

grant execute on function "public"."save_item"(jsonb, uuid[], uuid[], uuid) to "authenticated", "postgres";
