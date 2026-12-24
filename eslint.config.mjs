import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import prettier from "eslint-config-prettier"
import unusedImports from "eslint-plugin-unused-imports"

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    plugins: { "unused-imports": unusedImports },
    rules: {
      // typescript-eslint's no-unused-vars only flags — it can't autofix, so
      // `eslint --fix` (and fix-on-save) never actually removes anything.
      // unused-imports/no-unused-imports has a real autofixer for imports;
      // no-unused-vars covers everything else (locals, args) with the same
      // `_`-prefix escape hatch.
      "@typescript-eslint/no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "error",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    // One import style: `@/` across folders, `./` within one.
    files: ["{app,components,features,lib}/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^\\.\\./",
              message: "Import from another folder through `@/`, e.g. `@/lib/utils`.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-e2e/**",
    ".sst/**",
    ".open-next/**",
    "sst-env.d.ts",
    "out/**",
    "storybook-static/**",
    "build/**",
    "next-env.d.ts",
    // CLI-managed local Supabase runtime state, not project source.
    "supabase/.temp/**",
    "supabase/.branches/**",
    "tests/e2e/test-results/**",
    "tests/e2e/playwright-report/**",
  ]),
])

export default eslintConfig
