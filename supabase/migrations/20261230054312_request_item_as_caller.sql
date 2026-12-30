SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.request_item (
  p_item_id   uuid,
  p_phone     text,
  p_name      text,
  p_notes     text DEFAULT NULL::text,
  p_req_notes text DEFAULT NULL::text
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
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
$function$;
