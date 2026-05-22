import { getTranslations, setRequestLocale } from "next-intl/server"
import Link from "next/link"
import { getDashboardStats } from "@/lib/admin/queries"
import { buttonVariants } from "@/components/ui/button"
import {
  Package,
  List,
  TrendingUp,
  ShoppingCart,
  CheckCircle,
  Truck,
  DollarSign,
  BarChart3,
  Clock,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Price } from "@/components/catalog/price"

type Props = {
  params: Promise<{ locale: string }>
}

interface StatCardProps {
  title: string
  value: string | number
  description?: string
  icon: React.ElementType
  tone?: "terracotta" | "sage" | "amber" | "stone" | "ink"
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "ink",
}: StatCardProps) {
  const iconBg: Record<string, string> = {
    terracotta: "bg-terracotta/10 text-terracotta",
    sage: "bg-sage text-sage-fg",
    amber: "bg-amber-warm text-amber-warm-fg",
    stone: "bg-stone text-stone-fg",
    ink: "bg-muted text-muted-foreground",
  }

  return (
    <div className="rounded-2xl border border-border/50 bg-card p-4 shadow-soft space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <div className={cn("rounded-lg p-1.5", iconBg[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="font-serif text-3xl font-semibold text-foreground">{value}</p>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  )
}

interface RevenueCardProps {
  title: string
  usdAmount: number
  crcAmount: number
  description: string
  icon: React.ElementType
  tone?: "terracotta" | "sage" | "amber"
}

function RevenueCard({
  title,
  usdAmount,
  crcAmount,
  description,
  icon: Icon,
  tone = "terracotta",
}: RevenueCardProps) {
  const iconBg: Record<string, string> = {
    terracotta: "bg-terracotta/10 text-terracotta",
    sage: "bg-sage text-sage-fg",
    amber: "bg-amber-warm text-amber-warm-fg",
  }

  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5 shadow-soft space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <div className={cn("rounded-lg p-1.5", iconBg[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="space-y-1">
        <Price
          amount={usdAmount}
          currency="USD"
          className="block font-serif text-2xl font-bold text-foreground"
        />
        <Price
          amount={crcAmount}
          currency="CRC"
          className="block text-sm text-muted-foreground"
        />
      </div>
      <p className="text-xs text-muted-foreground border-t border-border/40 pt-3">
        {description}
      </p>
    </div>
  )
}

export default async function AdminDashboardPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [stats, t] = await Promise.all([
    getDashboardStats(),
    getTranslations({ locale, namespace: "admin" }),
  ])

  const byCurrencyCount = t("stats.byCurrencyCount", {
    usd: stats.byCurrency.USD.itemCount,
    crc: stats.byCurrency.CRC.itemCount,
  })

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {t("nav.dashboard")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {stats.totalItems} items in inventory · {byCurrencyCount}
        </p>
      </div>

      {/* Inventory stats */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
          Inventory
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
          <StatCard
            title={t("stats.totalItems")}
            value={stats.totalItems}
            icon={Package}
            tone="ink"
          />
          <StatCard
            title={t("stats.available")}
            value={stats.available}
            icon={ShoppingCart}
            tone="sage"
          />
          <StatCard
            title={t("stats.requested")}
            value={stats.requested}
            icon={Clock}
            tone="amber"
          />
          <StatCard
            title={t("stats.sold")}
            value={stats.sold}
            icon={CheckCircle}
            tone="stone"
          />
          <StatCard
            title={t("stats.paid")}
            value={stats.paid}
            icon={DollarSign}
            tone="sage"
          />
          <StatCard
            title={t("stats.delivered")}
            value={stats.delivered}
            icon={Truck}
            tone="terracotta"
          />
        </div>
      </section>

      {/* Revenue stats */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
          Revenue
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <RevenueCard
            title={t("stats.inventoryValue")}
            usdAmount={stats.byCurrency.USD.inventoryValue}
            crcAmount={stats.byCurrency.CRC.inventoryValue}
            description="Non-sold items at listed price"
            icon={BarChart3}
            tone="terracotta"
          />
          <RevenueCard
            title={t("stats.paidRevenue")}
            usdAmount={stats.byCurrency.USD.paidRevenue}
            crcAmount={stats.byCurrency.CRC.paidRevenue}
            description="Items with payment confirmed"
            icon={CheckCircle}
            tone="sage"
          />
          <RevenueCard
            title={t("stats.pendingRevenue")}
            usdAmount={stats.byCurrency.USD.pendingRevenue}
            crcAmount={stats.byCurrency.CRC.pendingRevenue}
            description="Requested but not yet paid"
            icon={Clock}
            tone="amber"
          />
        </div>
      </section>

      {/* Quick actions */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
          Quick Actions
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/${locale}/admin/items/new`}
            className={cn(buttonVariants({ variant: "pill" }), "gap-1.5")}
          >
            <Package className="h-4 w-4" />
            New Item
          </Link>
          <Link
            href={`/${locale}/admin/items`}
            className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
          >
            <Package className="h-4 w-4" />
            {t("nav.items")}
          </Link>
          <Link
            href={`/${locale}/admin/lists`}
            className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
          >
            <List className="h-4 w-4" />
            {t("nav.lists")}
          </Link>
          <Link
            href={`/${locale}`}
            target="_blank"
            className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
          >
            <TrendingUp className="h-4 w-4" />
            View Public Site
          </Link>
        </div>
      </section>
    </div>
  )
}
