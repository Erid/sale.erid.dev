-- How often each visitor checked out this hour (CART-13). Checkout gives out a seller's number, so a
-- limit slows down anyone who collects them.
create table public.checkout_counts (
  -- A keyed hash made in features/cart/visitor.ts. The address itself is never stored.
  visitor  text        not null,
  hour     timestamptz not null,
  requests integer     not null,
  primary key (visitor, hour)
);

-- Only the server counts. Without policies, a grant made by mistake would still show no rows.
alter table public.checkout_counts enable row level security;
revoke all on public.checkout_counts from anon, authenticated;
grant select, insert, update, delete on public.checkout_counts to service_role;

-- Counts one checkout and says whether the visitor is still within the limit.
create or replace function public.count_checkout(p_visitor text)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  v_hour     timestamptz := date_trunc('hour', now());
  v_requests integer;
begin
  -- Skips rows that another checkout is deleting, so that the two never wait for each other.
  delete from public.checkout_counts
  where (visitor, hour) in (
    select visitor, hour from public.checkout_counts
    where hour < v_hour
    for update skip locked
  );

  -- One statement, so that simultaneous checkouts can't both take the last place.
  insert into public.checkout_counts as counted (visitor, hour, requests)
  values (p_visitor, v_hour, 1)
  on conflict (visitor, hour) do update set requests = counted.requests + 1
  returning requests into v_requests;

  -- Generous, because phone networks put many buyers behind one address.
  return v_requests <= 20;
end;
$$;

revoke all on function public.count_checkout(text) from public, anon, authenticated;
grant execute on function public.count_checkout(text) to service_role;
