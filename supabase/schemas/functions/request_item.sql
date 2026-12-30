-- request_item: atomically upsert a customer (by phone) then open a
-- customer_items row. security definer so the caller only needs EXECUTE, not
-- direct INSERT on customers/customer_items.
--
-- Fix vs. the original migration: an explicit REVOKE + GRANT replaces the
-- implicit PUBLIC execute grant every Postgres function gets by default. Only
-- `authenticated` may call this — it is invoked exclusively from
-- features/sales/actions.ts, which first checks that nobody has the phone,
-- because this function renames an existing customer.
--
-- Revoking from `public` is not enough on a hosted Supabase project: newly
-- created functions there also get an *explicit* EXECUTE grant to `anon` and
-- `authenticated` directly (separate from the implicit PUBLIC grant), which a
-- local CLI stack doesn't reproduce. `pnpm db:check --remote` catches it
-- after a push.
--
-- An empty search_path and names written with their schema keep a caller from
-- pointing this function at other tables. That matters most here, because it
-- runs with its owner's rights (security definer).
create or replace function public.request_item(
  p_item_id    uuid,
  p_phone      text,
  p_name       text,
  p_notes      text default null,
  p_req_notes  text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id  uuid;
  v_record_id    uuid;
begin
  insert into public.customers (name, phone, notes)
    values (p_name, p_phone, p_notes)
  on conflict (phone) do update
    set name = excluded.name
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
