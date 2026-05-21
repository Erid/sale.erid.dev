import { NextIntlClientProvider, hasLocale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { routing } from "@/i18n/routing"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { ThemeToggle } from "@/components/theme-toggle"
import { CartHydrator } from "@/components/cart/cart-hydrator"
import { CartHeaderControls } from "@/components/cart/cart-header-controls"
import { Toaster } from "@/components/ui/sonner"
import { PublicHeaderGuard } from "@/components/public-header-guard"

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }

  setRequestLocale(locale)

  const messages = (await import(`../../messages/${locale}.json`)).default

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <CartHydrator />
      <PublicHeaderGuard>
        <header className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
          <div className="container mx-auto flex h-16 items-center justify-between px-4 gap-4">
            {/* Brand */}
            <span className="font-bold text-base tracking-tight flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                🏷
              </span>
              <span>Garage Sale</span>
            </span>

            {/* Controls */}
            <div className="flex items-center gap-1">
              <CartHeaderControls />
              <LocaleSwitcher />
              <ThemeToggle />
            </div>
          </div>
        </header>
      </PublicHeaderGuard>
      <main className="flex-1">{children}</main>
      <Toaster />
    </NextIntlClientProvider>
  )
}
