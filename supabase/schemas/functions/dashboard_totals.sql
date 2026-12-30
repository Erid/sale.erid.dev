-- The dashboard's counts and amounts per currency. The database adds them up because the API returns
-- at most 1,000 rows. What is still to collect or deliver matches nextStep in
-- features/sales/progress.ts.
create or replace function public.dashboard_totals()
returns table (
  currency text, items bigint, available bigint, requested bigint, sold bigint,
  collected numeric, to_collect numeric, to_deliver numeric
)
language sql stable security invoker set search_path = ''
as $$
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
$$;

revoke all on function public.dashboard_totals() from public, anon;
grant execute on function public.dashboard_totals() to authenticated;
