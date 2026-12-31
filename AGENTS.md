# Working on Érid Sale

A bilingual garage-sale catalog with a seller dashboard: Next.js 16, Supabase, next-intl, deployed to AWS with SST.

Start with README.md for setup, `docs/features/README.md` for what each feature does and `docs/architecture.md` for how it fits together and why. Check the working tree before editing.

## Treat this repository as public

Assume anyone can read the Git history, issues, pull requests, Actions logs and test reports.

- Use invented buyer and seller details in examples, fixtures, screenshots and traces. Check attachments before sharing them.
- Keep production credentials in the stores described in [Deploy](docs/deploy.md). Never put secrets in `NEXT_PUBLIC_*`, print the environment or paste raw logs into an issue or PR.
- Before committing, check the staged diff and new files for credentials and personal data. Before uploading a CI artifact, check what it contains. Run PR checks with local services and keep production credentials confined to the deploy job.
- If you find an exposed secret, tell the owner privately where it appeared without repeating its value. Revoke or rotate it first, then clean up the exposed copies. Removing a line from the latest commit leaves earlier copies accessible.

## Write files in reading order

After imports and essential types, put the main exported component or function first. Follow it with private helpers in the order the reader meets them, so a file reads top to bottom without jumping around. For example, use `PriceSummaryProps`, then `export function PriceSummary`, then `function groupByCurrency` if only PriceSummary needs it.

Prefer function declarations for helpers called before their definition. Keep a dependency above its first use when module initialization requires it, such as a schema built from another schema. Keep helpers that capture component state inside the component. Comments explain why, not what; `supabase/schemas/**/*.sql` shows the style.

## Project layout

Put new code where its kind already lives, so every folder means one thing.

- **Features.** `features/<name>/` holds a feature's screens, `queries.ts` (server reads), `actions.ts` (writes), `schema.ts` (zod schemas and the types inferred from them), stories and tests.
- **Tests.** A unit test sits beside its file as `<name>.test.ts` and covers rules that need no browser or database. Browser tests are in `tests/e2e/`, one file per area.
- **Stories.** A component's stories sit beside it as `<name>.stories.tsx`, one for each state worth seeing, not one per prop. They use the sample data in `tests/fixtures.ts` and need no backend: `.storybook/preview.tsx` replaces every `actions.ts` with a fake, and a story sets the answer with `mocked(action).mockResolvedValue(…)`. Add a new `actions.ts` to that list. `components/ui/` needs no stories.
- **Routes.** `app/` loads data and renders a feature's screen. Keep logic out of it.
- **Data access.** Components call `queries.ts` and `actions.ts`; they never build Supabase queries. Sign-in and photo uploads are the exceptions, because they must run in the browser. The cart reaches its queries through `app/api`, so a page opened before a deploy keeps working.
- **Shared UI.** Components used by several features go in `components/`. shadcn/ui primitives in `components/ui/` stay as generated; add one with `pnpm dlx shadcn add <name>`.
- **One source per type.** Infer types from zod (`z.infer`) or the generated `Database` type. Never restate a shape by hand.
- **Imports.** Import across folders through `@/` and within a folder through `./`; ESLint enforces it.
- **File size.** Around 300 lines, look for a piece you can name in one phrase and extract it. Split by responsibility, never to reach a number. A component with its own state or props contract gets its own file.

## Keep the feature docs true

`docs/features/` is the record of what each feature does. A change in behaviour changes its page in the same commit or pull request.

- Behaviour is written as numbered rules (`SALES-1`). Cite them in issues, tests and reviews. Never renumber or reuse a number; a dropped rule stays on the page as `**SALES-3** Removed.` with the reason.
- A test names the rules it proves at the end of its title: `"a seller cancels a request (SALES-5)"`. A story does so in its comment, and counts only if its `play` checks something. Name a rule only if the test would fail when the rule breaks.
- List under "Not covered" each rule that no test proves, and the untested part of a rule that has tests. Don't list tests or files on a page: searching for a rule's number finds its tests.
- Describe what the code does today. Planned work belongs in a GitHub issue linked under Known gaps.
- Add a row to History for each change in behaviour, newest first, with a link to its issue or pull request. GitHub doesn't turn a bare `#5` into a link inside a file.
- A new folder in `features/` needs a page made from `docs/features/_template.md` and a row in the index. `pnpm docs:check` catches a missing page, a broken link in any document and a rule with neither a test nor an entry under "Not covered", but not text that is wrong.

## Rules that are easy to break

**Database**

- `supabase/schemas/**/*.sql` is the source of truth. Edit it, then run `pnpm db:generate <name>`, read the migration and run `pnpm db:migrate`, as `docs/architecture.md` describes. Never edit an applied migration. `pnpm db:reset` erases the user's local data, so ask first.
- A new table needs explicit grants as well as RLS policies. RLS only filters rows a role can already reach. Start with `revoke all on <table> from anon`, because the hosted project and a new local database grant `anon` everything by default. `supabase/checks/anon-access.sql` lists what signed-out visitors may reach; update it with the grants and run `pnpm db:check`. Only `pnpm db:check --remote`, after a push, proves the hosted project is right (ADR-012).
- After changing `policies/storage.sql` or a function's grants, check that the generated migration includes the change. Earlier versions of the CLI left out `storage.objects` policies and `revoke … from anon` without a warning.
- `pnpm db:migrate` also updates the generated types; fix the errors that reveals. Queries return typed rows, so don't cast them: a cast hides a column that `select` forgot. The generated types say `string` where a check constraint allows a few values. For such a column, list the values in `lib/domain.ts` and name the column in `FIXED_VALUES` in `lib/supabase/database.ts`. Import `Database` from there, not from `types.ts`.

**Access**

- Every signed-in Supabase user is a seller with full access (ADR-003). Public sign-up and anonymous sign-in must stay off. There are no roles to build on.
- Pick the right Supabase client: `lib/supabase/client.ts` in the browser, `server.ts` in Server Components and actions, and `admin.ts`, which bypasses RLS, only in server code that has checked the request.
- Anonymous visitors can't read `lists.whatsapp_phone`. Select explicit columns from `lists`. Checkout looks the number up on the server.

**Domain**

- A sale's state, payment and delivery live on `customer_items`, because an item can be requested, cancelled and sold again. `items.availability_status` is maintained by a trigger. Never write it; record a sale instead, which can go without a customer.
- Prices are USD or CRC and never converted. Totals and statistics keep the currencies apart. Only the shop's price filter compares them, at a reference rate (ADR-002).
- Every route starts with a locale. Use `Link`, `useRouter` and `usePathname` from `i18n/navigation.ts`, not Next.js's own.
- Text shown to people comes from `messages/en.json` and `messages/es.json`. Add both; `pnpm typecheck` fails if one is missing.

**Environment**

- `pnpm run setup` prepares a clone. `scripts/local-env.mts` gives `pnpm dev`, the demo data and the tests their local keys, so none of them needs an environment file. Never put production credentials in `.env.local`; Next.js loads that file by itself.
- Since version 3 the Supabase CLI targets the local database unless a command has `--remote`. Never add `--remote` or `--yes` without the user's go-ahead.
- `typescript` is an alias for TypeScript 6, which ESLint and Next.js need. `tsc` is TypeScript 7 and `tsc6` is TypeScript 6. `pnpm typecheck` runs both; don't loosen a type to satisfy only one.

## Work on a GitHub issue

The steps, commands and pull request template are in [the `work-on-issue` skill](.claude/skills/work-on-issue/SKILL.md). It is plain Markdown, so read it whichever assistant you are. The user stays in control at each step:

- Agree a plan before editing, then post it on the issue and create a branch.
- Stop after each review-sized sub-step with a [commit message](#suggest-a-commit-message) to use. The user reviews and commits; don't commit unless asked.
- Push the branch and open the pull request only when the user says the work is ready.

Pushing to `main` deploys production, but not database migrations; those go first, and a deploy stops if one is missing ([deploy.md](docs/deploy.md)). Never push, deploy, or change hosted Supabase or AWS without the user's explicit go-ahead.

## Finish a change

- Run `pnpm fix` when you finish editing. It removes unused imports and applies ESLint and Prettier fixes. Don't fix formatting by hand; if a formatting rule changes, change the config and run `pnpm fix`.
- Run the smallest relevant checks first, then `pnpm check`. Run `pnpm e2e` for changes that cross the browser, API or database boundary. Cover the failure path as well as success.
- An accessibility problem fails `pnpm test:stories`. Fix the component; never switch the rule off to pass.
- In a browser test, create data through the `workspace` fixture, which gives it a unique name and removes it. Never count or change data the test didn't create. Tag a test `@smoke` only if it covers a main journey; `pnpm e2e --grep @smoke` has to stay quick.
- Update the feature page, and keep README instructions executable.
- Report what changed, what ran and any remaining gaps. Keep these instructions in AGENTS.md so every assistant receives the same guidance.

## Suggest a commit message

Whenever you stop with changes for the user to commit, end the report with a message in a code block, ready to paste:

```
feat(cart): add a button that empties the cart

- Ask for confirmation before removing the items
- Keep the buyer's name and note for the next request
- Cover it with a story and a browser test (CART-14)
```

- **Type:** `feat` for new behaviour, `fix` for wrong behaviour, `refactor` when behaviour stays the same, `test`, `docs`, or `chore` for tools and dependencies. If several fit, use the one that explains why the change was made.
- **Scope:** the folder in `features/`, or for anything else a short name of the area, such as `shop`, `ui`, `db`, `e2e` or `agents`.
- **Subject:** what the commit does, in the imperative, lower case, without a full stop and within about 72 characters.
- **List:** what was done and, where it isn't obvious, why. One line per intent, not per file. Leave the list out when the subject says it all.
- Describe only what the diff contains. If it holds unrelated changes, suggest one commit for each and name its files.
- **Pull request titles** use the same `type(scope): subject`, because merging squashes the branch into one commit with that title. Describe the whole pull request, not its last commit, and leave out the number, which GitHub adds.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
