# Deploy

Production is one site, `https://sale.erid.dev`. There is no preview site: try changes with `pnpm dev`, or `pnpm preview` for a production build.

| Part                       | Where                                     | Configured in                                                              |
| -------------------------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| App                        | AWS `us-east-2`, through SST and OpenNext | [sst.config.ts](../sst.config.ts)                                          |
| Domain                     | Cloudflare DNS, zone `erid.dev`           | [sst.config.ts](../sst.config.ts)                                          |
| Database, users and photos | A hosted Supabase project                 | [supabase/](../supabase); its Auth settings only in the Supabase dashboard |

Every push to `main` deploys once its checks pass. **Database changes don't go with it**: run them [first](#1-update-the-database-if-it-changed). A deploy stops if one is missing.

## Release

### 1. Update the database, if it changed

Follow [Update the hosted database](#update-the-hosted-database) before pushing code that needs a new migration. The version that is still running has to work with the new schema too, so add first and remove in a later release.

### 2. Push to `main`

[ci.yml](../.github/workflows/ci.yml) runs `check` and `e2e`, and then `deploy`, which runs [scripts/deploy.sh](../scripts/deploy.sh): it checks that the hosted database has every migration, deploys with SST, then checks that the home page answers and that the app can read the database. Follow it with `gh run watch`.

Runs on `main` take turns. If several pushes wait, GitHub keeps only the newest, which includes the others.

The last step proves only that the site is up. After a larger change, sign in, open an item and send a request from the cart.

#### Check the checkout limit

After changing how visitors reach the server (the CloudFront function in `sst.config.ts`, or the domain), check that the limit still works ([CART-13](features/cart.md)). Without the address from CloudFront there is no limit, and nothing else shows it. Take the slug of a public collection and the id of one of its items:

```sh
for i in $(seq 21); do
  curl -s -o /dev/null -w '%{http_code}\n' https://sale.erid.dev/api/whatsapp \
    -H 'Content-Type: application/json' -H "x-visitor-address: 203.0.113.$i" \
    -d '{"listSlug":"<slug>","itemIds":["<item id>"]}'
done
```

The last answer must be `429`, or an earlier one if you checked out before in the same hour. Only `200` means that CloudFront doesn't replace the made-up address. If the hour changes meanwhile, run it again. Your own connection can't check out until the next hour.

### If the migration check stops the deploy

Nothing was deployed, and the site still runs the previous version. The log says why:

- **The hosted database lacks a migration.** The log names it. [Update the hosted database](#update-the-hosted-database), then rerun the `deploy` job.
- **Supabase refused the token.** It has probably expired. [Create a new one](#migration-check-token), replace it in GitHub and in `.env.deploy`, then rerun the `deploy` job.
- **A setting is missing, or Supabase answered 404.** Check `SUPABASE_PROJECT_REF` and the token [in GitHub](#github), then rerun the `deploy` job.
- **Supabase had another problem.** Rerun the `deploy` job later.

### If GitHub Actions can't deploy

`pnpm release` does the same from your machine. It refuses uncommitted changes, runs `pnpm check` and `pnpm e2e`, and then the same deploy script. It needs the [local settings](#deploy-from-your-machine). Push the commit afterwards, or the next push to `main` replaces it with a version that lacks it.

## Update the hosted database

Link this computer once with `pnpm supabase link --project-ref <project-ref>`. Then:

```sh
pnpm db:push --dry-run   # lists the pending migrations
pnpm db:push             # asks before applying them; the default answer is no
pnpm db:check --remote   # reads only; fails if visitors can reach too much or too little
```

Run the last command even when the local check passes, because the hosted project [opens new tables and functions by default](architecture.md#default-access).

## Roll back

Revert the commit on `main` and push. That runs the checks and deploys, and the history shows what happened.

If that takes too long, open an earlier successful CI run under **Actions**, up to 30 days old, and rerun only its `deploy` job. It deploys that commit again. Revert on `main` as well, because the next push deploys whatever is there.

Neither changes the database or the photos. The migration check allows a database that is ahead of the code.

## One-time setup

All of this exists already. It is here in case something has to be recreated.

### Supabase

1. Create a project and [apply the migrations](#update-the-hosted-database). Run `supabase/seed.sql` in its SQL editor for the first categories and tags.
2. Create a public bucket `item-images` with a 10 MiB limit that accepts JPEG, PNG, WebP and GIF. The migrations add its policies.
3. Set the site URL under **Authentication → URL Configuration** to `https://sale.erid.dev`.
4. Close sign-up and create the sellers, as described next.

#### Seller account access

Every signed-in account is a seller with full access ([ADR-003](architecture.md#adr-003-every-signed-in-account-is-a-seller)), and `supabase/config.toml` only covers local use. In the hosted project:

1. Under **Authentication → Sign In / Providers → User Signups**, turn off **Allow new users to sign up** and **Allow anonymous sign-ins**. Keep the email provider on.
2. Under **Authentication → Users**, use **Add user → Create new user** for each seller, and confirm the account. Remove any account you don't recognise.

#### Migration check token

A deploy reads the list of applied migrations with a token that can do nothing else. In the Supabase dashboard, under **Account → Access Tokens**, create one with:

- access to this project only;
- the permission **Migrations: Read only**, and no other;
- the latest expiry date it offers, which is at most a year away. Deploys stop when it expires, so set a reminder.

Save it as `SUPABASE_MIGRATIONS_TOKEN`, [in GitHub](#github) and [on your machine](#deploy-from-your-machine). To try it without deploying:

```sh
(set -a; . ./.env.deploy; node scripts/check-migrations.mts)
```

### SST secrets

SST keeps the app's three keys, encrypted, in AWS. Each command asks for the value, so it stays out of your shell history:

```sh
pnpm exec sst secret set SupabaseUrl --stage production
pnpm exec sst secret set SupabasePublishableKey --stage production
pnpm exec sst secret set SupabaseServiceRoleKey --stage production
```

A changed secret takes effect with the next deploy. The first two are public by design. The service-role key bypasses every access rule and stays on the server.

### Exchange rate

`CRC_PER_USD` in [sst.config.ts](../sst.config.ts) is how many colones the shop's price filter counts for a dollar. It isn't secret, and no price or total uses it ([ADR-002](architecture.md#adr-002-dollars-and-colones-never-converted)). When it drifts far from the real rate, change it there and deploy. Without a valid value the app uses 450.

### GitHub

The `production` environment allows only `main` to deploy, and holds:

- the variable `AWS_DEPLOY_ROLE_ARN`, the role below;
- the variable `SUPABASE_PROJECT_REF`, the project's reference, as in `https://<project-ref>.supabase.co`;
- the secret `CLOUDFLARE_API_TOKEN`, limited to the `erid.dev` zone with DNS Edit and Zone Read;
- the secret `SUPABASE_MIGRATIONS_TOKEN`, the [migration check token](#migration-check-token).

The AWS role `sale-erid-dev-github-production` was created outside SST. GitHub gets temporary credentials for it, so no AWS key is stored. It trusts `repo:Erid/sale.erid.dev:environment:production` with the audience `sts.amazonaws.com`, so renaming the repository or the environment breaks deploys.

Two policies of that role are kept in this repository, because a deploy fails without them in ways that are hard to trace:

- [production-log-discovery.json](../.github/aws/production-log-discovery.json) lists log groups. AWS only allows that for all of them at once.
- [production-revalidation-worker.json](../.github/aws/production-revalidation-worker.json) manages one component whose generated name SST shortens, so the rules for the other names miss it.

After changing one, apply it with an administrator profile:

```sh
aws iam put-role-policy --profile default \
  --role-name sale-erid-dev-github-production \
  --policy-name SstProductionLogDiscovery \
  --policy-document file://.github/aws/production-log-discovery.json

aws iam put-role-policy --profile default \
  --role-name sale-erid-dev-github-production \
  --policy-name SstProductionRevalidationWorker \
  --policy-document file://.github/aws/production-revalidation-worker.json
```

### Deploy from your machine

Copy `.env.deploy.example` to `.env.deploy`, which Git ignores, and set an AWS profile, a Cloudflare token, the Supabase project reference and the [migration check token](#migration-check-token). `aws sts get-caller-identity --profile <profile>` shows whether the profile works.

To see what a deploy would change in AWS without changing it, load that file and run `sst diff`:

```sh
(set -a; . ./.env.deploy; pnpm exec sst diff --stage production)
```

## Good to know

- `pnpm build:aws` builds the AWS bundles against local Supabase. It proves that they build, not that they run on AWS.
- SST protects the `production` stage: `sst remove` refuses it, and AWS keeps the resources if one disappears from the config.
- A deploy that stops halfway can be run again. SST continues with what already exists.
- `sst.config.ts` adds a CAA record, because a wildcard record in the zone could otherwise forbid Amazon from issuing the certificate.
