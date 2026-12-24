import { useTranslations } from "next-intl"
import {
  AlertCircle,
  CheckCircle,
  Clock,
  CreditCard,
  DollarSign,
  List,
  MessageSquare,
  Package,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react"
import { Price } from "@/components/catalog/price"
import { buttonVariants } from "@/components/ui/button"
import type { CollectionRevenue } from "@/features/collections/queries"
import { nextStep } from "@/features/sales/progress"
import type { SaleRow } from "@/features/sales/queries"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { FollowUpSection } from "./follow-up-section"
import type { DashboardTotals } from "./queries"
import { AmountCard, CountCard } from "./total-cards"

interface DashboardProps {
  totals: DashboardTotals
  /** The longest waiting first. */
  followUps: SaleRow[]
  revenue: CollectionRevenue[]
}

/** The seller's start page: what is in stock, what came in and what to do next. */
export function Dashboard({ totals, followUps, revenue }: DashboardProps) {
  const t = useTranslations("admin")
  const td = useTranslations("admin.dashboard")
  const waitingFor = (step: "payment" | "delivery" | "answer") =>
    followUps.filter((sale) => nextStep(sale) === step)

  return (
    <div className="space-y-8 max-w-5xl pb-20 lg:pb-0">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {t("nav.dashboard")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t("stats.itemSummary", { count: totals.items })} ·{" "}
          {t("stats.byCurrencyCount", {
            usd: totals.itemsByCurrency.USD,
            crc: totals.itemsByCurrency.CRC,
          })}
        </p>
      </div>

      <section>
        <SectionTitle>{td("inventory")}</SectionTitle>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <CountCard
            title={t("stats.available")}
            count={totals.available}
            icon={ShoppingCart}
            tone="sage"
          />
          <CountCard
            title={t("stats.requested")}
            count={totals.requested}
            icon={Clock}
            tone="amber"
          />
          <CountCard title={t("stats.sold")} count={totals.sold} icon={CheckCircle} tone="stone" />
          <CountCard title={t("stats.totalItems")} count={totals.items} icon={Package} />
          <CountCard title={t("stats.totalCustomers")} count={totals.customers} icon={Users} />
          <CountCard
            title={t("stats.needsFollowUp")}
            count={followUps.length}
            icon={AlertCircle}
            tone="terracotta"
          />
        </div>
      </section>

      <section>
        <SectionTitle>{td("financial")}</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <AmountCard
            title={t("stats.paidRevenue")}
            amounts={totals.collected}
            description={t("stats.paidRevenueHint")}
            icon={CheckCircle}
            tone="sage"
          />
          <AmountCard
            title={t("stats.toCollect")}
            amounts={totals.toCollect}
            description={t("stats.toCollectHint")}
            icon={CreditCard}
            tone="terracotta"
          />
          <AmountCard
            title={t("stats.toDeliver")}
            amounts={totals.toDeliver}
            description={t("stats.toDeliverHint")}
            icon={Truck}
            tone="amber"
          />
        </div>
      </section>

      <section>
        <SectionTitle>{td("followUp")}</SectionTitle>
        {followUps.length === 0 ? (
          <div className="rounded-2xl border border-border/50 bg-card shadow-soft px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">{td("followUpEmpty")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <FollowUpSection
              title={td("awaitingPayment")}
              description={td("awaitingPaymentDesc")}
              sales={waitingFor("payment")}
              tone="terracotta"
              icon={<CreditCard />}
            />
            <FollowUpSection
              title={td("paidAwaitingDelivery")}
              description={td("paidAwaitingDeliveryDesc")}
              sales={waitingFor("delivery")}
              tone="amber"
              icon={<Truck />}
            />
            <FollowUpSection
              title={td("requestedNoAction")}
              description={td("requestedNoActionDesc")}
              sales={waitingFor("answer")}
              tone="stone"
              icon={<MessageSquare />}
            />
          </div>
        )}
      </section>

      <section>
        <div className="flex items-start justify-between">
          <SectionTitle>{td("listRevenue")}</SectionTitle>
          <Link href="/admin/lists" className="text-xs text-primary hover:underline">
            {td("viewAll")}
          </Link>
        </div>
        <CollectionRevenueList revenue={revenue} />
      </section>

      <section className="flex flex-wrap gap-3">
        <Link
          href="/admin/items/new"
          className={cn(buttonVariants({ variant: "pill" }), "gap-1.5")}
        >
          <Package className="h-4 w-4" />
          {t("itemsPage.new")}
        </Link>
        <Link
          href="/admin/customers"
          className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
        >
          <Users className="h-4 w-4" />
          {t("nav.customers")}
        </Link>
        <Link
          href="/admin/sales"
          className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
        >
          <DollarSign className="h-4 w-4" />
          {t("nav.sales")}
        </Link>
        <Link
          href="/admin/lists"
          className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
        >
          <List className="h-4 w-4" />
          {t("nav.lists")}
        </Link>
        <Link
          href="/"
          target="_blank"
          className={cn(buttonVariants({ variant: "pill-outline" }), "gap-1.5")}
        >
          <TrendingUp className="h-4 w-4" />
          {t("viewPublicSite")}
        </Link>
      </section>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
      {children}
    </h2>
  )
}

/** Collections that have earned anything. */
function CollectionRevenueList({ revenue }: { revenue: CollectionRevenue[] }) {
  const t = useTranslations("admin.dashboard")
  const earning = revenue.filter(({ paidRevenue }) => paidRevenue.USD > 0 || paidRevenue.CRC > 0)

  return (
    <div className="rounded-2xl border border-border/50 bg-card shadow-soft divide-y divide-border/40">
      {earning.length === 0 && (
        <p className="px-4 py-4 text-sm text-muted-foreground">{t("listRevenueEmpty")}</p>
      )}
      {earning.map(({ id, name, paidRevenue }) => (
        <div key={id} className="flex items-center gap-3 px-4 py-3">
          <Link
            href={`/admin/lists/${id}`}
            className="flex-1 text-sm font-medium hover:underline truncate"
          >
            {name}
          </Link>
          {(["USD", "CRC"] as const).map(
            (currency) =>
              paidRevenue[currency] > 0 && (
                <Price
                  key={currency}
                  amount={paidRevenue[currency]}
                  currency={currency}
                  className="shrink-0 text-sm font-semibold"
                />
              ),
          )}
        </div>
      ))}
    </div>
  )
}
