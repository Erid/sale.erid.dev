import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

export default defineConfig({
  // `@/` as in tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["{features,i18n,lib,messages,scripts}/**/*.test.ts"] },
      },
      storybookProject("light"),
      storybookProject("dark"),
    ],
  },
})

/**
 * Opens every story in Chromium and fails on accessibility problems. Once per theme, so that
 * contrast is checked in both.
 */
function storybookProject(theme: "light" | "dark") {
  return {
    extends: true as const,
    // Finds every package before the first story opens. Finding one later reloads the page mid-test.
    optimizeDeps: { entries: ["{components,features}/**/*.stories.tsx", ".storybook/preview.tsx"] },
    plugins: [storybookTest({ configDir: ".storybook", initialGlobals: { theme } })],
    test: {
      name: `stories-${theme}`,
      browser: {
        enabled: true,
        headless: true,
        // Checking contrast while something fades in would fail at random.
        provider: playwright({ contextOptions: { reducedMotion: "reduce" } }),
        instances: [{ browser: "chromium" as const }],
      },
    },
  }
}
