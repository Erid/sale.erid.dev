#!/bin/sh
# Deploys the app to https://sale.erid.dev and checks that it answers. Run by `pnpm release` on a
# maintainer's machine and by the deploy job in .github/workflows/ci.yml, after the checks have
# passed. Stops at the first failing step.
#
# Needs AWS credentials (AWS_PROFILE locally, the deploy role in CI) and CLOUDFLARE_API_TOKEN. It
# doesn't touch the hosted database: run `pnpm db:push` first if there are new migrations.
set -eu

cd "$(dirname "$0")/.."

SITE_URL=https://sale.erid.dev

main() {
  [ -n "${CLOUDFLARE_API_TOKEN:-}" ] ||
    fail "Set CLOUDFLARE_API_TOKEN: in .env.deploy locally, in the production environment in GitHub."
  aws sts get-caller-identity > /dev/null ||
    fail "Sign in to AWS: AWS_PROFILE in .env.deploy locally, the AWS_DEPLOY_ROLE_ARN variable in GitHub."

  echo "Deploying $(git rev-parse --short HEAD): $(git log -1 --format=%s)"
  pnpm exec sst deploy --stage production
  echo
  echo "==> Checking the site"
  answers "$SITE_URL/en"
  # Fails if the app can't read the database.
  answers "$SITE_URL/api/health"
  echo "Deployed. Open $SITE_URL"
}

# A new version takes a moment to reach every CloudFront location, so retry for up to two minutes.
answers() {
  curl --fail --silent --show-error --output /dev/null \
    --retry 12 --retry-delay 10 --retry-all-errors --max-time 30 "$1"
}

fail() {
  echo "$1" >&2
  exit 1
}

main "$@"
