"use client"

import { useState } from "react"
import { ArrowUpRight, MoreHorizontal } from "lucide-react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { BrandMark } from "@/components/brand-mark"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Link, usePathname, useRouter } from "@/i18n/navigation"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import { isCurrent, MAIN_SCREENS, OTHER_SCREENS, type Screen } from "./screens"

/** What surrounds every seller screen: a sidebar, or on a phone, tabs with a "More" menu. */
export function SellerShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("admin")
  const pathname = usePathname()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-dvh w-53.75 shrink-0 flex-col overflow-y-auto border-r border-border bg-card px-3 py-4 lg:flex">
        <div className="border-b border-border px-1.5 pt-0.5 pb-4">
          <BrandMark />
        </div>
        <nav aria-label={t("title")} className="flex-1 space-y-1 py-2.5">
          {[...MAIN_SCREENS, ...OTHER_SCREENS].map((screen) => (
            <MenuLink key={screen.href} screen={screen} />
          ))}
        </nav>
        <div className="space-y-1">
          <div className="flex items-center gap-1">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
          <PublicShopLink />
          <SignOutButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12.5 items-center gap-1 border-b border-border bg-card px-3.5 lg:hidden">
          <span className="flex-1">
            <BrandMark size={22} />
          </span>
          <LocaleSwitcher />
          <ThemeToggle />
        </header>
        <div className="flex-1 px-3.5 pt-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-9.5 lg:py-6.5">
          {children}
        </div>
      </div>

      <nav
        aria-label={t("title")}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-header-bg pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        {MAIN_SCREENS.map(({ href, name, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent(href, pathname) ? "page" : undefined}
            className={cn(TAB, isCurrent(href, pathname) && CURRENT_TAB)}
          >
            <Icon className="size-5" />
            {t(`nav.${name}`)}
          </Link>
        ))}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setIsMenuOpen(true)}
          className={cn(
            TAB,
            OTHER_SCREENS.some(({ href }) => isCurrent(href, pathname)) && CURRENT_TAB,
          )}
        >
          <MoreHorizontal className="size-5" />
          {t("nav.more")}
        </button>
      </nav>

      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <SheetContent side="bottom" className="gap-0 pb-[env(safe-area-inset-bottom)]">
          <SheetHeader className="mx-4 border-b border-border px-0">
            <SheetTitle className="font-extrabold">{t("nav.more")}</SheetTitle>
          </SheetHeader>
          {/* Every choice here leaves the screen, so any click closes the menu. */}
          <nav className="space-y-0.5 p-4 pt-2.5" onClick={() => setIsMenuOpen(false)}>
            {OTHER_SCREENS.map((screen) => (
              <MenuLink key={screen.href} screen={screen} />
            ))}
            <div className="space-y-0.5 border-t border-border pt-1.5">
              <PublicShopLink />
              <LocaleSwitcher long className={cn(ROW, "border-0")} />
              <SignOutButton />
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  )
}

/** The current one has a bar above it as well, so that colour isn't the only sign. */
const CURRENT_TAB =
  "font-bold text-primary before:absolute before:top-0 before:h-[2.5px] before:w-7 before:rounded-b-full before:bg-primary"

const TAB =
  "relative flex h-15 flex-col items-center justify-center gap-1 text-[10.5px] leading-none font-semibold text-muted-foreground"

const ROW =
  "flex h-11 w-full items-center justify-start gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted lg:h-9 lg:text-[13px]"

function MenuLink({ screen: { href, name } }: { screen: Screen }) {
  const t = useTranslations("admin.nav")
  const pathname = usePathname()
  return (
    <Link
      href={href}
      aria-current={isCurrent(href, pathname) ? "page" : undefined}
      className={cn(
        ROW,
        "aria-[current=page]:bg-primary-tint aria-[current=page]:font-bold aria-[current=page]:text-primary-tint-fg lg:text-muted-foreground",
      )}
    >
      {t(name)}
    </Link>
  )
}

function PublicShopLink() {
  const t = useTranslations("admin")
  return (
    <Link href="/" target="_blank" className={cn(ROW, "text-primary")}>
      {t("viewPublicSite")}
      <ArrowUpRight className="size-4" />
    </Link>
  )
}

function SignOutButton() {
  const t = useTranslations("admin")
  const router = useRouter()

  async function signOut() {
    // "local" ends the session on this device only.
    const { error } = await createClient().auth.signOut({ scope: "local" })
    if (error) {
      toast.error(t("signOutFailed"))
      return
    }
    toast.success(t("signedOut"))
    router.replace("/admin/login")
  }

  return (
    <Button variant="ghost" className={cn(ROW, "border-0 text-urgent-fg")} onClick={signOut}>
      {t("signOut")}
    </Button>
  )
}
