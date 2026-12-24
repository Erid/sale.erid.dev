# Project Review — sale.erid.dev

Findings from a full pass over the repo (deps, database, lint, types, structure) as part of
bringing the project back to a deployable state. Ranked by severity. Findings marked **[Fixed]**
were cheap and safe enough to apply directly in this pass; everything else is left for a deliberate
follow-up, per the "mechanical fixes now, big refactors later" scope for this pass.

## High severity

### Any authenticated Supabase user is treated as admin

`docs/DECISIONS.md` ADR-003 documents this as a deliberate, accepted trade-off for a single-admin
garage-sale app — but it's worth restating as a pre-deploy checklist item, not just an ADR
footnote: **do not enable public sign-ups** in Supabase Auth settings, ever. If that toggle is
flipped (accidentally, or by a future contributor who doesn't know this constraint), any random
signup gets full read/write access to `customers`, `customer_items`, and every admin mutation.
Account creation is internal. Check each hosted project’s [Auth settings](DEPLOYMENT.md#seller-account-access).

### CI and E2E coverage

CI and the local Playwright suite were added after the initial review. See [chat requests and missing E2E scenarios](CHAT-REQUESTS.md#e2e-coverage-to-add).

### New tables weren't reachable by `anon`/`authenticated` under current Supabase Postgres defaults **[Fixed]**

Every table in `supabase/schemas/*.sql` now carries an explicit `grant select ...` (and
`grant insert, update, delete ...` where appropriate) right after `enable row level security`.
Newer Supabase Postgres projects don't auto-expose new `public` tables to the Data API roles the
way older seeded projects did — RLS policies only filter _rows_ a role can already see via a
grant, they don't grant access by themselves. This was caught by actually testing the RLS matrix
against a local stack as `anon` (not just reading the policies), which surfaced `permission denied
for table` errors that a policy-only review would have missed entirely.

This project's hosted org turned out to disagree with the local stack on this exact point in the
_opposite_ direction — see "Hosted Supabase's legacy default granted `anon` far more than intended"
below for the fuller story and the fix that accounts for both.

### `list-editor.tsx` create-list flow never set `whatsapp_phone`, which is `NOT NULL` **[Fixed]**

`components/admin/list-editor.tsx`'s `onSubmit` built the initial `insert()` payload without
`whatsapp_phone` at all, relying entirely on a follow-up `PUT /api/admin/lists/[id]/phone` call
after the list already existed. Since the column is `NOT NULL` with no default, every "create new
list" submission would have failed outright with a Postgres constraint violation the moment this
was exercised for real (it was invisible with an untyped Supabase client — see the next finding).
Fixed by including `whatsapp_phone` in the initial insert. The editor uses the authenticated phone endpoint. The current schema also grants authenticated sellers full list access.

### Hosted Supabase's legacy default granted `anon` far more than intended — including the phone number **[Fixed]**

`supabase/schemas/*.sql` was authored and validated entirely against the local Supabase CLI stack,
which (per the comment removed from these files) grants `anon`/`authenticated` nothing on a new
table until told to — matching Supabase's documented new cloud default. But this project's actual
hosted organization was created before that transition, so it still runs the _legacy_ default:
every new `public`-schema table and function gets `anon`/`authenticated` fully granted
(`select`/`insert`/`update`/`delete`/`truncate`/... on tables, `execute` on functions)
automatically. Every schema file's `grant select on <table> to anon` only ever _added_ the intended
access; it never revoked the excess, so `anon` silently kept undocumented write privileges on every
table. Nothing about this was visible in local testing — the local stack simply doesn't apply this
default — so it took inspecting `pg_class.relacl` and `pg_proc.proacl` on the real pushed project to
find it. Two concrete consequences of this one root cause, both fixed by adding an explicit
`revoke all ... from anon` (or `revoke execute ... from anon` for functions) before every intended
grant, in both the schema files and the squashed migration:

1. **`request_item` was directly executable by `anon`.** `01_functions.sql` revoked `EXECUTE` on
   `public` and granted only `authenticated` — correct in principle, but hosted Supabase's legacy
   default grants `EXECUTE` to `anon` _explicitly_, a separate ACL entry the `public`-targeted
   revoke never touches. Verify with `has_function_privilege('anon', 'public.request_item(...)',
'EXECUTE')`.
2. **`anon` could read `lists.whatsapp_phone`.** The column-level grants in `07_lists.sql` (`grant
select (id, name, ...) on public.lists to anon`, deliberately excluding `whatsapp_phone`) were
   correct in isolation, but the same legacy default had also given `anon` a _table-level_ `SELECT`
   grant — and a table-level grant silently overrides column-level restrictions in Postgres. The
   `revoke select on public.lists from anon` this file already had was too narrow: it only revoked
   the `SELECT` privilege, leaving `anon`'s other default privileges (`insert`/`update`/`delete`/...)
   in place, and — because it predated the discovery of the underlying cause — nobody had reason to
   suspect a table-level grant was the actual leak until testing against the real project.
   Column-level grants only actually govern access once every conflicting table-level grant is gone.
   Verify with `has_column_privilege('anon', 'public.lists', 'whatsapp_phone', 'SELECT')` — must be
   `false` — after any future grant change on this table.

Every schema file now documents this discrepancy and does the defensive `revoke all ... from anon`
first, regardless of which platform's default happens to apply, so this can't silently regress on
either a fresh local reset or a future hosted project with the opposite default. See ADR-012 in
`docs/DECISIONS.md`.

## Medium severity

### Supabase queries were completely untyped **[Fixed]**

`lib/supabase/types.ts` was referenced by the `db:types` script and `.prettierignore` but had
never actually been generated, and none of the three Supabase clients (`client.ts`, `server.ts`,
`admin.ts`) were parameterized with a `Database` generic. Every `.from("table")` call returned
`any`, silently. This is exactly how the `whatsapp_phone` bug above went unnoticed — a typed client
would have flagged the missing required field at the call site. Fixed: types are now generated
from the local stack (`pnpm db:types`) and all three clients are parameterized. Regenerate types
after every schema change and treat the resulting type errors as real bugs, not friction — see the
worked example in `lib/catalog/queries.ts::searchItems` for how to reconcile Postgres check
constraints (narrower unions) against the wider `string` types `db:types` generates for them.

### `components.json` hooks alias pointed at a directory that doesn't exist **[Fixed]**

`"hooks": "@/hooks"` in `components.json`, but hooks actually live in `lib/hooks/`
(`lib/hooks/use-swipe.ts`). Running `shadcn add` for any component that scaffolds a hook would
have created a new, wrong `hooks/` directory at the repo root instead of adding to the existing
one. Fixed to `"@/lib/hooks"`.

### `getRelatedItems` computed a `tagIds` value it never used **[Fixed]**

`lib/catalog/queries.ts::getRelatedItems` had a leftover `const tagIds = item.tags.map(...)` from
an earlier version of the scoring logic — the actual "1 pt per shared tag" scoring further down the
function recomputes shared tags a different way (`item.tags.some(...)` after fetching candidate
tags), so `tagIds` was fully dead. Removed; the function's real behavior is unchanged.

### `docs/PROJECT.md` had drifted from the schema

The `customer_items.state` enum was documented as `open` / `cancelled` / `sold`, missing
`refunded` (added by ADR-009/ADR-014's `refunded_at` column). The RLS table was also missing the
`customers` / `customer_items` rows entirely, and the storage URL example hardcoded the (now
paused) remote project's hostname. All fixed to match the current schema; see `docs/SCHEMA.md` for
where the schema itself now lives (it's no longer duplicated by hand in `docs/PROJECT.md`).

### Large files that should be split in a follow-up

Not touched in this pass (see the "How much should I actually change" decision above) — listed
here so the next pass has a concrete starting point, largest first:

| File                                                  | Lines | Likely split                                                                                             |
| ----------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------- |
| `lib/admin/queries.ts`                                | 704   | Separate `getAdminItems`/enrichment from dashboard-stats and customer/sales queries                      |
| `components/admin/item-form.tsx`                      | 680   | Extract the tags/lists multi-select sections and the images section into sub-components                  |
| `components/catalog/filter-pills.tsx`                 | 612   | Split per-filter-type pill renderers into their own files                                                |
| `app/[locale]/admin/(protected)/dashboard-client.tsx` | 543   | Extract `FollowUpRow` (already a separate function in-file) and stat-card sections into their own files  |
| `components/admin/list-editor.tsx`                    | 516   | Extract the drag-and-drop item picker into its own component                                             |
| `components/catalog/admin-item-panel.tsx`             | 490   | Extract the request/lifecycle-action dialogs                                                             |
| `components/admin/items-table.tsx`                    | 430   | Extract the row action menu                                                                              |
| `lib/catalog/queries.ts`                              | 427   | Borderline — mostly fine as one cohesive "public catalog reads" module; revisit only if it keeps growing |

See `AGENTS.md` for the general size-cap guidance to apply when doing these splits.

## Low severity / notes

- **Env vars are read with non-null assertions (`process.env.X!`) throughout**, so a missing
  variable fails with a generic runtime error deep in a Supabase client constructor rather than a
  clear startup-time message. A small `lib/env.ts` with Zod validation, imported once at startup,
  would turn "app is broken in production" into "container fails to start with a readable error."
  Worth doing before a real deploy, not urgent for local dev.
- **`app/twitter-image.tsx` is not a stub** — despite being a single line
  (`export { default, alt, size, contentType } from "./opengraph-image"`), this is the correct,
  intentional Next.js pattern for reusing one generated image for both Open Graph and Twitter
  cards. No action needed; noting this here because an earlier pass over the repo had flagged it as
  a likely stub without checking `opengraph-image.tsx` first.
- **No rate limiting on `/api/whatsapp` or `/api/admin/items/import`.** Low risk given the private,
  low-traffic nature of the app, but worth a note if this ever gets meaningfully more public
  traffic — both are unauthenticated-reachable-by-design (`/api/whatsapp`) or admin-only
  (`import`) but neither throttles repeated requests.
- **`get_advisors` still flags `sync_item_availability()` as directly executable by `anon`/
  `authenticated`.** Confirmed via `set role anon; select public.sync_item_availability();` that
  calling it directly errors with `trigger functions can only be called as triggers` — Postgres
  itself blocks this regardless of the `EXECUTE` grant, so it's not actually exploitable.
  Deliberately left as-is rather than revoking `EXECUTE` on it too: trigger execution shouldn't
  need the invoking role to hold `EXECUTE`, but that assumption wasn't verified against a real
  insert/update on `customer_items` in this pass, and the risk of a silent regression in the
  availability-sync trigger outweighs closing a cosmetic advisor warning. Revisit if it's ever
  worth the verification cycle.
