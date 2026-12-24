import Link from "next/link"
import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { SaleStateBadge } from "@/components/sale-state-badge"
import { History, User } from "lucide-react"
import type { CustomerItem } from "@/lib/catalog/types"

interface AdminItemHistoryProps {
  records: CustomerItem[]
  locale: string
}

function formatDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === "es" ? "es-CR" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export function AdminItemHistory({ records, locale }: AdminItemHistoryProps) {
  const t = useTranslations("item")
  if (records.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("history.title")}
        </h3>
      </div>

      <div className="space-y-2">
        {records.map((record) => {
          const customer = record.customer
          return (
            <div
              key={record.id}
              className="rounded-xl border border-border/50 bg-card px-3 py-2.5 flex items-start gap-3"
            >
              <div className="flex-1 min-w-0 space-y-0.5">
                {customer ? (
                  <Link
                    href={`/${locale}/admin/customers/${customer.id}`}
                    className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors"
                  >
                    <User className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span className="truncate">{customer.name}</span>
                  </Link>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    {t("history.unknownCustomer")}
                  </span>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatDate(record.requested_at, locale)}
                  {record.sold_at &&
                    ` · ${t("history.sold", { date: formatDate(record.sold_at, locale) })}`}
                  {record.cancelled_at &&
                    ` · ${t("history.cancelled", { date: formatDate(record.cancelled_at, locale) })}`}
                  {record.refunded_at &&
                    ` · ${t("history.refunded", { date: formatDate(record.refunded_at, locale) })}`}
                </p>
                {(record.state === "sold" || record.state === "open") && (
                  <div className="flex gap-1.5 pt-0.5 flex-wrap">
                    <Badge
                      variant={record.payment_status === "paid" ? "sage" : "secondary"}
                      className="text-xs"
                    >
                      {t(`payment.${record.payment_status}`)}
                    </Badge>
                    <Badge
                      variant={record.fulfillment_status === "delivered" ? "sage" : "secondary"}
                      className="text-xs"
                    >
                      {t(`fulfillment.${record.fulfillment_status}`)}
                    </Badge>
                  </div>
                )}
                {record.notes && (
                  <p className="text-xs text-muted-foreground italic">{record.notes}</p>
                )}
              </div>
              <SaleStateBadge state={record.state} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
