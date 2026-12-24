// Runs a command against local Supabase: node scripts/local.mts next dev
import { spawnSync } from "node:child_process"
import { localEnv } from "./local-env.mts"

const [command, ...args] = process.argv.slice(2)
const { error, status } = spawnSync(command, args, {
  env: { ...process.env, ...localEnv() },
  stdio: "inherit",
})
if (error) throw error
process.exit(status ?? 1)
