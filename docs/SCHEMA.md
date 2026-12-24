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
| Categories and tags to start with              | `supabase/seed.sql`                                                                                                           |
| Local demo data                                | `scripts/demo-data.mts`                                                                                                       |
| What signed-out visitors may reach             | `supabase/checks/anon-access.sql`                                                                                             |
| Generated TypeScript types                     | `lib/supabase/types.ts` (regenerate with `pnpm db:types`)                                                                     |

## Change the schema

1. Edit the files in `supabase/schemas/`.
2. Run `pnpm db:generate <name>`, for example `pnpm db:generate add_shelf_code`. It writes a migration with the difference and changes nothing else.
3. Read the migration and add by hand what the generator leaves out:
   - Changes to `storage.objects` policies. `supabase/schemas/12_storage_policies.sql` explains why.
   - `revoke … from anon` on a new function. `anon` has no access locally, so the generator sees no difference, but the hosted project grants it by default (ADR-012).
4. Run `pnpm db:migrate`. It applies the migration to the local database, keeps your data and updates `lib/supabase/types.ts`.
5. If signed-out visitors should reach something new, add it to `supabase/checks/anon-access.sql`. Run `pnpm db:check`.
6. Record a decision that isn't obvious as a new ADR in `docs/DECISIONS.md`.

If a migration that was never pushed turns out wrong, delete it, fix the schema files, generate it again and run `pnpm db:reset`. That erases the local database and adds the demo data again. Never edit a migration that the hosted project already has.

## Update the hosted database

Do this before the code that needs it is deployed. Link this computer once with `pnpm supabase link --project-ref <project-ref>`.

```sh
pnpm db:push --dry-run   # lists the pending migrations
pnpm db:push             # asks before applying them; the default answer is no
pnpm db:check --remote   # reads only; fails if signed-out visitors can reach too much or too little
```

The last command matters even when the local check passes. The hosted project gives `anon` access to new tables and functions by default and the local one doesn't, which once exposed `lists.whatsapp_phone` (ADR-012).

For the full migration history prior to the declarative-schema switch (15 hand-authored
migrations, squashed into one baseline), see the git history of this file before the switch, or
`docs/DECISIONS.md`.
