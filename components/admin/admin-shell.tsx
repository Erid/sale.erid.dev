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
  Menu,
  X,
  ExternalLink,
  Users,
  ShoppingBag,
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

interface AdminShellProps {
  children: React.ReactNode
}

export function AdminShell({ children }: AdminShellProps) {
  const t = useTranslations("admin.nav")
  const tAdmin = useTranslations("admin")
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    toast.success(tAdmin("signedOut"))
    router.replace("/admin/login")
  }

  const navContent = (
    <nav className="flex flex-col gap-0.5 p-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const isActive =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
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
        <Image
          src="/logo.png"
          alt="Garage Sale"
          width={28}
          height={28}
          className="rounded-lg"
        />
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

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 border-r border-border/40 bg-card shrink-0">
        {sidebarHeader}
        <div className="flex-1 overflow-y-auto">{navContent}</div>
        {sidebarFooter}
      </aside>

      {/* Mobile overlay sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col w-56 border-r border-border/40 bg-card transition-transform duration-200 lg:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between px-4 border-b border-border/40">
          <span className="font-serif font-semibold text-sm tracking-tight">
            {tAdmin("title")}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto">{navContent}</div>
        {sidebarFooter}
      </aside>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border/40 bg-background/95 backdrop-blur px-4">
          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex-1" />
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
