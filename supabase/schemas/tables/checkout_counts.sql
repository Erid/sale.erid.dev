-- How often each visitor checked out this hour (CART-13). Checkout gives out a seller's number, so a
-- limit slows down anyone who collects them. functions/count_checkout.sql counts and sets the limit.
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
