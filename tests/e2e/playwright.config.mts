import { defineConfig, devices } from "@playwright/test"
import { localEnv } from "../../scripts/local-env.mts"

const root = "../.."
const port = 3100
const ci = Boolean(process.env.CI)
const address = `--hostname 127.0.0.1 --port ${port}`
// Both the tests and the app they start read these.
Object.assign(process.env, localEnv(port))

export default defineConfig({
  testDir: ".",
  outputDir: "test-results",
  // Each file runs on its own and every test has its own data, so files can share the database.
  workers: ci ? 2 : 3,
  // Long, because `next dev` compiles each screen the first time a test opens it.
  timeout: 60_000,
  retries: ci ? 1 : 0,
  forbidOnly: ci,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    // Buyers mostly come from WhatsApp on a phone, so what they use runs there too.
    {
      name: "phone",
      use: devices["Pixel 7"],
      testMatch: /(journey|catalog|catalog-filters|item-page|cart)\.spec\.ts/,
    },
  ],
  webServer: {
    // CI tests a finished build, as in production, so no test waits for a screen to compile.
    command: ci
      ? `pnpm exec next build && pnpm exec next start ${address}`
      : `pnpm exec next dev ${address}`,
    cwd: root,
    env: { E2E: "1" },
    url: `http://127.0.0.1:${port}/en`,
    timeout: 300_000,
  },
})
