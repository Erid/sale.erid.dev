-- BYPASSRLS skips row policies, but checkout, the demo seed and the browser
-- tests still need ordinary table privileges on a fresh database.
-- checkout_counts has its grant in tables/checkout_counts.sql, because only checkout uses it.
grant select, insert, update, delete on
  public.categories, public.tags, public.items, public.item_images,
  public.item_tags, public.lists, public.list_items, public.customers,
  public.customer_items
to service_role;
