set local check_function_bodies = off;

create table "public"."categories" (
  "id"         uuid                     not null default gen_random_uuid(),
  "name"       text                     not null,
  "name_en"    text                     not null,
  "slug"       text                     not null,
  "created_at" timestamp with time zone not null default now(),
  constraint "categories_pkey" primary key (id),
  constraint "categories_slug_key" unique (slug)
);

alter table "public"."categories"
  enable row level security;

create table "public"."customer_items" (
  "id"                 uuid                     not null default gen_random_uuid(),
  "item_id"            uuid                     not null,
  "customer_id"        uuid                     not null,
  "state"              text                     not null default 'open'::text,
  "payment_status"     text                     not null default 'unpaid'::text,
  "fulfillment_status" text                     not null default 'pending_pickup'::text,
  "notes"              text,
  "requested_at"       timestamp with time zone not null default now(),
  "sold_at"            timestamp with time zone,
  "cancelled_at"       timestamp with time zone,
  "paid_at"            timestamp with time zone,
  "delivered_at"       timestamp with time zone,
  "refunded_at"        timestamp with time zone,
  constraint "customer_items_fulfillment_status_check" check ((fulfillment_status = ANY (ARRAY['pending_pickup'::text, 'delivered'::text]))),
  constraint "customer_items_payment_status_check" check ((payment_status = ANY (ARRAY['unpaid'::text, 'paid'::text]))),
  constraint "customer_items_pkey" primary key (id),
  constraint "customer_items_state_check" check ((state = ANY (ARRAY['open'::text, 'cancelled'::text, 'sold'::text, 'refunded'::text])))
);

alter table "public"."customer_items"
  enable row level security;

create table "public"."customers" (
  "id"         uuid                     not null default gen_random_uuid(),
  "name"       text                     not null,
  "phone"      text                     not null,
  "notes"      text,
  "created_at" timestamp with time zone not null default now(),
  "updated_at" timestamp with time zone not null default now(),
  constraint "customers_phone_format_check" check ((phone ~ '^[0-9+\s\-().]{7,25}$'::text)),
  constraint "customers_phone_unique" unique (phone),
  constraint "customers_pkey" primary key (id)
);

alter table "public"."customers"
  enable row level security;

create table "public"."item_images" (
  "id"           uuid                     not null default gen_random_uuid(),
  "item_id"      uuid                     not null,
  "storage_path" text                     not null,
  "alt_text"     text,
  "sort_order"   integer                  not null default 0,
  "is_primary"   boolean                  not null default false,
  "width"        integer                  not null,
  "height"       integer                  not null,
  "created_at"   timestamp with time zone not null default now(),
  constraint "item_images_pkey" primary key (id)
);

alter table "public"."item_images"
  enable row level security;

create table "public"."item_tags" (
  "item_id" uuid not null,
  "tag_id"  uuid not null,
  constraint "item_tags_pkey" primary key (item_id, tag_id)
);

alter table "public"."item_tags"
  enable row level security;

create table "public"."items" (
  "id"                  uuid                     not null default gen_random_uuid(),
  "name"                text                     not null,
  "name_en"             text,
  "slug"                text                     not null,
  "description"         text,
  "description_en"      text,
  "price"               numeric(10,2)            not null default 0,
  "comparison_price"    numeric(10,2),
  "currency"            text                     not null default 'USD'::text,
  "quantity"            integer                  not null default 1,
  "condition"           text                     not null default 'good'::text,
  "availability_status" text                     not null default 'available'::text,
  "category_id"         uuid,
  "location_area"       text,
  "comparison_url"      text,
  "created_at"          timestamp with time zone not null default now(),
  "updated_at"          timestamp with time zone not null default now(),
  constraint "items_availability_status_check" check ((availability_status = ANY (ARRAY['available'::text, 'requested'::text, 'sold'::text]))),
  constraint "items_condition_check" check ((condition = ANY (ARRAY['new'::text, 'like_new'::text, 'excellent'::text, 'good'::text, 'fair'::text, 'needs_repair'::text]))),
  constraint "items_currency_check" check ((currency = ANY (ARRAY['USD'::text, 'CRC'::text]))),
  constraint "items_pkey" primary key (id),
  constraint "items_slug_key" unique (slug)
);

alter table "public"."items"
  enable row level security;

create table "public"."list_items" (
  "list_id"    uuid    not null,
  "item_id"    uuid    not null,
  "sort_order" integer not null default 0,
  constraint "list_items_pkey" primary key (list_id, item_id)
);

alter table "public"."list_items"
  enable row level security;

create table "public"."lists" (
  "id"              uuid                     not null default gen_random_uuid(),
  "name"            text                     not null,
  "slug"            text                     not null,
  "description"     text,
  "is_public"       boolean                  not null default false,
  "show_sold_items" boolean                  not null default true,
  "whatsapp_phone"  text                     not null,
  "created_at"      timestamp with time zone not null default now(),
  "updated_at"      timestamp with time zone not null default now(),
  constraint "lists_pkey" primary key (id),
  constraint "lists_slug_key" unique (slug),
  constraint "lists_whatsapp_phone_format" check ((whatsapp_phone ~ '^[0-9+\s\-().]{7,25}$'::text))
);

alter table "public"."lists"
  enable row level security;

create table "public"."tags" (
  "id"         uuid                     not null default gen_random_uuid(),
  "name"       text                     not null,
  "name_en"    text                     not null,
  "slug"       text                     not null,
  "created_at" timestamp with time zone not null default now(),
  constraint "tags_pkey" primary key (id),
  constraint "tags_slug_key" unique (slug)
);

alter table "public"."tags"
  enable row level security;

create or replace function public.request_item (
  p_item_id   uuid,
  p_phone     text,
  p_name      text,
  p_notes     text default null::text,
  p_req_notes text default null::text
)
  returns uuid
  language plpgsql
  security definer
  set search_path to ''
  AS $function$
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
$function$;

create or replace function public.search_items (
  query     text default null::text,
  list_slug text default null::text
)
  returns SETOF public.items
  language sql
  stable
  set search_path to ''
  AS $function$
  select i.*
  from public.items i
  where (
    list_slug is null
    or exists (
      select 1 from public.list_items li
      join public.lists l on l.id = li.list_id
      where li.item_id = i.id
        and l.slug      = list_slug
        and l.is_public = true
    )
  )
  and (
    query is null
    or query = ''
    or to_tsvector('simple',
         coalesce(i.name, '') || ' ' ||
         coalesce(i.description, '') || ' ' ||
         coalesce(i.name_en, '') || ' ' ||
         coalesce(i.description_en, ''))
       @@ websearch_to_tsquery('simple', query)
  )
  order by
    case
      when query is null or query = '' then 0
      else -ts_rank(
        to_tsvector('simple',
          coalesce(i.name, '') || ' ' ||
          coalesce(i.description, '') || ' ' ||
          coalesce(i.name_en, '') || ' ' ||
          coalesce(i.description_en, '')),
        websearch_to_tsquery('simple', query)
      )
    end,
    i.created_at desc;
$function$;

create or replace function public.set_updated_at()
  returns trigger
  language plpgsql
  set search_path to ''
  AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

create or replace function public.sync_item_availability()
  returns trigger
  language plpgsql
  security definer
  set search_path to ''
  AS $function$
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
$function$;

alter table "public"."customer_items"
  add constraint "customer_items_customer_id_fkey" foreign key (customer_id) references public.customers(id) on delete restrict;

alter table "public"."items"
  add constraint "items_category_id_fkey" foreign key (category_id) references public.categories(id) on delete set null;

alter table "public"."customer_items"
  add constraint "customer_items_item_id_fkey" foreign key (item_id) references public.items(id) on delete cascade;

alter table "public"."item_images"
  add constraint "item_images_item_id_fkey" foreign key (item_id) references public.items(id) on delete cascade;

alter table "public"."item_tags"
  add constraint "item_tags_item_id_fkey" foreign key (item_id) references public.items(id) on delete cascade;

alter table "public"."list_items"
  add constraint "list_items_item_id_fkey" foreign key (item_id) references public.items(id) on delete cascade;

alter table "public"."list_items"
  add constraint "list_items_list_id_fkey" foreign key (list_id) references public.lists(id) on delete cascade;

alter table "public"."item_tags"
  add constraint "item_tags_tag_id_fkey" foreign key (tag_id) references public.tags(id) on delete cascade;

create index customer_items_customer_idx on public.customer_items using btree (customer_id, requested_at desc);

create index customer_items_item_idx on public.customer_items using btree (item_id, requested_at desc);

create unique index customer_items_one_open_per_item_idx on public.customer_items using btree (item_id)
  where (state = 'open'::text);

create index customers_name_idx on public.customers using btree (lower(name));

create index customers_phone_idx on public.customers using btree (phone);

create index item_images_item_id_sort_idx on public.item_images using btree (item_id, sort_order);

create index item_tags_tag_idx on public.item_tags using btree (tag_id);

create index items_availability_idx on public.items using btree (availability_status);

create index items_category_idx on public.items using btree (category_id);

create index items_created_at_idx on public.items using btree (created_at desc);

create index items_search_idx on public.items
  using gin
  (to_tsvector('simple'::regconfig, ((((((COALESCE(name, ''::text) || ' '::text) || COALESCE(description, ''::text)) || ' '::text) || COALESCE(name_en, ''::text)) || ' '::text) ||
  COALESCE(description_en, ''::text))));

create index items_slug_idx on public.items using btree (slug);

create index list_items_item_idx on public.list_items using btree (item_id);

create index list_items_list_sort_idx on public.list_items using btree (list_id, sort_order);

create index lists_public_slug_idx on public.lists using btree (slug)
  where (is_public = true);

create trigger customer_items_sync_availability
  after insert or delete or update on public.customer_items
  for each row
  execute function public.sync_item_availability();

create trigger set_customers_updated_at
  before update on public.customers
  for each row
  execute function public.set_updated_at();

create trigger items_set_updated_at
  before update on public.items
  for each row
  execute function public.set_updated_at();

create trigger lists_set_updated_at
  before update on public.lists
  for each row
  execute function public.set_updated_at();

create policy "categories_authenticated_all" on "public"."categories"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "categories_public_read" on "public"."categories"
  for select
  to "anon", "authenticated"
  using (true);

create policy "customer_items_admin_all" on "public"."customer_items"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "customers_admin_all" on "public"."customers"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "item_images_anon_read" on "public"."item_images"
  for select
  to "anon"
  using ((exists ( select 1
   from (public.list_items li
     JOIN public.lists l on ((l.id = li.list_id)))
  where ((li.item_id = item_images.item_id) AND (l.is_public = true)))));

create policy "item_images_authenticated_all" on "public"."item_images"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "item_tags_anon_read" on "public"."item_tags"
  for select
  to "anon"
  using ((exists ( select 1
   from (public.list_items li
     JOIN public.lists l on ((l.id = li.list_id)))
  where ((li.item_id = item_tags.item_id) AND (l.is_public = true)))));

create policy "item_tags_authenticated_all" on "public"."item_tags"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "items_anon_read_via_public_list" on "public"."items"
  for select
  to "anon"
  using ((exists ( select 1
   from (public.list_items li
     JOIN public.lists l on ((l.id = li.list_id)))
  where ((li.item_id = items.id) AND (l.is_public = true)))));

create policy "items_authenticated_all" on "public"."items"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "list_items_anon_read" on "public"."list_items"
  for select
  to "anon"
  using ((exists ( select 1
   from public.lists l
  where ((l.id = list_items.list_id) AND (l.is_public = true)))));

create policy "list_items_authenticated_all" on "public"."list_items"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "lists_anon_read_public" on "public"."lists"
  for select
  to "anon"
  using ((is_public = true));

create policy "lists_authenticated_all" on "public"."lists"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "tags_authenticated_all" on "public"."tags"
  for all
  to "authenticated"
  using (true)
  with check (true);

create policy "tags_public_read" on "public"."tags"
  for select
  to "anon", "authenticated"
  using (true);

revoke all on function "public"."request_item"(uuid, text, text, text, text) from public;

-- Belt-and-suspenders: on a hosted Supabase project, new functions in public
-- also get an *explicit* EXECUTE grant to anon/authenticated directly (not
-- just via the implicit PUBLIC grant revoked above) — a local CLI stack
-- doesn't reproduce this, so `db schema declarative sync` can't generate this
-- line from a local diff. See the note in supabase/schemas/01_functions.sql.
revoke execute on function "public"."request_item"(uuid, text, text, text, text) from "anon";

grant execute on function "public"."request_item"(uuid, text, text, text, text) to "authenticated", "postgres";

grant execute on function "public"."search_items"(text, text) to public, "anon", "authenticated", "postgres";

grant execute on function "public"."set_updated_at"() to public, "postgres";

grant execute on function "public"."sync_item_availability"() to public, "postgres";

grant maintain, references, select, trigger, truncate on table "public"."categories" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."categories" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."categories" to "service_role";

grant maintain, references, trigger, truncate on table "public"."customer_items" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."customer_items" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."customer_items" to "service_role";

grant maintain, references, trigger, truncate on table "public"."customers" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."customers" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."customers" to "service_role";

grant maintain, references, select, trigger, truncate on table "public"."item_images" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."item_images" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."item_images" to "service_role";

grant maintain, references, select, trigger, truncate on table "public"."item_tags" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."item_tags" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."item_tags" to "service_role";

grant maintain, references, select, trigger, truncate on table "public"."items" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."items" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."items" to "service_role";

grant maintain, references, select, trigger, truncate on table "public"."list_items" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."list_items" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."list_items" to "service_role";

revoke all ("created_at") on table "public"."lists" from "anon";

grant select ("created_at") on table "public"."lists" to "anon";

revoke all ("description") on table "public"."lists" from "anon";

grant select ("description") on table "public"."lists" to "anon";

revoke all ("id") on table "public"."lists" from "anon";

grant select ("id") on table "public"."lists" to "anon";

revoke all ("is_public") on table "public"."lists" from "anon";

grant select ("is_public") on table "public"."lists" to "anon";

revoke all ("name") on table "public"."lists" from "anon";

grant select ("name") on table "public"."lists" to "anon";

revoke all ("show_sold_items") on table "public"."lists" from "anon";

grant select ("show_sold_items") on table "public"."lists" to "anon";

revoke all ("slug") on table "public"."lists" from "anon";

grant select ("slug") on table "public"."lists" to "anon";

revoke all ("updated_at") on table "public"."lists" from "anon";

grant select ("updated_at") on table "public"."lists" to "anon";

grant maintain, references, trigger, truncate on table "public"."lists" to "anon";

revoke all ("created_at") on table "public"."lists" from "authenticated";

grant select ("created_at") on table "public"."lists" to "authenticated";

revoke all ("description") on table "public"."lists" from "authenticated";

grant select ("description") on table "public"."lists" to "authenticated";

revoke all ("id") on table "public"."lists" from "authenticated";

grant select ("id") on table "public"."lists" to "authenticated";

revoke all ("is_public") on table "public"."lists" from "authenticated";

grant select ("is_public") on table "public"."lists" to "authenticated";

revoke all ("name") on table "public"."lists" from "authenticated";

grant select ("name") on table "public"."lists" to "authenticated";

revoke all ("show_sold_items") on table "public"."lists" from "authenticated";

grant select ("show_sold_items") on table "public"."lists" to "authenticated";

revoke all ("slug") on table "public"."lists" from "authenticated";

grant select ("slug") on table "public"."lists" to "authenticated";

revoke all ("updated_at") on table "public"."lists" from "authenticated";

grant select ("updated_at") on table "public"."lists" to "authenticated";

grant delete, insert, maintain, references, trigger, truncate, update on table "public"."lists" to "authenticated";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."lists" to "postgres";

grant maintain, references, trigger, truncate on table "public"."lists" to "service_role";

grant maintain, references, select, trigger, truncate on table "public"."tags" to "anon";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."tags" to "authenticated", "postgres";

grant maintain, references, trigger, truncate on table "public"."tags" to "service_role";

-- =============================================================================
-- Hosted Supabase auto-grants full table access (arwdDxtm — select, insert,
-- update, delete, truncate, references, trigger, maintain) to anon and
-- authenticated on every new public table by default. The grants above only
-- ever *added* the intended access; they never revoked the excess default,
-- so anon retained undocumented insert/update/delete/etc. privileges on every
-- table (caught by inspecting pg_class.relacl on a real pushed project — the
-- local CLI stack does not reproduce this default, so nothing short of
-- testing against a real project could have caught it). RLS happened to still
-- block anon writes since no anon insert/update/delete policy exists anywhere,
-- but leaving unused grants in place doesn't match documented intent and is
-- fragile defense-in-depth. See docs/REVIEW.md and ADR-012 in
-- docs/DECISIONS.md for the full writeup.
-- =============================================================================

revoke all on table "public"."customer_items" from "anon";

revoke all on table "public"."customers" from "anon";

revoke all on table "public"."categories" from "anon";

grant select on table "public"."categories" to "anon";

revoke all on table "public"."item_images" from "anon";

grant select on table "public"."item_images" to "anon";

revoke all on table "public"."item_tags" from "anon";

grant select on table "public"."item_tags" to "anon";

revoke all on table "public"."items" from "anon";

grant select on table "public"."items" to "anon";

revoke all on table "public"."list_items" from "anon";

grant select on table "public"."list_items" to "anon";

revoke all on table "public"."tags" from "anon";

grant select on table "public"."tags" to "anon";

-- lists needs a full revoke + reissue: the original grants above included a
-- *table-level* select for authenticated (redundant with, and layered on top
-- of, the column-level grants earlier in this file) plus the hosted-default
-- excess on anon. A table-level select grant silently overrides column-level
-- grants on hosted Supabase, which is what let anon read whatsapp_phone
-- despite never being explicitly granted select on that column.
revoke all on table "public"."lists" from "anon";

revoke all on table "public"."lists" from "authenticated";

grant select (id, name, slug, description, is_public, show_sold_items, created_at, updated_at)
  on table "public"."lists" to "anon";

grant select, insert, update, delete on table "public"."lists" to "authenticated";

-- =============================================================================
-- Storage: item-images bucket policies (hand-appended)
-- =============================================================================
-- Not picked up by `db schema declarative sync` — see the note in
-- supabase/schemas/12_storage_policies.sql, which is the readable source of
-- truth for these policies. Keep both in sync if you change one.
-- =============================================================================

create policy "item_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] is not null
  );

create policy "item_images_authenticated_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'item-images');

create policy "item_images_authenticated_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'item-images')
  with check (bucket_id = 'item-images');

create policy "item_images_authenticated_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'item-images');
