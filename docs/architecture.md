# Architecture

[README](../README.md) · [Features](features/README.md) · [Deploy](deploy.md) · [Design](DESIGN.md)

What the features share: how a request travels, where data lives, who may read it, and why it is built this way. What each feature does is in [its own page](features/README.md); where new code goes is in [AGENTS.md](../AGENTS.md#project-layout).

## Overview

| Concern       | Choice                                          | Notes                                                                                   |
| ------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| App           | Next.js 16, App Router, React Server Components | One app for buyers and sellers. Pages read data on the server.                          |
| Data          | Supabase: Postgres, Auth and Storage            | Access rules live in the database. Docker locally, a hosted project in production.      |
| Languages     | next-intl                                       | Every address starts with `/en` or `/es`. See [Localization](features/localization.md). |
| Interface     | Tailwind CSS 4, shadcn/ui on Base UI            | See the [design guide](DESIGN.md).                                                      |
| Forms         | React Hook Form and zod                         | The same schema checks the form and the server action.                                  |
| Browser state | zustand, only for the cart                      | Kept in the browser's storage. Everything else is in the address or the database.       |
| Hosting       | AWS through SST and OpenNext                    | See [Deploy](deploy.md).                                                                |

## How a request travels

1. [proxy.ts](../proxy.ts) runs before every page. It renews the session, sends visitors away from `/admin` and picks a language.
2. A page in `app/` calls a feature's `queries.ts` and passes the data to that feature's screen.
3. A change calls a server action in `actions.ts`. It checks the input with zod, writes, and refreshes the pages that show it.
4. Postgres decides whether the read or write is allowed. The app's own checks only decide what to show.

Three things take another path. Sign-in and photo uploads go from the browser straight to Supabase. The cart asks `/api/cart` and `/api/whatsapp`, so that a page opened before a deploy keeps working after it.

| Client                                 | Runs as                     | Used for                                                                                 |
| -------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------- |
| [server.ts](../lib/supabase/server.ts) | The visitor or the seller   | Pages and server actions                                                                 |
| [client.ts](../lib/supabase/client.ts) | The visitor or the seller   | Sign-in, sign-out and photo uploads                                                      |
| [admin.ts](../lib/supabase/admin.ts)   | The service role, no limits | Checkout only, to count requests and to read the WhatsApp number after checking the cart |

[next.config.ts](../next.config.ts) adds security headers to every answer: browsers must use https, may not guess a file's type, send other sites only our domain as the referrer, and may not show the site inside another one's frame. In production, files that come straight from S3 (`/_next/static` and `public/`) don't have them.

## Data

[supabase/schemas/](../supabase/schemas) is the source of truth: one file per table, with its access rules below it, and one per function. The names say what a file holds; their order means nothing.

```
categories ─┐
            ├─ items ──┬── item_images      photos, in order, one of them the main one
tags ── item_tags      ├── list_items ── lists          a collection and the order of its items
                       └── customer_items ── customers  every request and sale of an item
```

- **`lists`** are called collections in the interface.
- **`customer_items`** has one row for each time an item is requested or sold, with its state (`open`, `sold`, `cancelled` or `refunded`), payment, delivery and dates. An item has at most one `open` row. A sale can have no customer.
- **`items.availability_status`** follows from those rows. A trigger keeps it right, so never write it.
- **`checkout_counts`** stands apart: how often each visitor checked out this hour, under a hash of their address. Only the server reaches it.
- **Several tables at once** are saved by database functions, so that everything is stored or nothing is: `save_item`, `save_list` and `request_item`.
- **Generated types** in `lib/supabase/types.ts` come from the local database.

Photos are in the public bucket `item-images`, as `<item id>/<random name>`. [config.toml](../supabase/config.toml) sets its size and types for local use.

## Who can read what

There are visitors, who are signed out, and sellers. Every signed-in account is a seller.

| Data                          | Visitors                                             | Sellers    |
| ----------------------------- | ---------------------------------------------------- | ---------- |
| Categories and tags           | Read                                                 | Everything |
| Collections                   | Read the public ones, without the WhatsApp number    | Everything |
| Items, their photos and tags  | Read those in a public collection                    | Everything |
| Customers, requests and sales | Nothing                                              | Everything |
| Checkout counts               | Nothing                                              | Nothing    |
| Photo files                   | Open one if they know its address, but not list them | Everything |

Two layers enforce this. **Grants** say which tables and columns a role reaches; **row-level security** then says which rows. A table without grants stays closed however open its policies are, and a grant on the whole table overrides one on some columns.

A new table or function in the hosted project is open to visitors by default; in the local one it is closed. So every schema file starts with `revoke all … from anon`, and [anon-access.sql](../supabase/checks/anon-access.sql) lists what visitors may reach. It also fails if a policy lets them list photo files. `pnpm db:check` compares it with the local database, and `pnpm db:check --remote` with the hosted one.

## Change the schema

1. Edit the files in `supabase/schemas/`.
2. Run `pnpm db:generate <name>`, for example `pnpm db:generate add_shelf_code`. It writes a migration with the difference and changes nothing else.
3. Read the migration. Check two things that earlier versions of the CLI left out without a warning, and add them by hand if they are missing:
   - Changes to `storage.objects` policies, from [policies/storage.sql](../supabase/schemas/policies/storage.sql).
   - `revoke … from anon` on a new function.
4. Run `pnpm db:migrate`. It applies the migration to the local database, keeps your data and updates the generated types.
5. If visitors should reach something new, add it to `supabase/checks/anon-access.sql`. Run `pnpm db:check`.
6. Before the code that needs it is deployed, [update the hosted database](deploy.md#update-the-hosted-database).

If a migration that was never pushed turns out wrong, delete it, fix the schema files, generate it again and run `pnpm db:reset`. That erases the local database and adds the demo data again. Never edit a migration that the hosted project already has.

`supabase/seed.sql` holds the categories and tags to start with. Migrations don't include it, so a new hosted project needs it run by hand.

## Decisions

Why things are the way they are. Code comments cite the numbers, so a number is never reused; the missing ones were replaced by a later decision. Add one when a choice would surprise the next person.

### ADR-001: Every address names its language

Links are shared in chats, and should open in the language they were shared in. There is no address without a language, except to redirect. Another language needs a messages file, an entry in `i18n/routing.ts`, and an answer for the sellers' own texts (ADR-008).

### ADR-002: Dollars and colones, never converted

Sellers quote in either, and an exchange rate would make a price nobody agreed to. Filters, totals and statistics keep the two apart. A third currency means changing a check constraint and every place that lists the two.

### ADR-003: Every signed-in account is a seller

A family runs the sale, so roles would add work and protect nothing. The price is that sign-up and anonymous sign-in must stay off, in the hosted project too: any account could read every customer. [How to set that](deploy.md#seller-account-access).

### ADR-004: Photos are public

They load straight from Supabase, without a signed address for each. Anyone who has a photo's address can open it, even if its item is private. Visitors can't list the files, and the names are random, so an address can't be found by looking or guessing.

### ADR-006: The WhatsApp number belongs to the collection and stays on the server

Visitors can't read the column, and no page contains the number. Checkout returns it inside the WhatsApp link, after a request for an available item in a public collection. That keeps it from crawlers, not from someone who completes a checkout. A limit per visitor ([CART-13](features/cart.md)) slows down a script that collects numbers. It is a counter in Postgres, because AWS runs several copies of the server, and AWS WAF costs a monthly fee and only limits approximately.

### ADR-007: Photos go from the browser straight to storage

The server would limit their size and add a detour. The browser also measures them, because the catalog needs width and height to lay out its columns. The bucket enforces size and type.

### ADR-008: English text sits in columns beside the Spanish one

`name_en` and `description_en` need no joins and no extra access rules. Queries return both, and [localized.ts](../i18n/localized.ts) picks one when the page is drawn. Search uses the `simple` configuration, which doesn't cut words to a stem: English rules spoil Spanish words. It matches the start of a word instead.

### ADR-009: A sale is its own record, not a status of the item

An item can be requested, cancelled and sold to someone else. Payment and delivery belong to each of those, and the history has to stay. This is why `customer_items` exists and `items` has only a status that follows from it.

### ADR-011: The schema is written as it should be, and migrations are generated

Reading fifteen migrations in order to learn what a table looks like was too slow and too easy to get wrong. The old ones were merged into one; their history is in Git.

### ADR-012: Test access against the hosted project

The production project was created new in August 2026. Pushing to it showed that visitors could read the WhatsApp number and call `request_item`, although every local test passed, because of the defaults described [above](#who-can-read-what). A check that runs only locally can't prove this.

### ADR-015: Code is grouped by feature

A change usually touches one feature, so its screens, reads, writes, rules and tests sit together, and its page in `docs/features/` has the same name. Components don't build queries, which leaves two files per feature to read when data is wrong.

### ADR-016: One site, deployed from `main`

A preview site shared production's database, so it isolated nothing and could change real data. Local Supabase with demo data does that job. AWS stays because the app already ran there and one script deploys it.
