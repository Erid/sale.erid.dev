import type { Decorator, Preview } from "@storybook/nextjs-vite"
import { NextIntlClientProvider, type Locale } from "next-intl"
import { sb } from "storybook/test"
import { fontVariables } from "@/app/fonts"
import "@/app/globals.css"
import { Toaster } from "@/components/ui/sonner"
import { useCart } from "@/features/cart/store"
import en from "@/messages/en.json"
import es from "@/messages/es.json"

// Everything that would reach the server. A story says what a call answers, for example with
// `mocked(saveTerm).mockResolvedValue({ error: "slugTaken" })`.
sb.mock(import("../features/cart/requests.ts"))
sb.mock(import("../features/collections/actions.ts"))
sb.mock(import("../features/customers/actions.ts"))
sb.mock(import("../features/items/actions.ts"))
sb.mock(import("../features/items/photo-actions.ts"))
sb.mock(import("../features/sales/actions.ts"))
sb.mock(import("../features/taxonomy/actions.ts"))
sb.mock(import("../lib/supabase/client.ts"))

const messages = { en, es }

/** What app/[locale]/layout.tsx provides, following the toolbar's language and theme. */
const withApp: Decorator = (Story, { globals }) => {
  const locale: Locale = globals.locale
  const root = document.documentElement
  root.lang = locale
  root.classList.add(...fontVariables.split(" "), "antialiased")
  root.classList.toggle("dark", globals.theme === "dark")

  return (
    <NextIntlClientProvider locale={locale} messages={messages[locale]} key={locale}>
      <Story />
      <Toaster position="top-center" />
    </NextIntlClientProvider>
  )
}

const preview: Preview = {
  decorators: [withApp],
  parameters: {
    // Accessibility problems fail the story's test.
    a11y: { test: "error" },
    nextjs: { appDirectory: true },
  },
  beforeEach: () => {
    useCart.getState().clear()
  },
  globalTypes: {
    theme: {
      description: "Colour theme",
      toolbar: { title: "Theme", icon: "mirror", items: ["light", "dark"], dynamicTitle: true },
    },
    locale: {
      description: "Language",
      toolbar: { title: "Language", icon: "globe", items: ["en", "es"], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "light", locale: "en" },
}

export default preview
