# Public release plan

Publish a fresh GitHub repository from a reviewed source snapshot. The existing
commit history contains a WhatsApp contact, hosted Supabase references, and
commit author email addresses. Making the existing repository public also
exposes prior GitHub Actions logs.

## Prepare the source snapshot

1. Commit the source and documentation to include. Confirm the logo and icons
   can be distributed alongside the [MIT-licensed source](../LICENSE). Use demo
   data in any screenshots or recordings.
2. Export tracked files from the reviewed commit into a new directory. Git
   archive leaves out history, stashes, local environment files, and backups.
   The production deployment workflow belongs with the private deployment repo.

   ```sh
   release_dir="$(mktemp -d "${TMPDIR:-/tmp}/erid-sale-public.XXXXXX")"
   git archive --format=tar HEAD |
     tar -xf - -C "$release_dir" --exclude '.github/workflows/deploy.yml'
   cd "$release_dir"
   ```

3. Scan the exported files for credentials and personal data. Review the demo
   seed, SQL migrations, CSV template, and images. If an active credential is
   found in earlier commits or logs, rotate it before publishing.
4. Install and run the documented [local setup](../README.md#getting-started).
   Create a seller in local Supabase Studio, verify the buyer and seller flows,
   and run `pnpm test:e2e` against the local stack. Use the
   [CI workflow](../.github/workflows/ci.yml) for the type generation, typecheck,
   lint, and production build commands. The build needs access to Google Fonts.
5. Initialize Git in the export and configure a GitHub-provided `noreply`
   address as its commit email if you want to keep your address private.
   Review the staged file list before creating the first commit. Push to a
   new repository and link that repository from the case study.

## Share a hosted demo

Use a separate Supabase project with sample listings, photos, and contacts.
Follow the [hosted seller account setup](DEPLOYMENT.md#seller-account-access). Every authenticated account
has seller access, so provision only trusted seller accounts. Before sharing
the demo, verify that anonymous buyers can browse and use checkout while
customer records and direct guest reads of list phones remain restricted. A successful checkout returns the seller number inside the WhatsApp URL. See [chat requests](CHAT-REQUESTS.md).

The screenshots or a short recording from local demo data can accompany the
source while the hosted demo is being prepared.

## Publish the original repository with history

Back up the private repository and review all remote branches, tags, pull
requests, releases, Actions logs, and artifacts. Redact historical contact
details across refs in a separate clone, then scan the rewritten history.
Coordinate updating the remote and clearing any remaining GitHub references
before changing visibility.

[GitHub visibility documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility) ·
[GitHub sensitive data removal guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
