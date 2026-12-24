import { join } from "node:path"
import type { StorybookConfig } from "@storybook/nextjs-vite"
import { mergeConfig } from "vite"

/** Stories live beside their components. They need no backend: see preview.tsx for the fakes. */
const config: StorybookConfig = {
  stories: ["../{components,features}/**/*.stories.tsx"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-vitest"],
  framework: "@storybook/nextjs-vite",
  // Sample photos, at the address where the app looks for them in Supabase.
  staticDirs: [
    "../public",
    { from: "../tests/photos", to: "/storage/v1/object/public/item-images" },
  ],
  viteFinal: (vite) =>
    mergeConfig(vite, {
      define: { "process.env.NEXT_PUBLIC_SUPABASE_URL": '""' },
      // A faked server action still loads what the real one imports.
      resolve: { alias: { "probe-image-size": join(import.meta.dirname, "empty.ts") } },
    }),
  core: { disableTelemetry: true },
}

export default config
