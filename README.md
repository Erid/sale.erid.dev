# Érid Sale

A bilingual garage-sale catalog and seller dashboard. Buyers browse curated collections and send purchase requests through WhatsApp without creating an account. The seller tracks reservations, payments, and delivery in the dashboard. Payments happen outside the app.

**Tech stack:** Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres + Auth + Storage)

## Architecture

- **Catalog and checkout.** Buyers can browse in English or Spanish, save items to a cart, and send a WhatsApp request. Prices and totals stay in their original currencies (USD or CRC).
- **Sales lifecycle.** Postgres keeps customer requests and sales in `customer_items`. A trigger derives the availability shown in the catalog, and an atomic database function saves an item together with its tags and photo metadata.
- **Data access.** Postgres row-level security governs catalog and seller access. Column grants keep seller contact numbers out of anonymous catalog reads. The checkout endpoint resolves the relevant contact server-side and returns a WhatsApp link containing the number after a valid guest request. See [chat requests and planned seller workflows](docs/CHAT-REQUESTS.md).

See [what each feature does](docs/features/README.md), the [architecture decisions](docs/DECISIONS.md) and [database schema](docs/SCHEMA.md) for the design trade-offs.

---

## Getting started

You need Node 24 (see `.nvmrc`), pnpm through `corepack enable`, and [Docker](https://www.docker.com/) or [OrbStack](https://orbstack.dev/) running. Everything else, including the Supabase CLI, comes with the dependencies.

```sh
pnpm install
pnpm run setup
pnpm dev
```

`pnpm run setup` starts local Supabase, applies the migrations, adds a demo collection with a few sales, creates a seller and installs the browser for the tests. Run it again whenever something seems missing; it never erases data. The `run` matters, because `pnpm setup` is a command of pnpm itself.

| Open                                                   | To                                                               |
| ------------------------------------------------------ | ---------------------------------------------------------------- |
| [The demo collection](http://127.0.0.1:3000/en/l/demo) | Browse as a buyer                                                |
| [The seller dashboard](http://127.0.0.1:3000/en/admin) | Sign in as `seller@example.com` with the password `local-seller` |
| [Supabase Studio](http://127.0.0.1:54323)              | Look at the local database                                       |
| [The health check](http://127.0.0.1:3000/api/health)   | See whether the app reaches the database                         |

There are no environment files to fill in. `pnpm dev`, the demo data and the browser tests read their keys from the running local Supabase, so they can't reach the hosted project.

### Commands

| Command                  | What it does                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------ |
| `pnpm dev`               | Starts the app, and Supabase if it isn't running. `PORT=3001 pnpm dev` moves it.     |
| `pnpm fix`               | Fixes lint problems and formatting, and updates the tests listed in the feature docs |
| `pnpm check`             | Runs every check except the browser tests                                            |
| `pnpm test`              | Runs the unit tests; `pnpm test --watch` reruns them as you edit                     |
| `pnpm storybook`         | Shows the components on their own at port 6006, without a database                   |
| `pnpm test:stories`      | Opens every story in light and dark, and fails on accessibility problems             |
| `pnpm e2e`               | Runs the browser tests on port 3100, also while `pnpm dev` is open                   |
| `pnpm e2e --grep @smoke` | Runs only the main journeys. `pnpm e2e cart` runs one file.                          |
| `pnpm preview`           | Builds the app and serves it as in production                                        |
| `pnpm db:seed`           | Replaces the demo collection with a fresh one                                        |
| `pnpm db:reset`          | **Erases the local database** and starts again with the demo data                    |
| `pnpm db:stop`           | Stops Supabase and keeps its data                                                    |

When a browser test fails, `pnpm exec playwright show-report tests/e2e/playwright-report` shows each step with screenshots.

To change the database, follow [the schema workflow](docs/SCHEMA.md#change-the-schema).

---

## Project Structure

```
app/
  [locale]/          # Next.js locale-prefixed routes (en/es)
    layout.tsx        # NextIntlClientProvider + nav header
    page.tsx          # Catalog home
  api/health/         # Supabase connectivity check
components/
  ui/                 # shadcn/ui primitives
  locale-switcher.tsx # EN/ES toggle
i18n/
  routing.ts          # next-intl routing config
  request.ts          # next-intl server config
  navigation.ts       # typed navigation helpers
lib/
  supabase/
    client.ts         # Browser Supabase client
    server.ts         # Server Supabase client (cookies)
    admin.ts          # Service-role client (server-only)
messages/
  en.json             # English translations
  es.json             # Spanish translations
supabase/
  schemas/            # Declarative schema, source of truth (one file per table + its RLS policies)
  migrations/         # Generated migrations (do not hand-edit once applied)
docs/
  features/           # What each feature does: rules, code, tests, history
  PROJECT.md          # Data model reference
  PROGRESS.md         # Phase checklist
  DECISIONS.md        # Architecture decision records
proxy.ts              # next-intl + Supabase auth proxy (Next.js 16)
```

---

## Progress

See the [implementation history](docs/PROGRESS.md) for the milestones behind the catalog and seller dashboard.

---

## Seller accounts

Every signed-in Supabase user is a seller with full access (ADR-003), so nobody can sign up. Setup creates one for local use. For the hosted project, follow [seller account access](docs/DEPLOYMENT.md#seller-account-access).

## License

[MIT](LICENSE)

## AWS deployment

See [the SST deployment guide](docs/DEPLOYMENT.md) for local adapter builds, stage secrets, hosted previews, Cloudflare DNS, and production setup.

`pnpm build:aws` checks the AWS adapter against local Supabase.
`pnpm run deploy --stage preview` deploys using the selected AWS profile and the preview stage’s hosted Supabase secrets.
