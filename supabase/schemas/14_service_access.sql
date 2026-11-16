-- BYPASSRLS skips row policies, but server-side checkout, import and demo
-- seeding still need ordinary table privileges on a fresh database.
grant select, insert, update, delete on
  public.categories, public.tags, public.items, public.item_images,
  public.item_tags, public.lists, public.list_items, public.customers,
  public.customer_items
to service_role;
