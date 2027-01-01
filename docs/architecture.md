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
2. A page in `app/` calls a feature's `queries.ts` and passes the data to that feature's screen. Buyers' pages are in `app/[locale]/(shop)/` and sellers' in `app/[locale]/admin/`, each with its own layout, error page and not-found page.
3. A change calls a server action in `actions.ts`. It checks the input with zod, writes, and refreshes the pages that show it.
4. Postgres decides whether the read or write is allowed. The app's own checks only decide what to show.

Three things take another path. Sign-in and photo uploads go from the browser straight to Supabase. The cart asks `/api/cart` and `/api/whatsapp`, so that a page opened before a deploy keeps working after it.

| Client                                 | Runs as                                          | Used for                                                                                 |
| -------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [server.ts](../lib/supabase/server.ts) | The visitor or the seller                        | Pages and server actions                                                                 |
| [client.ts](../lib/supabase/client.ts) | The visitor or the seller                        | Sign-in, sign-out and photo uploads                                                      |
| [admin.ts](../lib/supabase/admin.ts)   | The service role, which skips row-level security | Checkout only, to count requests and to read the WhatsApp number after checking the cart |

[next.config.ts](../next.config.ts) adds security headers to every answer: browsers must use https, may not guess a file's type, send other sites only our domain as the referrer, and may not show the site inside another one's frame. In production, files that come straight from S3 (`/_next/static` and `public/`) don't have them.

## Data

[supabase/schemas/](../supabase/schemas) is the source of truth: files named after what they hold, in any order.

| Folder                                      | Holds                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| [tables/](../supabase/schemas/tables)       | One file per table, with its constraints, indexes, triggers, grants and policies |
| [functions/](../supabase/schemas/functions) | One file per function, with who may call it                                      |
| [policies/](../supabase/schemas/policies)   | Rules that are clearer together: what visitors read of an item, and photo files  |
| [grants/](../supabase/schemas/grants)       | Grants on many tables at once, for `service_role`                                |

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
- **Generated types** in `lib/supabase/types.ts` come from the local database. [database.ts](../lib/supabase/database.ts) narrows the columns that allow only a few values, and the types in [domain.ts](../lib/domain.ts) derive from it.

Photos are in the public bucket `item-images`, as `<item id>/<random name>`. [config.toml](../supabase/config.toml) sets its size and types for local use.

## Who can read what

Postgres decides, by the role a request runs as. Supabase creates the roles; the grants and policies in [supabase/schemas/](../supabase/schemas) say what each may do.

| Who               | Role            | How a request gets it                                                                                                                                            |
| ----------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitor           | `anon`          | It carries the publishable key and no session.                                                                                                                   |
| Seller            | `authenticated` | It also carries a valid session. Every account is a seller, so sign-up and anonymous sign-in stay off ([ADR-003](#adr-003-every-signed-in-account-is-a-seller)). |
| Trusted operation | `service_role`  | Our server uses the secret key, through [admin.ts](../lib/supabase/admin.ts).                                                                                    |

Running on the server doesn't make a request trusted. Pages and actions use [server.ts](../lib/supabase/server.ts), which passes on the caller's session, so the seller's dashboard runs as `authenticated`. So does [client.ts](../lib/supabase/client.ts) in a seller's browser.

Two layers apply. **Grants** say which tables, columns and functions a role reaches; **row-level security** then says which rows. A table without grants stays closed however open its policies are. `service_role` skips row-level security, but needs the grants.

### Tables and photos

"Everything" means read, add, change and delete. The links lead to the rules.

| Data                                                                                                                                                                  | Visitor                                                                                | Seller     | Trusted operation |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------- | ----------------- |
| [Categories](../supabase/schemas/tables/categories.sql) and [tags](../supabase/schemas/tables/tags.sql)                                                               | Read                                                                                   | Everything | Everything        |
| [Collections](../supabase/schemas/tables/lists.sql)                                                                                                                   | Read the public ones, without the WhatsApp number                                      | Everything | Everything        |
| [Which items a collection has](../supabase/schemas/tables/list_items.sql)                                                                                             | Read for public collections                                                            | Everything | Everything        |
| [Items](../supabase/schemas/tables/items.sql), their [photo details](../supabase/schemas/tables/item_images.sql) and [tags](../supabase/schemas/tables/item_tags.sql) | Read those [in a public collection](../supabase/schemas/policies/item_public_read.sql) | Everything | Everything        |
| [Customers](../supabase/schemas/tables/customers.sql), and [requests and sales](../supabase/schemas/tables/customer_items.sql)                                        | Nothing                                                                                | Everything | Everything        |
| [Checkout counts](../supabase/schemas/tables/checkout_counts.sql)                                                                                                     | Nothing                                                                                | Nothing    | Everything        |
| [Photo files](../supabase/schemas/policies/storage.sql)                                                                                                               | Open one if they know its address, but not list them                                   | Everything | Everything        |

The last column is what the role may do. The app uses it only for checkout; the demo data and the browser tests use it too. Its grants are in [service_access.sql](../supabase/schemas/grants/service_access.sql), except the one for checkout counts.

### Functions

| Function                                                               | Visitor | Seller | Trusted operation      | The app calls it for                       |
| ---------------------------------------------------------------------- | ------- | ------ | ---------------------- | ------------------------------------------ |
| [search_items](../supabase/schemas/functions/search_items.sql)         | Yes     | Yes    | Yes, but unused        | The catalog, related items and the sitemap |
| [save_item](../supabase/schemas/functions/save_item.sql)               | No      | Yes    | By default, but unused | Saving an item                             |
| [save_list](../supabase/schemas/functions/save_list.sql)               | No      | Yes    | By default, but unused | Saving a collection                        |
| [request_item](../supabase/schemas/functions/request_item.sql)         | No      | Yes    | By default, but unused | A request from a new customer              |
| [dashboard_totals](../supabase/schemas/functions/dashboard_totals.sql) | No      | Yes    | By default, but unused | The dashboard                              |
| [count_checkout](../supabase/schemas/functions/count_checkout.sql)     | No      | No     | Yes                    | Checkout                                   |

- **`PUBLIC` means every role.** Postgres lets it execute each new function, so a function that isn't for visitors revokes that as well as `anon`. `search_items` keeps it.
- **"By default"** is a grant from Supabase that our files neither give nor revoke. It depends on [the database](#default-access). No check covers it.
- **Permissions inside a function** are the caller's, so row-level security still applies. `search_items` also checks that the collection is public, because a seller may read private ones.
- **Trigger functions** are not in the table because nobody can call them: Postgres runs [set_updated_at](../supabase/schemas/functions/set_updated_at.sql) and [sync_item_availability](../supabase/schemas/functions/sync_item_availability.sql) when a row changes. The second runs as its owner, so an item's status is right whoever changed the sale.

### Three rules to follow through the code

**A collection hides its number.** In [lists.sql](../supabase/schemas/tables/lists.sql), `anon` gets a grant on each column except `whatsapp_phone`. Then the policy `lists_anon_read_public` leaves only rows with `is_public`. A policy can't hide a column, and a grant on the whole table would override the one on columns, so never add one.

**Checkout is the exception that reads it.** `POST /api/whatsapp` calls `prepareCheckout` in [queries.ts](../features/cart/queries.ts):

1. If CloudFront sent the visitor's address, `count_checkout` counts the request as `service_role`. Over the limit, it stops here ([CART-13](features/cart.md)). Without an address, as in local development, nothing is counted.
2. It checks the items as the caller, and only in a public collection.
3. If at least one is available, it reads that public collection's number as `service_role`. Otherwise it never looks it up.

**A photo has two doors.** Opening a file by its address asks no policy, because the bucket is public ([config.toml](../supabase/config.toml), and a setting in the hosted project). Listing, adding, replacing and deleting files go through the policies in [storage.sql](../supabase/schemas/policies/storage.sql), and visitors have none ([ADR-004](#adr-004-photos-are-public)).

### Default access

A new local database opens each new table and function to all three roles. The hosted project does so at least for visitors and sellers. A local database created before the move to version 3 of the CLI, in December 2026, may still keep new tables closed until `pnpm db:reset` builds it again, which erases its data.

So don't rely on a default. Every table file starts its grants with `revoke all … from anon`, and a function that isn't for visitors has `revoke all … from public, anon`. [anon-access.sql](../supabase/checks/anon-access.sql) lists what visitors may reach, and also fails if a policy lets them list photo files. `pnpm db:check` compares it with the local database, and `pnpm db:check --remote` with the hosted one. Only the second proves what visitors can reach on the site ([ADR-012](#adr-012-test-access-against-the-hosted-project)). Neither checks the other two roles.

## Change the schema

1. Edit the files in `supabase/schemas/`.
2. Run `pnpm db:generate <name>`, for example `pnpm db:generate add_shelf_code`. It writes a migration with the difference and changes nothing else.
3. Read the migration. Check two things that earlier versions of the CLI left out without a warning, and add them by hand if they are missing:
   - Changes to `storage.objects` policies, from [policies/storage.sql](../supabase/schemas/policies/storage.sql).
   - `revoke … from anon` on a new function.
4. Run `pnpm db:migrate`. It applies the migration to the local database, keeps your data and updates the generated types. If a check constraint limits a column to a few values, list them in `lib/domain.ts` and name the column in `FIXED_VALUES` in `lib/supabase/database.ts`. `pnpm test` fails if the two disagree.
5. If visitors should reach something new, add it to `supabase/checks/anon-access.sql`. Run `pnpm db:check`.
6. Before the code that needs it is deployed, [update the hosted database](deploy.md#update-the-hosted-database).

If a migration that was never pushed turns out wrong, delete it, fix the schema files, generate it again and run `pnpm db:reset`. That erases the local database and adds the demo data again. Never edit a migration that the hosted project already has.

`supabase/seed.sql` holds the categories and tags to start with. Migrations don't include it, so a new hosted project needs it run by hand.

## Decisions

Why things are the way they are. Code comments cite the numbers, so a number is never reused; the missing ones were replaced by a later decision. Add one when a choice would surprise the next person.

### ADR-001: Every address names its language

Links are shared in chats, and should open in the language they were shared in. There is no address without a language, except to redirect. Another language needs a messages file, an entry in `i18n/routing.ts`, and an answer for the sellers' own texts (ADR-008).

### ADR-002: Dollars and colones, never converted

Sellers quote in either, and an exchange rate would make a price nobody agreed to. Prices, totals and statistics keep the two apart. The one exception is the price filter in the shop: most buyers have one budget, so it compares both currencies at an approximate [reference rate](deploy.md#exchange-rate) that it shows, and never displays a converted price as an item's own. A third currency means changing a check constraint and every place that lists the two.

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

The production project was created new in August 2026. Pushing to it showed that visitors could read the WhatsApp number and call `request_item`, although every local test passed, because of the [default access](#default-access) there, which the local database didn't have then. A check that runs only locally can't prove this.

### ADR-015: Code is grouped by feature

A change usually touches one feature, so its screens, reads, writes, rules and tests sit together, and its page in `docs/features/` has the same name. Components don't build queries, which leaves two files per feature to read when data is wrong.

### ADR-016: One site, deployed from `main`

A preview site shared production's database, so it isolated nothing and could change real data. Local Supabase with demo data does that job. AWS stays because the app already ran there and one script deploys it.
