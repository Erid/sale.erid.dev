import { NextIntlClientProvider, hasLocale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import Image from "next/image"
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
        <header className="sticky top-0 z-50 border-b border-border/40 bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
          <div className="container mx-auto flex h-16 items-center justify-between px-4 gap-4">
            {/* Brand */}
            <a href={`/${locale}`} className="flex items-center gap-2.5 shrink-0 group">
              <Image
                src="/logo.png"
                alt="Garage Sale"
                width={32}
                height={32}
                className="rounded-xl"
                priority
              />
              <span className="font-serif font-semibold text-base tracking-tight text-foreground">
                Garage Sale
              </span>
            </a>

            {/* Controls cluster */}
            <div className="flex items-center gap-1 rounded-full border border-border/50 bg-card px-1.5 py-1 shadow-soft">
              <CartHeaderControls />
              <div className="h-4 w-px bg-border/60" />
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
