import { defineConfig, devices } from "@playwright/test"
import { localEnv } from "../../scripts/local-env.mts"

const root = "../.."
const port = 3100
const ci = Boolean(process.env.CI)
// Both the tests and the app they start read these.
Object.assign(process.env, localEnv(port))

export default defineConfig({
  testDir: ".",
  outputDir: "test-results",
  // Each file runs on its own and every test has its own data, so files can share the database.
  workers: ci ? 2 : 3,
  // Long, because the app compiles each screen the first time a test opens it.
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
    command: `pnpm exec next dev --hostname 127.0.0.1 --port ${port}`,
    cwd: root,
    env: { E2E: "1" },
    url: `http://127.0.0.1:${port}/en`,
    timeout: 120_000,
  },
})
