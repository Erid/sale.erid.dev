set local check_function_bodies = off;

alter table "public"."customer_items"
  alter column "customer_id" drop not null;

create or replace function public.dashboard_totals()
  returns table (
    currency   text,
    items      bigint,
    available  bigint,
    requested  bigint,
    sold       bigint,
    collected  numeric,
    to_collect numeric,
    to_deliver numeric
  )
  language sql
  stable
  set search_path to ''
  AS $function$
  select
    item.currency,
    count(*),
    count(*) filter (where item.availability_status = 'available'),
    count(*) filter (where item.availability_status = 'requested'),
    count(*) filter (where item.availability_status = 'sold'),
    coalesce(sum(item.price * sales.collected), 0),
    coalesce(sum(item.price * sales.to_collect), 0),
    coalesce(sum(item.price * sales.to_deliver), 0)
  from public.items item
  left join (
    select
      item_id,
      count(*) filter (where state = 'sold' and payment_status = 'paid') as collected,
      count(*) filter (
        where payment_status = 'unpaid'
          and (state = 'sold' or (state = 'open' and fulfillment_status = 'delivered'))
      ) as to_collect,
      count(*) filter (
        where payment_status = 'paid' and fulfillment_status = 'pending_pickup'
          and state in ('open', 'sold')
      ) as to_deliver
    from public.customer_items
    group by item_id
  ) sales on sales.item_id = item.id
  group by item.currency
$function$;

alter table "public"."customer_items"
  add constraint "customer_items_request_has_customer_check" check (((customer_id IS NOT NULL) OR (state <> 'open'::text)));

-- "anon" added by hand: the hosted project grants it every new function by default (ADR-012).
revoke all on function "public"."dashboard_totals"() from public, "anon";

grant execute on function "public"."dashboard_totals"() to "authenticated", "postgres";

-- Added by hand: items marked sold without a customer had no record until now. They were sold paid
-- and delivered. The item's last change is the closest known date.
insert into public.customer_items
  (item_id, state, payment_status, fulfillment_status,
   requested_at, sold_at, paid_at, delivered_at)
select id, 'sold', 'paid', 'delivered', updated_at, updated_at, updated_at, updated_at
from public.items item
where availability_status = 'sold'
  and not exists (
    select 1 from public.customer_items sale
    where sale.item_id = item.id and sale.state in ('open', 'sold')
  );
