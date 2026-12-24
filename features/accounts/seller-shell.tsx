"use client"

import { useState } from "react"
import Image from "next/image"
import { ExternalLink, Languages, LogOut, MoreHorizontal } from "lucide-react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { LocaleSwitcher } from "@/components/locale-switcher"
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
      <aside className="hidden lg:flex flex-col w-56 border-r border-border/40 bg-card shrink-0">
        <div className="flex h-14 items-center px-5 border-b border-border/40">
          <Brand size={28} />
        </div>
        <nav className="flex-1 space-y-0.5 p-3">
          {[...MAIN_SCREENS, ...OTHER_SCREENS].map((screen) => (
            <MenuLink key={screen.href} screen={screen} />
          ))}
        </nav>
        <div className="border-t border-border/40 p-3 space-y-0.5">
          <MenuActions />
        </div>
      </aside>

      <div className="flex flex-col flex-1 min-w-0">
        <header className="sticky top-0 z-30 flex h-12 items-center border-b border-border/40 bg-background/95 backdrop-blur px-4 lg:hidden">
          <Brand size={22} />
        </header>
        <div className="flex-1 p-4 lg:p-6 pb-24 lg:pb-6">{children}</div>
      </div>

      <nav className="fixed bottom-0 inset-x-0 z-30 flex bg-card/95 backdrop-blur border-t border-border/40 lg:hidden">
        {MAIN_SCREENS.map(({ href, name, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent(href, pathname) ? "page" : undefined}
            className={TAB}
          >
            <Icon className="h-5 w-5" />
            {t(`nav.${name}`)}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          className={cn(
            TAB,
            OTHER_SCREENS.some(({ href }) => isCurrent(href, pathname)) && "text-primary",
          )}
        >
          <MoreHorizontal className="h-5 w-5" />
          {t("nav.more")}
        </button>
      </nav>

      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <SheetContent side="bottom" className="gap-0 rounded-t-2xl bg-card">
          <SheetHeader>
            <SheetTitle className="font-serif">{t("title")}</SheetTitle>
          </SheetHeader>
          {/* Every choice here leaves the screen, so any click closes the menu. */}
          <nav className="space-y-0.5 p-3" onClick={() => setIsMenuOpen(false)}>
            {OTHER_SCREENS.map((screen) => (
              <MenuLink key={screen.href} screen={screen} />
            ))}
            <MenuActions />
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  )
}

const TAB =
  "flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10px] leading-none font-medium text-muted-foreground transition-colors aria-[current=page]:text-primary"

const ROW =
  "flex h-auto w-full items-center justify-start gap-3 rounded-xl px-3 py-3 lg:py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary"

function Brand({ size }: { size: number }) {
  const t = useTranslations("admin")
  return (
    <div className="flex items-center gap-2">
      <Image src="/logo.png" alt="" width={size} height={size} className="rounded-lg" />
      <span className="font-serif font-semibold text-sm tracking-tight text-foreground">
        {t("title")}
      </span>
    </div>
  )
}

function MenuLink({ screen: { href, name, icon: Icon } }: { screen: Screen }) {
  const t = useTranslations("admin.nav")
  const pathname = usePathname()
  return (
    <Link href={href} aria-current={isCurrent(href, pathname) ? "page" : undefined} className={ROW}>
      <Icon className="h-4 w-4 shrink-0" />
      {t(name)}
    </Link>
  )
}

function MenuActions() {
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
    <>
      <Link href="/" target="_blank" className={ROW}>
        <ExternalLink className="h-4 w-4 shrink-0" />
        {t("viewPublicSite")}
      </Link>
      <LocaleSwitcher className={ROW}>
        <Languages className="h-4 w-4 shrink-0" />
      </LocaleSwitcher>
      <Button variant="ghost" className={ROW} onClick={signOut}>
        <LogOut className="h-4 w-4 shrink-0" />
        {t("signOut")}
      </Button>
    </>
  )
}
