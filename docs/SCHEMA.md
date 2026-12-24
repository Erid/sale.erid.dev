# Database Schema — sale.erid.dev

> **Source of truth:** [`supabase/schemas/`](../supabase/schemas/) — one readable `.sql` file per
> table, with its RLS policies declared right below it. Read the files in numeric order; each one
> has a header comment explaining what it defines and why it's ordered where it is.
>
> See [ADR-011](./DECISIONS.md#adr-011-declarative-schema-files-replace-hand-authored-migrations)
> for why this replaced the old hand-authored-migration + this-doc-as-ERD workflow.

## Where to look for what

| Question                                       | File                                                                                                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| What extensions are enabled?                   | `supabase/schemas/00_extensions.sql`                                                                                          |
| What do the trigger functions and RPCs do?     | `supabase/schemas/01_functions.sql`, `11_search_items.sql`, `13_save_item.sql`, `15_save_list.sql`, `16_dashboard_totals.sql` |
| Categories / tags                              | `supabase/schemas/02_categories.sql`, `03_tags.sql`                                                                           |
| Items (columns, indexes, RLS)                  | `supabase/schemas/04_items.sql`                                                                                               |
| Item images                                    | `supabase/schemas/05_item_images.sql`                                                                                         |
| Item ↔ tag join                                | `supabase/schemas/06_item_tags.sql`                                                                                           |
| Lists / boards (incl. `whatsapp_phone` hiding) | `supabase/schemas/07_lists.sql`                                                                                               |
| List ↔ item join                               | `supabase/schemas/08_list_items.sql`                                                                                          |
| Anon read policies that need `list_items`      | `supabase/schemas/09_item_public_read_policies.sql`                                                                           |
| Customers / customer_items (sales lifecycle)   | `supabase/schemas/10_customers_and_customer_items.sql`                                                                        |
| Storage bucket policies                        | `supabase/schemas/12_storage_policies.sql` (bucket itself is in `supabase/config.toml`)                                       |
| Seed / demo data                               | `supabase/seed.sql`                                                                                                           |
| Generated TypeScript types                     | `lib/supabase/types.ts` (regenerate with `pnpm db:types`)                                                                     |

## Workflow

1. Edit the relevant file(s) in `supabase/schemas/`.
2. Regenerate the migration: `pnpm exec supabase db schema declarative sync --schema public,storage`.
3. If you touched `storage.objects` policies, hand-append them to the new migration — see the
   note at the top of `supabase/schemas/12_storage_policies.sql` for why this manual step exists.
   The generator also leaves out `revoke … from anon` on a new function, because `anon` has no
   access locally. Add it by hand; the hosted project grants it by default (ADR-012).
4. Replay locally: `pnpm exec supabase db reset`.
5. Regenerate types: `pnpm db:types`.
6. **If you touched a `grant`/`revoke` or a security-sensitive function/policy, verify against the
   real pushed project, not just the local stack**, before considering it done — see ADR-012 in
   `docs/DECISIONS.md`. The local CLI stack and this project's hosted org disagree on Postgres's
   default table/function grants for `anon`/`authenticated`, in ways that silently cancel each
   other out if you only check one side. Use the Supabase MCP server's `execute_sql` (or the SQL
   editor in the dashboard) to run `has_table_privilege(...)` / `has_column_privilege(...)` /
   `has_function_privilege(...)` checks for the roles and objects you changed, and `get_advisors`
   for a broader sweep.
7. Record any non-obvious decision as a new ADR in `docs/DECISIONS.md`.

For the full migration history prior to the declarative-schema switch (15 hand-authored
migrations, squashed into one baseline), see the git history of this file before the switch, or
`docs/DECISIONS.md`.
