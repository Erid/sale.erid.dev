-- sync_item_availability: keeps items.availability_status derived from the
-- customer_items lifecycle. Priority: sold > open (requested) > available.
-- security definer because anon/authenticated never touch items directly for
-- this column, but the trigger still needs to write it regardless of caller.
-- The trigger is in tables/customer_items.sql.
--
-- An empty search_path and names written with their schema keep a caller from
-- pointing this function at other tables. That matters most here, because it
-- runs with its owner's rights (security definer).
create or replace function public.sync_item_availability()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item_id uuid;
  v_new_status text;
begin
  if tg_op = 'DELETE' then
    v_item_id := old.item_id;
  else
    v_item_id := new.item_id;
  end if;

  select
    case
      when exists (
        select 1 from public.customer_items
        where item_id = v_item_id and state = 'sold'
      ) then 'sold'
      when exists (
        select 1 from public.customer_items
        where item_id = v_item_id and state = 'open'
      ) then 'requested'
      else 'available'
    end
  into v_new_status;

  update public.items
    set availability_status = v_new_status
  where id = v_item_id;

  return null;
end;
$$;
