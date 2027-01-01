import { Plus } from "lucide-react"
import { useNow, useTranslations } from "next-intl"
import { PageHeader } from "@/components/page-header"
import { Price } from "@/components/price"
import { buttonVariants } from "@/components/ui/button"
import type { CollectionRevenue } from "@/features/collections/queries"
import type { SaleRow } from "@/features/sales/queries"
import { Link } from "@/i18n/navigation"
import { CURRENCIES } from "@/lib/domain"
import { cn } from "@/lib/utils"
import { FinancialTotals } from "./financial-totals"
import { FollowUpQueue } from "./follow-up-queue"
import type { DashboardTotals } from "./queries"

interface DashboardProps {
  totals: DashboardTotals
  /** The longest waiting first. */
  followUps: SaleRow[]
  revenue: CollectionRevenue[]
}

/** The seller's start page: what to do next, then what came in and what is in stock. */
export function Dashboard({ totals, followUps, revenue }: DashboardProps) {
  const t = useTranslations("admin")
  const now = useNow()

  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.description")}
        action={
          <Link
            href="/admin/items/new"
            className={cn(buttonVariants({ variant: "outline" }), "text-xs max-sm:w-9 max-sm:px-0")}
          >
            <Plus />
            <span className="max-sm:sr-only">{t("itemsPage.new")}</span>
          </Link>
        }
      />
      <div className="grid items-start gap-3.5 lg:grid-cols-[1.55fr_1fr] lg:gap-5.5">
        <FollowUpQueue sales={followUps} now={now} />
        <div className="min-w-0 space-y-3.5">
          <FinancialTotals totals={totals} />
          <RevenueByCollection revenue={revenue} />
        </div>
      </div>
    </div>
  )
}

/** Collections that have earned anything. */
function RevenueByCollection({ revenue }: { revenue: CollectionRevenue[] }) {
  const t = useTranslations("admin.dashboard")
  const earning = revenue.filter(({ paidRevenue }) => paidRevenue.USD > 0 || paidRevenue.CRC > 0)

  return (
    <section className="rounded-2xl border border-border bg-card p-3.5 shadow-soft">
      <h2 className="label-mono">{t("listRevenue")}</h2>
      {earning.length === 0 ? (
        <p className="mt-2 text-[13px] text-muted-foreground">{t("listRevenueEmpty")}</p>
      ) : (
        <ul className="mt-1 divide-y divide-border">
          {earning.map(({ id, name, paidRevenue }) => (
            <li key={id} className="flex items-baseline gap-3 py-2 text-[13px] last:pb-0">
              <Link
                href={`/admin/lists/${id}`}
                className="flex-1 truncate font-semibold hover:underline"
              >
                {name}
              </Link>
              {CURRENCIES.filter((currency) => paidRevenue[currency] > 0).map((currency) => (
                <Price
                  key={currency}
                  amount={paidRevenue[currency]}
                  currency={currency}
                  className="shrink-0 font-mono font-bold"
                />
              ))}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
