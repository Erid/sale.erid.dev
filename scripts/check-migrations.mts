// Fails when the repository has a migration that the hosted database doesn't, and names it. Run by
// scripts/deploy.sh before anything is deployed; reads only. Applying migrations stays a deliberate
// step (docs/deploy.md).
//
// Needs SUPABASE_PROJECT_REF, and SUPABASE_MIGRATIONS_TOKEN: an access token that may only read the
// project's migration history.
import { readdirSync } from "node:fs"
import { join } from "node:path"
import { checkMigrations } from "./hosted-migrations.mts"

const { SUPABASE_PROJECT_REF: ref, SUPABASE_MIGRATIONS_TOKEN: token } = process.env

try {
  await checkMigrations(
    readdirSync(join(import.meta.dirname, "../supabase/migrations")),
    ref,
    token,
  )
  console.log("The hosted database has every migration.")
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
