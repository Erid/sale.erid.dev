# Érid Sale

A bilingual garage-sale catalog and seller dashboard. Buyers browse curated collections and send purchase requests through WhatsApp without creating an account. The seller tracks reservations, payments, and delivery in the dashboard. Payments happen outside the app.

**Tech stack:** Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres + Auth + Storage)

## Architecture

- **Catalog and checkout.** Buyers can browse in English or Spanish, save items to a cart, and send a WhatsApp request. Prices and totals stay in their original currencies (USD or CRC).
- **Sales lifecycle.** Postgres keeps customer requests and sales in `customer_items`. A trigger derives the availability shown in the catalog, and an atomic database function saves an item together with its tags and photo metadata.
- **Data access.** Postgres row-level security governs catalog and seller access. Column grants keep seller contact numbers out of anonymous catalog reads. The checkout endpoint resolves the relevant contact server-side and returns a WhatsApp link containing the number after a valid guest request. See [chat requests and planned seller workflows](docs/CHAT-REQUESTS.md).

See the [architecture decisions](docs/DECISIONS.md) and [database schema](docs/SCHEMA.md) for the design trade-offs.

---

## Getting Started

### Prerequisites

- Node 24+ (see `.nvmrc`)
- pnpm 11+ (see `packageManager` in `package.json`; run via `corepack`, no global install needed)
- [Supabase CLI](https://supabase.com/docs/guides/cli) — available as `pnpm exec supabase` via the `supabase` devDependency, no separate install needed
- [Docker](https://www.docker.com/) or [OrbStack](https://orbstack.dev/) — required to run the local Supabase stack

### 1. Install dependencies

```bash
corepack enable
pnpm install
```

### 2. Run locally

With Docker or OrbStack running, use these commands from the repository root.

```sh
pnpm db:start
pnpm seed:local  # optional, creates the eight-item demo collection
pnpm dev
```

Visit the [catalog](http://127.0.0.1:3000/en), [demo collection](http://127.0.0.1:3000/en/l/demo), or [local Supabase Studio](http://127.0.0.1:54323). Create a seller in Studio under **Authentication → Users → Add user**, then [sign in](http://127.0.0.1:3000/en/admin/login).

The optional seed downloads sample photos from [Lorem Picsum](https://picsum.photos/). Demo checkout uses a fictional phone number.

| Task | Package script |
| --- | --- |
| Develop with hot reload | `pnpm dev` (or `pnpm dev:local`) |
| Build and serve a production preview | `pnpm preview` |
| Recreate the local database from migrations and reference seed data | `pnpm db:reset` |
| Restore demo listings after a reset | `pnpm seed:local` |
| Stop Supabase and retain its data | `pnpm db:stop` |

Use Ctrl+C in the app terminal to stop dev or preview. Both default to port 3000. To use a second port, run `PORT=3001 pnpm dev:local`. Stop a running production preview before rebuilding it.

All local commands use this repository’s Supabase configuration. Older `SUPABASE_WORKDIR` exports are ignored. The Docker project identifier retains its original preview name to preserve existing local data. The local app commands read keys from the running local stack. They work with a hosted `.env.local` present. The local demo seed uses a fictional contact number unless you explicitly supply `WHATSAPP_PHONE` in the shell.

**Resetting erases local accounts, listings, and sales.** Run `pnpm db:reset` with the stack running, then optionally run `pnpm seed:local` and recreate your seller in Studio.

### Using a configured Supabase project

For development against a specific project, copy `.env.local.example` to `.env.local` if you do not already have one. Run `pnpm dev:configured` for hot reload, or `pnpm build` followed by `pnpm start` for a production build.

Edit `.env.local` and fill in:

| Variable                               | Where to get it                                                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Local: printed by `pnpm supabase start`. Production: your project's API URL.                                              |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Local: printed by `pnpm supabase start`. Production: Dashboard → Settings → API Keys.                                     |
| `NEXT_PUBLIC_SITE_URL`                 | Local site origin (e.g. `http://localhost:3000`) or the public deployment origin. |
| `SUPABASE_SERVICE_ROLE_KEY`            | Local: printed by `pnpm supabase start`. Production: Dashboard → Settings → API Keys.                                     |
| `WHATSAPP_PHONE`           | Server-only contact number with country code, required only for the demo seed                                                       |

## Database

The database schema is declared in `supabase/schemas/` (source of truth) — see [docs/SCHEMA.md](docs/SCHEMA.md) for how to read it. Migrations under `supabase/migrations/` are generated from the schema files; never hand-edit a migration once it has been applied.

Start the local stack:

```bash
pnpm supabase start
```

Day-to-day workflow when the schema changes:

```bash
# 1. Edit the relevant file(s) in supabase/schemas/
# 2. Generate a migration by diffing against the current local database
pnpm exec supabase db schema declarative sync --schema public,storage
# 3. Apply it locally and confirm it's what you expect
pnpm supabase db reset
# 4. Regenerate types
pnpm db:types
```

To link the CLI to a remote project and push:

```bash
pnpm supabase link --project-ref <project-ref>
pnpm db:push
```

To regenerate TypeScript types from the local schema:

```bash
pnpm db:types
```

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
  PROJECT.md          # Canonical spec and data model
  PROGRESS.md         # Phase checklist
  DECISIONS.md        # Architecture decision records
proxy.ts              # next-intl + Supabase auth proxy (Next.js 16)
```

---

## Health Check

Once the dev server is running:

```
GET http://localhost:3000/api/health
```

An anonymous request should return `ok: true` and `hasUser: false`.

---

## Progress

See the [implementation history](docs/PROGRESS.md) for the milestones behind the catalog and seller dashboard.

---

## Admin Setup

The admin panel is accessible at `/en/admin` (or `/es/admin`). Authentication uses Supabase Auth email + password.

### Bootstrap the first admin user

**Local:** open the Supabase Studio printed by `pnpm supabase start` (typically `http://127.0.0.1:54323`) → Authentication → Users → **Add user** → **Create new user**.

**Production:** open your project's [Supabase Dashboard](https://supabase.com/dashboard) → Authentication → Users → **Add user** → **Create new user**.

Then:

1. Enter the email and a secure password. Click **Create user**.
2. Navigate to `/en/admin/login` in the browser, sign in with those credentials.

Every authenticated Supabase user has seller access (ADR-003). Disable public signup and anonymous sign-ins in the hosted Supabase project before exposing a deployment. Follow the [seller account setup](docs/DEPLOYMENT.md#seller-account-access).

### Browser tests

Start local Supabase, run `pnpm exec playwright install chromium`, then `pnpm test:e2e`.
The suite uses temporary local accounts and listings and starts Next.js on port 3100.
See [the public release plan](docs/PUBLIC-RELEASE.md) for the publication checklist.

## License

[MIT](LICENSE)

## AWS deployment

See [the SST deployment guide](docs/DEPLOYMENT.md) for local adapter builds, stage secrets, hosted previews, Cloudflare DNS, and production setup.

`pnpm build:aws:local` checks the AWS adapter against local Supabase.
`pnpm run deploy --stage preview` deploys using the selected AWS profile and the preview stage’s hosted Supabase secrets.
