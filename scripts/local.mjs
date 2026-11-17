import { execFileSync, spawnSync } from "node:child_process"

const [mode, ...args] = process.argv.slice(2)
const workdir = new URL("..", import.meta.url).pathname
let status
try {
  status = JSON.parse(
    execFileSync("supabase", ["status", "--workdir", workdir, "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    })
  )
} catch {
  console.error("Start local Supabase with pnpm db:start, then retry.")
  process.exit(1)
}

if (
  !["127.0.0.1", "localhost", "[::1]"].includes(
    new URL(status.API_URL).hostname
  ) ||
  !status.PUBLISHABLE_KEY ||
  !status.SERVICE_ROLE_KEY
) {
  throw new Error(
    "Expected a running local Supabase instance with local API keys."
  )
}
const env = {
  ...process.env,
  NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${process.env.PORT || 3000}`,
  NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
  SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
}

switch (mode) {
  case "dev":
    run("next", ["dev", "--hostname", "127.0.0.1", ...args])
    break
  case "build:aws":
    run("open-next", ["build", ...args])
    break
  case "preview":
    run("next", ["build"])
    run("next", ["start", "--hostname", "127.0.0.1", ...args])
    break
  case "seed":
    env.WHATSAPP_PHONE = process.env.WHATSAPP_PHONE || "12025550100"
    run("tsx", ["scripts/seed-demo.ts"])
    break
  default:
    throw new Error("Expected dev, preview, build:aws, or seed.")
}

function run(command, args) {
  const result = spawnSync(command, args, { env, stdio: "inherit" })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
