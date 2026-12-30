import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import Image from "next/image"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { ThemeToggle } from "@/components/theme-toggle"
import { CartButton } from "@/features/cart/cart-button"
import { Link } from "@/i18n/navigation"

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

/** What surrounds every page for buyers. */
export default async function ShopLayout({ children, params }: Props) {
  // The root layout has already turned away anything that isn't a language.
  setRequestLocale((await params).locale as Locale)
  const t = await getTranslations("common")

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <Image src="/logo.png" alt="" width={32} height={32} className="rounded-xl" preload />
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
      <main className="flex-1">{children}</main>
    </>
  )
}
