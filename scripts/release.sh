#!/bin/sh
# Releases the committed revision from a maintainer's machine, for when GitHub Actions can't: runs
# the same checks as CI, then the same deploy (scripts/deploy.sh) with the settings in .env.deploy.
set -eu

cd "$(dirname "$0")/.."

main() {
  if [ -n "$(git status --porcelain)" ]; then
    fail "Commit or stash your changes first, so the release matches a known revision."
  fi
  [ -f .env.deploy ] || fail "Copy .env.deploy.example to .env.deploy and fill it in (docs/deploy.md)."

  pnpm check
  pnpm e2e

  # Loaded only now, so the checks never see production credentials.
  set -a
  . ./.env.deploy
  set +a
  sh scripts/deploy.sh
}

fail() {
  echo "$1" >&2
  exit 1
}

main "$@"
