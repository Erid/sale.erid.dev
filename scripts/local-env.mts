import { execFileSync } from "node:child_process"
import { join } from "node:path"

const root = join(import.meta.dirname, "..")
const supabase = join(root, "node_modules/.bin/supabase")

/**
 * The settings the app needs to use local Supabase, which starts if it isn't running. The app, the
 * demo data and the browser tests all read their keys here, so none of them can reach the hosted
 * project by mistake.
 */
export function localEnv(port: number | string = process.env.PORT || 3000) {
  const status = readStatus() ?? startSupabase()
  if (!["127.0.0.1", "localhost"].includes(new URL(status.API_URL).hostname)) {
    throw new Error(`Expected a local Supabase address, got ${status.API_URL}`)
  }

  return {
    NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${port}`,
    NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
    SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
    CRC_PER_USD: "450",
  }
}

type Status = Record<"API_URL" | "PUBLISHABLE_KEY" | "SERVICE_ROLE_KEY", string>

function readStatus(): Status | null {
  try {
    const output = execFileSync(supabase, ["status", "--workdir", root, "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
    const status = JSON.parse(output)
    return status.API_URL && status.PUBLISHABLE_KEY && status.SERVICE_ROLE_KEY ? status : null
  } catch {
    return null
  }
}

function startSupabase(): Status {
  console.log("Starting local Supabase. The first time downloads it, which takes a few minutes.")
  // The command prints the local keys on success, which nobody needs to see.
  execFileSync(supabase, ["start", "--workdir", root], { stdio: ["ignore", "ignore", "inherit"] })
  const status = readStatus()
  if (!status) throw new Error("Local Supabase started but didn't report its address and keys.")
  return status
}
