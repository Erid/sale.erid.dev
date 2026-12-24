-- =============================================================================
-- Functions
-- =============================================================================
-- set_updated_at, sync_item_availability, and request_item are defined before
-- any table exists. This is safe: plpgsql function bodies (`AS $$ ... $$`) are
-- stored as opaque text and only resolved against real tables the first time
-- they run, not at CREATE FUNCTION time — and their declared return types
-- (trigger, uuid) don't reference any table either.
--
-- search_items lives in schemas/11_search_items.sql instead, because its
-- `returns setof public.items` *is* checked at CREATE FUNCTION time and
-- therefore needs public.items to already exist.
--
-- Every function pins `search_path = ''` and fully qualifies every reference
-- with `public.` — this is what closes the "Function Search Path Mutable"
-- security-advisor finding for the two `security definer` functions below.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- set_updated_at: generic BEFORE UPDATE trigger, used by items/lists/customers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- sync_item_availability: keeps items.availability_status derived from the
-- customer_items lifecycle. Priority: sold > open (requested) > available.
-- security definer because anon/authenticated never touch items directly for
-- this column, but the trigger still needs to write it regardless of caller.
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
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
-- local CLI stack doesn't reproduce. Verify with:
--   select has_function_privilege('anon', 'public.request_item(uuid, text, text, text, text)', 'EXECUTE');
-- after every `db schema declarative sync` + push, since this is exactly the
-- kind of gap that's invisible until tested against a real project.
-- -----------------------------------------------------------------------------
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
