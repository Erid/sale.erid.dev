import { defineConfig } from "@playwright/test"
import { execFileSync } from "node:child_process"

const local = JSON.parse(
  execFileSync(
    "pnpm",
    [
      "exec",
      "supabase",
      "status",
      "--workdir",
      ".",
      "-o",
      "json",
    ],
    { encoding: "utf8" }
  )
)
if (new URL(local.API_URL).hostname !== "127.0.0.1")
  throw new Error("Tests require local Supabase")
process.env.NEXT_PUBLIC_SUPABASE_URL = local.API_URL
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = local.PUBLISHABLE_KEY
process.env.SUPABASE_SERVICE_ROLE_KEY = local.SERVICE_ROLE_KEY

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 90_000,
  use: { baseURL: "http://127.0.0.1:3100" },
  webServer: {
    env: {
      NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
      SUPABASE_SERVICE_ROLE_KEY: local.SERVICE_ROLE_KEY,
    },
    command: "pnpm exec next dev --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100/en",
    timeout: 120_000,
  },
})
