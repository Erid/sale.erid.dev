# Deploy with SST

SST hosts the Next.js app on AWS using OpenNext. Supabase supplies the hosted database, Auth, and item images. Cloudflare can manage DNS while Vercel remains the domain registrar.

## Configured preview

Copy `.env.deploy.example` to `.env.deploy` and set the AWS profile, preview hostname
and Cloudflare token. This file is ignored by Git. Once the SST stage secrets
below have been stored, run `pnpm deploy:preview` to load the file and update the
preview. The optional Supabase personal access token is for account administration.
The app uses the separate server key stored in SST.

## Local verification

With local Supabase running, run:

```sh
pnpm exec sst install
pnpm build:aws:local
pnpm test:e2e
```

The adapter build creates ignored deployment bundles in `.open-next/`. It uses local Supabase keys. A successful build verifies packaging. A hosted preview verifies AWS runtime behavior.

## Shared backend for preview and production

For the initial launch, both SST stages use the same hosted Supabase project.
They share listings, customers, sales, Auth users and photo storage. Writes and
database migrations from either environment affect both sites. Use local Supabase
for destructive tests and automated fixtures.

Supabase supports isolated preview and persistent branches with separate API
credentials. If isolation becomes necessary, configure the preview stage secrets
with a branch’s credentials. The application does not need an environment column
or duplicated schemas for this approach.

## Credentials and initial Supabase setup

Choose an AWS profile and verify its identity in your terminal:

```sh
export AWS_PROFILE=your-profile
aws sts get-caller-identity
```

Use AWS SSO or your existing local credential configuration. SST provisions billable AWS resources and stores deployment state in the selected account and region. This configuration uses `us-east-2`. Keep the same account and region for subsequent deployments of a stage.

Prepare a hosted Supabase project for the preview, then supply its URL, publishable key, and matching service-role key. The local Docker keys work only with the local stack. In the hosted project:

1. Configure [seller account access](#seller-account-access). Every authenticated account has admin access.
2. Link the CLI to the intended project. Review its migration history with `pnpm exec supabase migration list --linked`, review pending changes with `pnpm exec supabase db push --dry-run`, then apply with `pnpm db:push`.
3. Create the public `item-images` bucket with a 10 MiB file limit and JPEG, PNG, WebP, and GIF allowed types. The local bucket definition in `supabase/config.toml` is applied by local startup. Verify hosted bucket creation separately. Storage policies are included in the baseline migration.
4. Add reference categories/tags as needed through the admin or apply the reviewed reference seed. Local users, uploads and demo listings are separate from hosted data.

An access token for the Supabase CLI and its database credentials may be needed for linking and migrations. These belong in your local CLI login or deployment pipeline, separate from the app’s runtime secrets.

## Seller account access

The checked-in local configuration has `[auth].enable_signup = false` and `enable_anonymous_sign_ins = false`. The email provider is enabled for password login. The global signup switch closes self-registration, including email signup. The Playwright suite expects `signup_disabled` when a guest tries to register.

For **each hosted Supabase project**, open **Authentication → Sign In / Providers → User Signups**. Turn off **Allow new users to sign up** and **Allow anonymous sign-ins**, then save. Keep email/password sign-in available for existing sellers. Anonymous Auth would issue an authenticated session with seller privileges in this app. Browsing the catalog uses the publishable key without a user session.

Under **Authentication → Users**, review existing accounts and use **Add user → Create new user** to provision trusted sellers with email and password. Confirm the account for password login. Closing signup preserves existing accounts. Verify an internally provisioned seller can sign in at `/en/admin/login` and a signed-out browser can still browse. Local config and SQL migrations do not establish hosted Auth settings. [Supabase Auth configuration](https://supabase.com/docs/guides/auth/general-configuration) · [Anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)

## First hosted preview

Set the three stage secrets through interactive prompts, keeping their values out of shell history:

```sh
pnpm deploy:secret SupabaseUrl --stage preview
pnpm deploy:secret SupabasePublishableKey --stage preview
pnpm deploy:secret SupabaseServiceRoleKey --stage preview
pnpm run deploy --stage preview
```

The first deployment uses the AWS-generated HTTPS address and requires AWS credentials and Supabase secrets. Copy the returned address, then redeploy with it as the public site origin:

```sh
SITE_URL=https://your-generated-address.cloudfront.net pnpm run deploy --stage preview
```

Until this second deployment, metadata uses `https://example.invalid` as its origin. Set Supabase Auth’s hosted site URL and allowed redirects to the preview address. Persist `SITE_URL` in the deployment environment for future deployments.

Verify seller login, photo upload, anonymous browsing, checkout messages, unavailable-item handling, private-list visibility, and denial of anonymous access to customer records. Use browser/network checks to confirm the service-role key stays on the server. Database and storage access policies must be checked on the hosted project as well as locally.

`pnpm deploy:diff --stage preview` previews infrastructure changes once credentials and stage secrets exist. It can contact AWS and is separate from the local adapter build.

## Cloudflare domain

Set `APP_DOMAIN` when ready to attach a hostname. For example:

```sh
export APP_DOMAIN=preview.sale.erid.dev
pnpm run deploy --stage preview
```

Supply `CLOUDFLARE_API_TOKEN` through your shell or deployment secret manager. Scope it to the relevant DNS zone with DNS Edit and Zone Read permissions. SST uses it to create the routing and certificate-validation records. No Vercel token is required when Cloudflare is authoritative DNS.

SST requests the HTTPS certificate and uses Cloudflare DNS records with proxying disabled.
An explicit Amazon CAA record for the app hostname prevents inherited wildcard
CNAMEs from imposing another host’s certificate policy. `DNS_ZONE_NAME` defaults
to `erid.dev` and can be changed for another Cloudflare zone. Confirm ownership of any existing record for the chosen hostname before attaching it. `APP_DOMAIN` determines the app’s public origin and takes precedence over `SITE_URL`. Keep it set on subsequent deployments.

## Production

Set separate secrets for the `production` stage, confirm the target Supabase project, and deploy:

```sh
APP_DOMAIN=sale.erid.dev pnpm run deploy --stage production
```

This stage has removal protection and retained-resource behavior. Back up the database and uploaded photos and check application logs after launch. Preview removal is available through `pnpm exec sst remove --stage preview` and deletes that stage’s AWS resources. Hosted Supabase is managed separately.

The three runtime values are supplied as environment variables to preserve the app’s existing Supabase clients. The publishable URL/key are included in the browser build as intended. The service-role key uses an SST secret and a server-only environment variable.

Official references: [SST Next.js](https://sst.dev/docs/component/aws/nextjs/), [Cloudflare DNS](https://sst.dev/docs/component/cloudflare/dns/), [AWS credentials](https://sst.dev/docs/iam-credentials/), [SST secrets](https://sst.dev/docs/component/secret/).

## AWS organization restrictions

An AdministratorAccess role can still be blocked by an AWS Organizations service
control policy. SST first reads the SSM parameter `/sst/bootstrap` in the configured
region. If that read is explicitly denied, an organization administrator must
review the denying policy before deployment can proceed. The custom-domain
certificate also requires access to ACM in `us-east-1`. Changing an IAM role policy
does not override a service control policy.

## Deployment role log discovery

CloudWatch `logs:DescribeLogGroups` requires `Resource: "*"` because it lists
log groups across the account. A policy limited to the app’s log-group ARNs
cannot authorize the provider’s discovery call. Log-group writes can retain
their app-specific scope.

The supplemental policy in
[`production-log-discovery.json`](../.github/aws/production-log-discovery.json)
grants this read operation in `us-east-2`. Apply it with an administrator profile:

```sh
aws iam put-role-policy --profile default \
  --role-name sale-erid-dev-github-production \
  --policy-name SstProductionLogDiscovery \
  --policy-document file://.github/aws/production-log-discovery.json
```

SST truncates the app/stage prefix when generated resource names exceed AWS
limits. The queue's revalidation worker uses shortened role and function names.
The supplemental worker policy grants the same management operations to that
specific generated component. Event-source mapping tag access is restricted by
SST’s app and production-stage tags:

```sh
aws iam put-role-policy --profile default \
  --role-name sale-erid-dev-github-production \
  --policy-name SstProductionRevalidationWorker \
  --policy-document file://.github/aws/production-revalidation-worker.json
```

Once permissions are updated, rerun the failed deployment job. SST reconciles
the production resources already created by the failed attempt.

## GitHub Actions deployment and rollback

The `Deploy production` workflow runs after successful push CI on `main`.
Deployment uses the exact tested commit. Production deployments and manual
rollbacks share one queue, and an active deployment runs to completion.

Create a GitHub environment named `production` and restrict deployment branches
to `main`. Configure its variable `AWS_DEPLOY_ROLE_ARN` and secret
`CLOUDFLARE_API_TOKEN`. AWS uses GitHub OIDC to issue temporary credentials.
The AWS role trust matches `repo:Erid/sale.erid.dev:environment:production` and
the `sts.amazonaws.com` audience. The role was provisioned outside the app stack.
Its infrastructure permissions are scoped to production app resources where
possible, with broader CloudFront and certificate operations as required. Store the production Supabase values in SST
under the same three secret names used by preview.

For a rollback, open **Actions → Deploy production → Run workflow**, select
`main`, and enter the full commit SHA from a previous successful release summary.
The workflow verifies that the commit belongs to main and passed push CI before
checking it out and redeploying its application and SST infrastructure. A manual
deployment can also retry the current commit.

A rollback rebuilds the selected commit with its locked dependencies and current
production secrets. Keep database schema changes compatible with older releases.
Database migrations and data recovery are separate operations, especially while
preview and production share Supabase. Apply reviewed migrations before deploying
application code that requires them.

The workflow's HTTP checks verify reachability. Use the seller and buyer flows
to check behavior after a release. The existing browser suite uses disposable
local data during CI.

Initial setup requires production SST secrets, AWS role access, GitHub environment
settings and the production domain's routing/certificate configuration. GitHub
Actions becomes active once these workflow files are pushed to the default branch.
