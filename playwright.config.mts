import { defineConfig } from "@playwright/test"
import { localEnv } from "./scripts/local-env.mts"

const port = 3100
// Both the tests and the app they start read these.
Object.assign(process.env, localEnv(port))

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 90_000,
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: `pnpm exec next dev --hostname 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}/en`,
    timeout: 120_000,
  },
})
