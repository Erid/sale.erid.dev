import type { Metadata } from "next"
import localFont from "next/font/local"
import { NextIntlClientProvider, hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ThemeProvider } from "next-themes"
import { notFound } from "next/navigation"
import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { ThemeToggle } from "@/components/theme-toggle"
import { CartButton } from "@/features/cart/cart-button"
import { Toaster } from "@/components/ui/sonner"
import { PublicHeaderGuard } from "@/components/public-header-guard"

import "@/app/globals.css"

// Checked-in Fontsource 5.3.0 files avoid Google Fonts URL parsing failures in CI.
const plusJakartaSans = localFont({
  src: "../fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-plus-jakarta-sans",
  weight: "400 700",
  display: "swap",
})

const fraunces = localFont({
  src: [
    {
      path: "../fonts/fraunces-latin-full-normal.woff2",
      weight: "300 700",
      style: "normal",
    },
    {
      path: "../fonts/fraunces-latin-full-italic.woff2",
      weight: "300 700",
      style: "italic",
    },
  ],
  variable: "--font-fraunces",
  display: "swap",
})

const geistMono = localFont({
  src: "../fonts/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
})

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

  const t = await getTranslations("common")
  const messages = (await import(`../../messages/${locale}.json`)).default

  return (
    <html
      lang={locale}
      className={`${plusJakartaSans.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider locale={locale} messages={messages}>
            <PublicHeaderGuard>
              <header className="sticky top-0 z-50 border-b border-border/40 bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
                <div className="container mx-auto flex h-16 items-center justify-between px-4 gap-4">
                  {/* Brand */}
                  <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
                    <Image
                      src="/logo.png"
                      alt=""
                      width={32}
                      height={32}
                      className="rounded-xl"
                      preload
                    />
                    <span className="font-serif font-semibold text-base tracking-tight text-foreground">
                      {t("appName")}
                    </span>
                  </Link>

                  {/* Controls cluster */}
                  <div className="flex items-center gap-1 rounded-full border border-border/50 bg-card px-1.5 py-1 shadow-soft">
                    <CartButton />
                    <div className="h-4 w-px bg-border/60" />
                    <LocaleSwitcher />
                    <ThemeToggle />
                  </div>
                </div>
              </header>
            </PublicHeaderGuard>
            <main className="flex-1">{children}</main>
            {/* At the bottom, messages would cover the cart's send button and the sellers' tabs. */}
            <Toaster position="top-center" />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
