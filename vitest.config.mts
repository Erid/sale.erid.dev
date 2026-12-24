import { defineConfig } from "vitest/config"

export default defineConfig({
  // `@/` as in tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: { include: ["{features,i18n,lib,messages}/**/*.test.ts"] },
})
