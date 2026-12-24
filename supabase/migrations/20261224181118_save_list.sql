set local check_function_bodies = off;

create or replace function public.save_list (
  list_data   jsonb,
  item_ids    uuid[],
  existing_id uuid   default null::uuid
)
  returns uuid
  language plpgsql
  set search_path to ''
  AS $function$
declare
  draft public.lists := jsonb_populate_record(null::public.lists, list_data);
  saved_id uuid;
begin
  if existing_id is null then
    insert into public.lists
      (name, slug, description, is_public, show_sold_items, whatsapp_phone)
    values
      (draft.name, draft.slug, draft.description, draft.is_public, draft.show_sold_items,
       draft.whatsapp_phone)
    returning id into saved_id;
  else
    -- Also locks the row, so save_item can't add to this collection halfway through.
    update public.lists set
      name = draft.name, slug = draft.slug, description = draft.description,
      is_public = draft.is_public, show_sold_items = draft.show_sold_items,
      whatsapp_phone = draft.whatsapp_phone
    where id = existing_id returning id into strict saved_id;
  end if;

  delete from public.list_items where list_id = saved_id and not (item_id = any(item_ids));
  -- The position in item_ids becomes the order in the collection.
  insert into public.list_items (list_id, item_id, sort_order)
    select saved_id, target.id, target.position - 1
    from unnest(item_ids) with ordinality as target(id, position)
    on conflict (list_id, item_id) do update set sort_order = excluded.sort_order;

  return saved_id;
end;
$function$;

-- "anon" added by hand: the hosted project grants it every new function by default (ADR-012).
revoke all on function "public"."save_list"(jsonb, uuid[], uuid) from public, "anon";

grant execute on function "public"."save_list"(jsonb, uuid[], uuid) to "authenticated", "postgres";
