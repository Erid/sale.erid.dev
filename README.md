# sell.erid.dev — Garage Sale Marketplace

A private Pinterest-style garage sale catalog. Friends browse items and send purchase requests via WhatsApp. No accounts, no payment processing.

**Tech stack:** Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres + Auth + Storage)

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

### 2. Set up environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and fill in:

| Variable                               | Where to get it                                                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Local: printed by `pnpm supabase start`. Production: your project's API URL.                                              |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Local: printed by `pnpm supabase start`. Production: Dashboard → Settings → API Keys.                                     |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Local: printed by `pnpm supabase start` (legacy JWT, used by some CLI flows). Production: Dashboard → Settings → API Keys. |
| `SUPABASE_SERVICE_ROLE_KEY`            | Local: printed by `pnpm supabase start`. Production: Dashboard → Settings → API Keys.                                     |
| `NEXT_PUBLIC_WHATSAPP_PHONE`           | Your WhatsApp number with country code, no `+` (e.g. `50688887777`)                                                       |

### 3. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/en` or `/es` based on your browser language.

---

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
pnpm supabase db diff -f <short_description>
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
    page.tsx          # Placeholder landing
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

Should return `{ "ok": true, "hasUser": false }`.

---

## Progress

See [docs/PROGRESS.md](docs/PROGRESS.md) for the full phase checklist.

Current status: **Phase 4 complete** (admin section with full item/list CRUD).

---

## Admin Setup

The admin panel is accessible at `/en/admin` (or `/es/admin`). Authentication uses Supabase Auth email + password.

### Bootstrap the first admin user

**Local:** open the Supabase Studio printed by `pnpm supabase start` (typically `http://127.0.0.1:54323`) → Authentication → Users → **Add user** → **Create new user**.

**Production:** open your project's [Supabase Dashboard](https://supabase.com/dashboard) → Authentication → Users → **Add user** → **Create new user**.

Then:

1. Enter the email and a secure password. Click **Create user**.
2. Navigate to `/en/admin/login` in the browser, sign in with those credentials.

Only authenticated Supabase users can access the admin (ADR-003). Do not enable public sign-ups in the Supabase Auth settings.
