-- Store a new customer together with their request for an item: both are saved, or neither is.
-- A phone that is already registered and an item that already has an open request both fail with
-- 23505. features/sales/actions.ts tells them apart by the constraint's name.
create or replace function public.request_item(
  p_item_id    uuid,
  p_phone      text,
  p_name       text,
  p_notes      text default null,
  p_req_notes  text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_customer_id  uuid;
  v_record_id    uuid;
begin
  insert into public.customers (name, phone, notes)
    values (p_name, p_phone, p_notes)
  returning id into v_customer_id;

  insert into public.customer_items (item_id, customer_id, notes)
    values (p_item_id, v_customer_id, p_req_notes)
  returning id into v_record_id;

  return v_record_id;
end;
$$;

revoke execute on function public.request_item(uuid, text, text, text, text)
  from public;
revoke execute on function public.request_item(uuid, text, text, text, text)
  from anon;
grant execute on function public.request_item(uuid, text, text, text, text)
  to authenticated;
