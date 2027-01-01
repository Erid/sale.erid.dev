# Érid Sale

A bilingual garage-sale catalog and seller dashboard. Buyers browse curated collections and send purchase requests through WhatsApp without creating an account. The seller tracks reservations, payments, and delivery in the dashboard. Payments happen outside the app.

**Tech stack:** Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres + Auth + Storage)

## Documentation

| Read                                 | To learn                                                              |
| ------------------------------------ | --------------------------------------------------------------------- |
| [Features](docs/features/README.md)  | What each feature does, rule by rule, and what no test covers         |
| [Architecture](docs/architecture.md) | How the app, its data and its access rules fit together, and why      |
| [Deploy](docs/deploy.md)             | How to release, roll back and set up production                       |
| [Design](docs/DESIGN.md)             | How the site should feel and which component to use when              |
| [AGENTS.md](AGENTS.md)               | Where new code goes and how to work on an issue, for people and tools |

## Getting started

You need Node 24 (see `.nvmrc`), pnpm through `corepack enable`, and [Docker](https://www.docker.com/) or [OrbStack](https://orbstack.dev/) running. Everything else, including the Supabase CLI, comes with the dependencies.

```sh
pnpm install
pnpm run setup
pnpm dev
```

`pnpm run setup` starts local Supabase, applies the migrations, adds three demo collections with a few sales, creates a seller and installs the browser for the tests. Run it again whenever something seems missing; it never erases data. The `run` matters, because `pnpm setup` is a command of pnpm itself.

| Open                                                   | To                                                               |
| ------------------------------------------------------ | ---------------------------------------------------------------- |
| [The shop](http://127.0.0.1:3000/en)                   | Browse the demo collections as a buyer                           |
| [The seller dashboard](http://127.0.0.1:3000/en/admin) | Sign in as `seller@example.com` with the password `local-seller` |
| [Supabase Studio](http://127.0.0.1:54323)              | Look at the local database                                       |
| [The health check](http://127.0.0.1:3000/api/health)   | See whether the app reaches the database                         |

There are no environment files to fill in. `pnpm dev`, the demo data and the browser tests read their keys from the running local Supabase, so they can't reach the hosted project.

### Commands

| Command                  | What it does                                                                     |
| ------------------------ | -------------------------------------------------------------------------------- |
| `pnpm dev`               | Starts the app, and Supabase if it isn't running. `PORT=3001 pnpm dev` moves it. |
| `pnpm fix`               | Fixes lint problems and formatting                                               |
| `pnpm check`             | Runs every check except the browser tests                                        |
| `pnpm test`              | Runs the unit tests; `pnpm test --watch` reruns them as you edit                 |
| `pnpm storybook`         | Shows the components on their own at port 6006, without a database               |
| `pnpm test:stories`      | Opens every story in light and dark, and fails on accessibility problems         |
| `pnpm e2e`               | Runs the browser tests on port 3100, also while `pnpm dev` is open               |
| `pnpm e2e --grep @smoke` | Runs only the main journeys. `pnpm e2e cart` runs one file.                      |
| `pnpm preview`           | Builds the app and serves it as in production                                    |
| `pnpm db:seed`           | Replaces the demo data and resets the demo seller's password                     |
| `pnpm db:reset`          | **Erases the local database** and starts again with the demo data                |
| `pnpm db:stop`           | Stops Supabase and keeps its data                                                |

The browser tests start `next dev`; in CI they test a finished build, which `CI=1 pnpm e2e` does on your machine. When a browser test fails, `pnpm exec playwright show-report tests/e2e/playwright-report` shows each step with screenshots.

To change the database, follow [the schema workflow](docs/architecture.md#change-the-schema).

## Seller accounts

Every signed-in Supabase user is a seller with full access, so nobody can sign up. Setup creates one for local use. For the hosted project, follow [seller account access](docs/deploy.md#seller-account-access).

## Deploy

Every push to `main` deploys to [sale.erid.dev](https://sale.erid.dev) once its checks pass. Database changes go first and by hand. See [Deploy](docs/deploy.md) for releases, rolling back and the one-time setup.

## Sharing code and reports

I built Érid Sale for personal use and to show how I work. Treat everything in this repository as public, including issues, pull requests and CI output. Use the local demo data to reproduce problems. Check screenshots, traces and logs for credentials, phone numbers and other personal details before sharing them. See the [guidelines for working in public](AGENTS.md#treat-this-repository-as-public).

## License

Copyright © 2026 Erid. [All rights reserved](LICENSE). Please ask permission before reusing the code or documentation. Third-party materials retain their own licenses.
