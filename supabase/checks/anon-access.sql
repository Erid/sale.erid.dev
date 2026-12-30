-- Fails when visitors who haven't signed in can reach more, or less, than the catalog needs.
-- Run it on the hosted project after every push: that project gives `anon` access to new tables and
-- functions by default, and an older local database may not, so only the hosted answer counts
-- (ADR-012, and "Default access" in docs/architecture.md).
-- It covers the public schema and the policies on photo files.
--   pnpm db:check            local
--   pnpm db:check --remote   the linked hosted project; reads only
with expected(access) as (
  values
    ('select on categories'), ('select on tags'), ('select on items'), ('select on item_images'),
    ('select on item_tags'), ('select on list_items'),
    -- Column by column, because whatsapp_phone must stay out.
    ('select on lists.id'), ('select on lists.name'), ('select on lists.slug'),
    ('select on lists.description'), ('select on lists.is_public'),
    ('select on lists.show_sold_items'), ('select on lists.created_at'),
    ('select on lists.updated_at'),
    ('execute search_items(text,text)')
),
relations as (
  select oid, relname from pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'v', 'm', 'p')
),
actual(access) as (
  select format('%s on %s', privilege, relname)
  from relations,
    unnest(array['select', 'insert', 'update', 'delete', 'truncate', 'references', 'trigger'])
      as privilege
  where has_table_privilege('anon', oid, privilege)
  union all
  select format('%s on %s.%s', privilege, relname, attname)
  from relations
  join pg_attribute on attrelid = relations.oid and attnum > 0 and not attisdropped,
    unnest(array['select', 'insert', 'update', 'references']) as privilege
  where has_column_privilege('anon', attrelid, attnum, privilege)
    and not has_table_privilege('anon', relations.oid, privilege)
  union all
  -- A trigger function can't be called directly, so access to one is harmless.
  select 'execute ' || replace(oid::regprocedure::text, 'public.', '')
  from pg_proc
  where pronamespace = 'public'::regnamespace
    and prorettype <> 'trigger'::regtype
    and has_function_privilege('anon', oid, 'execute')
  union all
  -- Supabase grants anon the table itself, so only the lack of a policy keeps visitors from listing
  -- photos. A policy for public applies to anon too.
  select format('policy %s on storage.objects', policyname)
  from pg_policies
  where schemaname = 'storage' and tablename = 'objects'
    and roles && array['anon', 'public']::name[]
),
differences as (
  select case when expected.access is null then 'should not have ' else 'is missing ' end
      || coalesce(expected.access, actual.access) as difference
  from expected full join actual using (access)
  where expected.access is null or actual.access is null
)
-- Read-only mode allows a single SELECT, which has no way to raise an error. Casting the list of
-- differences to a number does: the command fails and the message quotes the list.
select case
    when count(*) = 0 then 'Signed-out visitors can reach exactly what the catalog needs.'
    else ('anon ' || string_agg(difference, ', anon ' order by difference))::int::text
  end as result
from differences;
