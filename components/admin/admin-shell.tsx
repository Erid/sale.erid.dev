"use client"

import { useTranslations } from "next-intl"
import { Link, useRouter, usePathname } from "@/i18n/navigation"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import {
  LayoutDashboard,
  Package,
  List,
  Tag,
  FolderOpen,
  LogOut,
  ExternalLink,
  Users,
  ShoppingBag,
  MoreHorizontal,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import Image from "next/image"

interface NavItem {
  href: string
  labelKey: "dashboard" | "items" | "lists" | "categories" | "tags" | "customers" | "sales"
  icon: React.ElementType
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", labelKey: "dashboard", icon: LayoutDashboard },
  { href: "/admin/items", labelKey: "items", icon: Package },
  { href: "/admin/customers", labelKey: "customers", icon: Users },
  { href: "/admin/sales", labelKey: "sales", icon: ShoppingBag },
  { href: "/admin/lists", labelKey: "lists", icon: List },
  { href: "/admin/categories", labelKey: "categories", icon: FolderOpen },
  { href: "/admin/tags", labelKey: "tags", icon: Tag },
]

// Primary tabs shown in the bottom bar (most used)
const BOTTOM_TAB_KEYS: NavItem["labelKey"][] = ["dashboard", "items", "customers", "sales"]

interface AdminShellProps {
  children: React.ReactNode
}

export function AdminShell({ children }: AdminShellProps) {
  const t = useTranslations("admin.nav")
  const tAdmin = useTranslations("admin")
  const router = useRouter()
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    toast.success(tAdmin("signedOut"))
    router.replace("/admin/login")
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href)

  // Desktop sidebar nav content (all items)
  const sidebarNav = (
    <nav className="flex flex-col gap-0.5 p-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150",
              isActive(item.href)
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {t(item.labelKey)}
          </Link>
        )
      })}
    </nav>
  )

  const sidebarHeader = (
    <div className="flex h-14 items-center px-5 border-b border-border/40">
      <div className="flex items-center gap-2">
        <Image src="/logo.png" alt="Garage Sale" width={28} height={28} className="rounded-lg" />
        <span className="font-serif font-semibold text-sm tracking-tight text-foreground">
          {tAdmin("title")}
        </span>
      </div>
    </div>
  )

  const sidebarFooter = (
    <div className="border-t border-border/40 p-3 space-y-1">
      <Link
        href="/"
        target="_blank"
        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
      >
        <ExternalLink className="h-4 w-4 shrink-0" />
        View Public Site
      </Link>
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
        onClick={handleSignOut}
      >
        <LogOut className="h-4 w-4" />
        {tAdmin("signOut")}
      </Button>
    </div>
  )

  const primaryTabs = NAV_ITEMS.filter((item) => BOTTOM_TAB_KEYS.includes(item.labelKey))
  const moreTabs = NAV_ITEMS.filter((item) => !BOTTOM_TAB_KEYS.includes(item.labelKey))

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 border-r border-border/40 bg-card shrink-0">
        {sidebarHeader}
        <div className="flex-1 overflow-y-auto">{sidebarNav}</div>
        {sidebarFooter}
      </aside>

      {/* "More" sheet overlay (mobile) */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMoreOpen(false)}
        />
      )}
      {/* "More" sheet (mobile) */}
      <div
        className={cn(
          "fixed bottom-0 inset-x-0 z-50 bg-card border-t border-border/40 rounded-t-2xl transition-transform duration-200 lg:hidden",
          moreOpen ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <span className="text-sm font-semibold">{tAdmin("title")}</span>
          <Button variant="ghost" size="icon-sm" onClick={() => setMoreOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <nav className="flex flex-col gap-0.5 p-3 pb-safe">
          {moreTabs.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all",
                  isActive(item.href)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {t(item.labelKey)}
              </Link>
            )
          })}
          <Link
            href="/"
            target="_blank"
            onClick={() => setMoreOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
          >
            <ExternalLink className="h-5 w-5 shrink-0" />
            View Public Site
          </Link>
          <button
            onClick={() => {
              setMoreOpen(false)
              handleSignOut()
            }}
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all w-full text-left"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {tAdmin("signOut")}
          </button>
        </nav>
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Compact top bar — only logo on mobile, nothing on desktop (sidebar handles it) */}
        <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-border/40 bg-background/95 backdrop-blur px-4 lg:hidden">
          <div className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="Garage Sale"
              width={22}
              height={22}
              className="rounded-md"
            />
            <span className="font-serif font-semibold text-sm tracking-tight text-foreground">
              {tAdmin("title")}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 pb-24 lg:pb-6">{children}</main>
      </div>

      {/* Bottom tab bar (mobile only) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-end bg-card/95 backdrop-blur border-t border-border/40 lg:hidden safe-area-bottom">
        {primaryTabs.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-2.5 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.5]")} />
              <span className="leading-none">{t(item.labelKey)}</span>
            </Link>
          )
        })}
        {/* More button */}
        <button
          onClick={() => setMoreOpen(true)}
          className={cn(
            "flex flex-col items-center justify-center gap-1 flex-1 py-2.5 text-[10px] font-medium transition-colors",
            moreOpen ? "text-primary" : "text-muted-foreground",
          )}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="leading-none">More</span>
        </button>
      </nav>
    </div>
  )
}
