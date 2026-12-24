# AGENTS.md

Instructions for AI agents (and future-you) working in this repo. Read this before making changes.

## Code should read like a story

Order code top-to-bottom by importance, not by when it was written. A reader (human or agent)
should be able to read a file from top to bottom and understand it without jumping around.

1. **Exports first.** The component/function/hook a file is named after goes at the top, right
   after imports.
2. **Helpers below, in the order they're first used.** A private helper function used only by the
   main export belongs underneath it, not above.
3. **Types near where they're used**, unless shared — then they belong in a `types.ts`
   (see `lib/catalog/types.ts` for the pattern) and get imported everywhere else.
4. **Comments explain *why*, not *what*.** Don't narrate obvious code (`// increment i`). Do
   explain non-obvious constraints, trade-offs, or gotchas — see the header comments in
   `supabase/schemas/*.sql` for the style to match: short, dense, load-bearing.

Bad (helper defined before it's needed, reader has to scroll down to find the export):

```ts
function formatPrice(cents: number) { /* ... */ }
function groupByCurrency(items: Item[]) { /* ... */ }

export function PriceSummary({ items }: { items: Item[] }) { /* uses both above */ }
```

Good (export first, helpers follow in the order they're used):

```ts
export function PriceSummary({ items }: { items: Item[] }) {
  const grouped = groupByCurrency(items)
  return <>{grouped.map((g) => formatPrice(g.total))}</>
}

function groupByCurrency(items: Item[]) { /* ... */ }
function formatPrice(cents: number) { /* ... */ }
```

## Keep files small and modular

- **Soft cap: ~300 lines.** Several files already exceed this (`lib/admin/queries.ts` at 704,
  `components/admin/item-form.tsx` at 680, `components/catalog/filter-pills.tsx` at 612 — see
  `docs/REVIEW.md` for the full list and split plan). Don't add to these; when you touch one,
  look for an opportunity to peel off a piece into its own file.
- **Split by responsibility, not by line count alone.** A 400-line component that's one cohesive
  concern is more readable than three 130-line files with tangled cross-imports. Split when you
  can name the piece you're extracting in one phrase (`<ItemImageGallery>`, `groupSalesByMonth`),
  not when you're just trying to hit a number.
- **One React component per file** for anything substantial enough to have its own state or
  props contract. Small presentational sub-components used by exactly one parent can stay in the
  same file, defined below the main export.
- **Query/mutation logic lives in `lib/`, not in components.** Components call functions from
  `lib/catalog/queries.ts`, `lib/admin/queries.ts`, `lib/admin/requests.ts`, etc. — they don't
  build Supabase queries inline except for small, page-specific client-side reads (see
  `components/catalog/catalog-shell.tsx` for an accepted exception: optimistic client-side
  refetch on filter change).

## Before committing

```bash
pnpm typecheck   # tsc --noEmit — must be clean
pnpm lint        # eslint — must be clean (pnpm lint:fix for autofixable issues)
pnpm build       # full production build — must succeed
```

Editor save-on-fix (`.vscode/settings.json` → `source.fixAll.eslint`) removes unused imports and
applies other autofixes automatically; it's not a substitute for running `pnpm lint` before
committing, since some rules require an explicit `--fix` pass or manual attention.

## Project-specific gotchas

These are things that look fine but are wrong, or that are easy to break without noticing:

- **The database schema lives in `supabase/schemas/*.sql`, not the migrations.** Never hand-edit a
  file in `supabase/migrations/` once it's been applied anywhere. Edit the relevant
  `supabase/schemas/*.sql` file, then run `pnpm supabase db diff -f <name>` to generate a new
  migration and `pnpm supabase db reset` to apply it locally. See `docs/SCHEMA.md` for the full
  workflow and `docs/DECISIONS.md` (ADR-011) for why.
- **New tables need explicit `GRANT`s, not just RLS policies.** RLS only filters *rows* a role can
  already see — it does not grant table access by itself. Every table file in `supabase/schemas/`
  has explicit `grant select ... to anon, authenticated` (or narrower) lines right after
  `enable row level security`. Forgetting this produces a `permission denied for table` error even
  when the RLS policy would have allowed the row.
- **Anonymous catalog reads cannot select `lists.whatsapp_phone`.** Use the explicit safe
  columns in `lib/catalog/queries.ts`. Authenticated sellers have full list access. The
  public checkout resolves the destination server-side after a valid request.
  See [chat requests](docs/CHAT-REQUESTS.md).

- **`storage.objects` RLS policies don't round-trip through `db schema declarative sync`** — it's a
  known `pg-delta` gap. If you change a policy in `supabase/schemas/12_storage_policies.sql`, you
  must also hand-edit the generated migration to match; the sync command silently won't include it.
- **Three Supabase clients, pick the right one:** `lib/supabase/client.ts` (browser, respects RLS
  as the signed-in user), `lib/supabase/server.ts` (Server Components/Actions, respects RLS via
  cookies), `lib/supabase/admin.ts` (service-role, bypasses RLS — server-only, never import from a
  Client Component). All three are parameterized with the generated `Database` type from
  `lib/supabase/types.ts` — regenerate with `pnpm db:types` after any schema change and fix the
  type errors it surfaces rather than casting them away.
- **Postgres check constraints don't survive into generated types.** `items.currency`,
  `.condition`, `.availability_status`, and `customer_items.state` etc. are enforced as literal
  unions in the database but come back as plain `string` from `lib/supabase/types.ts` (`db:types`
  can't see check constraints). Cast raw query results to the narrower domain types from
  `lib/catalog/types.ts` right at the query boundary — see `searchItems` in `lib/catalog/queries.ts`
  for the pattern — rather than threading `string` through the app.
- **Sale lifecycle lives on `customer_items`, not on `items`.** `items.availability_status` is a
  derived, trigger-maintained cache (`sync_item_availability`) — never write it directly. Payment
  and delivery status belong to a specific `customer_items` row, because the same item can be
  requested, cancelled, and sold again over time. See ADR-009 in `docs/DECISIONS.md`.
- **Prices are per-currency, never converted.** `USD` and `CRC` are separate CHECK-constrained
  values with no exchange-rate logic anywhere (ADR-002). Filters, dashboard stats, and cart totals
  all bucket by currency instead of summing across them — don't introduce an implicit conversion.
- **Every route is locale-prefixed** (`/en/...`, `/es/...`) via next-intl — there's no bare route.
  Use the typed helpers in `i18n/navigation.ts` (`Link`, `useRouter`, `usePathname`) instead of
  Next.js's own, or the locale prefix won't be applied.
- **Any authenticated Supabase user is treated as admin** (ADR-003) — there's no role table or
  email allow-list. Don't build features assuming granular permissions exist; if that changes,
  it's a deliberate migration, not an incremental patch.
- **TypeScript is aliased to a compatibility shim.** `typescript` in `package.json` resolves to
  `@typescript/typescript6` (for tooling that isn't TS7-ready yet) and `pnpm typecheck:ts6` runs
  the real TS7 native compiler (`@typescript/native`, aliased from `tsc6`) as a secondary check.
  Both should stay clean; don't "fix" a TS7-only error by loosening a type unless it's a genuine
  bug on both.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
