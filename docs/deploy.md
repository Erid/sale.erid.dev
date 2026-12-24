# Deploy

Production is one site, `https://sale.erid.dev`. There is no preview site: try changes with `pnpm dev`, or `pnpm preview` for a production build.

| Part                       | Where                                     | Configured in                                                              |
| -------------------------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| App                        | AWS `us-east-2`, through SST and OpenNext | [sst.config.ts](../sst.config.ts)                                          |
| Domain                     | Cloudflare DNS, zone `erid.dev`           | [sst.config.ts](../sst.config.ts)                                          |
| Database, users and photos | A hosted Supabase project                 | [supabase/](../supabase); its Auth settings only in the Supabase dashboard |

Every push to `main` deploys once its checks pass. **Database changes don't go with it**: run them [first](#1-update-the-database-if-it-changed).

## Release

### 1. Update the database, if it changed

Follow [Update the hosted database](#update-the-hosted-database) before pushing code that needs a new migration. The version that is still running has to work with the new schema too, so add first and remove in a later release.

### 2. Push to `main`

[ci.yml](../.github/workflows/ci.yml) runs `check` and `e2e`, and then `deploy`, which runs [scripts/deploy.sh](../scripts/deploy.sh): it deploys with SST, then checks that the home page answers and that the app can read the database. Follow it with `gh run watch`.

Runs on `main` take turns. If several pushes wait, GitHub keeps only the newest, which includes the others.

The last step proves only that the site is up. After a larger change, sign in, open an item and send a request from the cart.

### If GitHub Actions can't deploy

`pnpm release` does the same from your machine. It refuses uncommitted changes, runs `pnpm check` and `pnpm e2e`, and then the same deploy script. It needs the [local settings](#deploy-from-your-machine). Push the commit afterwards, or the next push to `main` replaces it with a version that lacks it.

## Update the hosted database

Link this computer once with `pnpm supabase link --project-ref <project-ref>`. Then:

```sh
pnpm db:push --dry-run   # lists the pending migrations
pnpm db:push             # asks before applying them; the default answer is no
pnpm db:check --remote   # reads only; fails if visitors can reach too much or too little
```

Run the last command even when the local check passes, because the hosted project [opens new tables and functions by default](architecture.md#who-can-read-what).

## Roll back

Revert the commit on `main` and push. That runs the checks and deploys, and the history shows what happened.

If that takes too long, open an earlier successful CI run under **Actions**, up to 30 days old, and rerun only its `deploy` job. It deploys that commit again. Revert on `main` as well, because the next push deploys whatever is there.

Neither changes the database or the photos.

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

### SST secrets

SST keeps the app's three keys, encrypted, in AWS. Each command asks for the value, so it stays out of your shell history:

```sh
pnpm exec sst secret set SupabaseUrl --stage production
pnpm exec sst secret set SupabasePublishableKey --stage production
pnpm exec sst secret set SupabaseServiceRoleKey --stage production
```

A changed secret takes effect with the next deploy. The first two are public by design. The service-role key bypasses every access rule and stays on the server.

### GitHub

The `production` environment allows only `main` to deploy, and holds:

- the variable `AWS_DEPLOY_ROLE_ARN`, the role below;
- the secret `CLOUDFLARE_API_TOKEN`, limited to the `erid.dev` zone with DNS Edit and Zone Read.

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

Copy `.env.deploy.example` to `.env.deploy`, which Git ignores, and set an AWS profile and a Cloudflare token. `aws sts get-caller-identity --profile <profile>` shows whether the profile works.

To see what a deploy would change in AWS without changing it, load that file and run `sst diff`:

```sh
(set -a; . ./.env.deploy; pnpm exec sst diff --stage production)
```

## Good to know

- `pnpm build:aws` builds the AWS bundles against local Supabase. It proves that they build, not that they run on AWS.
- SST protects the `production` stage: `sst remove` refuses it, and AWS keeps the resources if one disappears from the config.
- A deploy that stops halfway can be run again. SST continues with what already exists.
- `sst.config.ts` adds a CAA record, because a wildcard record in the zone could otherwise forbid Amazon from issuing the certificate.
