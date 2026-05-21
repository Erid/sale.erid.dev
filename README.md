# sell.erid.dev — Garage Sale Marketplace

A private Pinterest-style garage sale catalog. Friends browse items and send purchase requests via WhatsApp. No accounts, no payment processing.

**Tech stack:** Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres + Auth + Storage)

---

## Getting Started

### Prerequisites

- Node 24+ (see `.nvmrc`)
- npm 11+
- [Supabase CLI](https://supabase.com/docs/guides/cli) (for local migrations)

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and fill in:

| Variable                               | Where to get it                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Already set (`https://vdodkiqzyhsjxnoiogff.supabase.co`)                                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Already set                                                                                                               |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Already set (legacy, used by CLI)                                                                                         |
| `SUPABASE_SERVICE_ROLE_KEY`            | [Supabase Dashboard → Settings → API Keys](https://supabase.com/dashboard/project/vdodkiqzyhsjxnoiogff/settings/api-keys) |
| `NEXT_PUBLIC_WHATSAPP_PHONE`           | Your WhatsApp number with country code, no `+` (e.g. `50688887777`)                                                       |

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/en` or `/es` based on your browser language.

---

## Database

Migrations are in `supabase/migrations/`. The remote database (`vdodkiqzyhsjxnoiogff`) already has all migrations applied from Phase 1.

To link the CLI to the remote project:

```bash
supabase link --project-ref vdodkiqzyhsjxnoiogff
```

To push local migration changes:

```bash
npm run db:push
# or
supabase db push
```

To regenerate TypeScript types from the live schema:

```bash
npm run db:types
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
  migrations/         # SQL migrations (0001–0004 applied)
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

1. Open the [Supabase Dashboard → Authentication → Users](https://supabase.com/dashboard/project/vdodkiqzyhsjxnoiogff/auth/users).
2. Click **Add user** → **Create new user**.
3. Enter the email and a secure password. Click **Create user**.
4. Navigate to `/en/admin/login` in the browser, sign in with those credentials.

Only authenticated Supabase users can access the admin (ADR-003). Do not enable public sign-ups in the Supabase Auth settings.
