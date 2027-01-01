import type { Locale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { BrandMark } from "@/components/brand-mark"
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

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-header-bg backdrop-blur-md">
        <div className="mx-auto flex h-13.5 max-w-[1440px] items-center justify-between gap-3 px-3 md:h-15 lg:px-11">
          <Link href="/" className="flex">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-0.5 md:gap-1.5">
            <LocaleSwitcher />
            <ThemeToggle />
            <CartButton />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  )
}
