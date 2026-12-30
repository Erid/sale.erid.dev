import type { Metadata } from "next"
import { NextIntlClientProvider, hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ThemeProvider } from "next-themes"
import { notFound } from "next/navigation"
import { fontVariables } from "@/app/fonts"
import { routing } from "@/i18n/routing"
import { Toaster } from "@/components/ui/sonner"

import "@/app/globals.css"

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}

  const t = await getTranslations({ locale, namespace: "home" })
  const title = t("title")
  const description = t("subtitle")
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://sale.erid.dev"),
    title: { template: `%s | ${title}`, default: title },
    description,
    // The share images sit above this layout, so its openGraph would replace them if left out.
    openGraph: {
      title,
      description,
      type: "website",
      siteName: title,
      images: "/opengraph-image",
    },
    twitter: { card: "summary_large_image", images: "/twitter-image" },
  }
}

/** The root layout, so the page's language attribute follows the locale in the URL. */
export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }

  setRequestLocale(locale)

  const messages = (await import(`../../messages/${locale}.json`)).default

  return (
    <html lang={locale} className={`${fontVariables} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider locale={locale} messages={messages}>
            {children}
            {/* At the bottom, messages would cover the cart's send button and the sellers' tabs, and
                at the very top the cart button. */}
            <Toaster
              position="top-center"
              offset={{ top: "4.5rem" }}
              mobileOffset={{ top: "4.5rem" }}
            />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
