import { z } from "zod"

const appliedSchema = z.array(z.object({ version: z.string() }))

/** Throws a message for the maintainer if a migration is missing or the answer can't be trusted. */
export async function checkMigrations(files: string[], ref?: string, token?: string) {
  if (!ref || !token) {
    throw new Error(
      "Set SUPABASE_PROJECT_REF and SUPABASE_MIGRATIONS_TOKEN: in .env.deploy locally, in the production environment in GitHub.",
    )
  }
  const missing = missingMigrations(files, await appliedVersions(ref, token))
  if (missing.length > 0) {
    throw new Error(
      `The hosted database lacks:\n${missing.map((file) => `  - ${file}`).join("\n")}\n` +
        "Nothing was deployed. Run `pnpm db:push`, then deploy again (docs/deploy.md).",
    )
  }
}

/**
 * The hosted database may have more than the repository: rolling back deploys an older commit, and
 * the database stays as it is.
 */
function missingMigrations(files: string[], applied: string[]) {
  return files
    .filter((file) => file.endsWith(".sql") && !applied.includes(file.split("_")[0]))
    .sort()
}

async function appliedVersions(ref: string, token: string) {
  const response = await requestHistory(ref, token)
  if (response.status === 401 || response.status === 403) {
    throw new Error(
      `Supabase refused SUPABASE_MIGRATIONS_TOKEN (${response.status}). It may have expired, or lack read access to this project's migrations (docs/deploy.md).`,
    )
  }
  if (!response.ok) {
    throw new Error(`Supabase answered ${response.status} when asked for the hosted migrations.`)
  }
  const history = appliedSchema.safeParse(await response.json().catch(() => null))
  if (!history.success) {
    throw new Error("Supabase answered with something other than a list of migrations.")
  }
  return history.data.map(({ version }) => version)
}

async function requestHistory(ref: string, token: string) {
  try {
    return await fetch(
      `https://api.supabase.com/v1/projects/${encodeURIComponent(ref)}/database/migrations`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) },
    )
  } catch {
    // The original error is left out, because one about an invalid header quotes the token.
    throw new Error("Couldn't reach Supabase to compare migrations. Try again.")
  }
}
