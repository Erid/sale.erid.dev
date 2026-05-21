import { getTranslations, setRequestLocale } from "next-intl/server"
import Link from "next/link"
import { getDashboardStats } from "@/lib/admin/queries"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { Package, List, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { Price } from "@/components/catalog/price"

type Props = {
  params: Promise<{ locale: string }>
}

interface StatCardProps {
  title: string
  value: string | number
  description?: string
}

function StatCard({ title, value, description }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("nav.dashboard")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {stats.totalItems} items in inventory
        </p>
      </div>

      {/* Status stats */}
      <section>
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Inventory
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard
            title={t("stats.totalItems")}
            value={stats.totalItems}
            description={byCurrencyCount}
          />
          <StatCard
            title={t("stats.available")}
            value={stats.available}
          />
          <StatCard title={t("stats.requested")} value={stats.requested} />
          <StatCard title={t("stats.sold")} value={stats.sold} />
          <StatCard title={t("stats.paid")} value={stats.paid} />
          <StatCard title={t("stats.delivered")} value={stats.delivered} />
        </div>
      </section>

      {/* Revenue stats */}
      <section>
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Revenue
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("stats.inventoryValue")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-0.5">
              <Price
                amount={stats.byCurrency.USD.inventoryValue}
                currency="USD"
                className="block text-2xl font-bold"
              />
              <Price
                amount={stats.byCurrency.CRC.inventoryValue}
                currency="CRC"
                className="block text-base text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground pt-1">
                Non-sold items at listed price
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("stats.paidRevenue")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-0.5">
              <Price
                amount={stats.byCurrency.USD.paidRevenue}
                currency="USD"
                className="block text-2xl font-bold"
              />
              <Price
                amount={stats.byCurrency.CRC.paidRevenue}
                currency="CRC"
                className="block text-base text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground pt-1">
                Items with payment confirmed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("stats.pendingRevenue")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-0.5">
              <Price
                amount={stats.byCurrency.USD.pendingRevenue}
                currency="USD"
                className="block text-2xl font-bold"
              />
              <Price
                amount={stats.byCurrency.CRC.pendingRevenue}
                currency="CRC"
                className="block text-base text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground pt-1">
                Requested but not yet paid
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Quick actions */}
      <section>
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/${locale}/admin/items/new`}
            className={cn(buttonVariants(), "gap-1.5")}
          >
            <Package className="h-4 w-4" />
            New Item
          </Link>
          <Link
            href={`/${locale}/admin/items`}
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <Package className="h-4 w-4" />
            {t("nav.items")}
          </Link>
          <Link
            href={`/${locale}/admin/lists`}
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <List className="h-4 w-4" />
            {t("nav.lists")}
          </Link>
          <Link
            href={`/${locale}`}
            target="_blank"
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <TrendingUp className="h-4 w-4" />
            View Public Site
          </Link>
        </div>
      </section>
    </div>
  )
}
