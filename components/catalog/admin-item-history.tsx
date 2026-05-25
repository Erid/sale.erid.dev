import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Price } from "@/components/catalog/price"
import { History, User } from "lucide-react"
import type { CustomerItem } from "@/lib/catalog/types"

interface AdminItemHistoryProps {
  records: CustomerItem[]
  locale: string
}

function formatDate(iso: string | null, locale: string) {
  if (!iso) return null
  return new Date(iso).toLocaleDateString(locale === "es" ? "es-CR" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function StateBadge({ state }: { state: string }) {
  switch (state) {
    case "open":
      return (
        <Badge variant="amber" className="text-xs shrink-0">
          Requested
        </Badge>
      )
    case "sold":
      return (
        <Badge variant="stone" className="text-xs shrink-0">
          Sold
        </Badge>
      )
    case "refunded":
      return (
        <Badge
          variant="outline"
          className="text-xs shrink-0 border-purple-300 text-purple-700 bg-purple-50"
        >
          Refunded
        </Badge>
      )
    default:
      return (
        <Badge variant="secondary" className="text-xs shrink-0">
          Cancelled
        </Badge>
      )
  }
}

export function AdminItemHistory({ records, locale }: AdminItemHistoryProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Request History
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
                    Unknown customer
                  </span>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatDate(record.requested_at, locale)}
                  {record.sold_at &&
                    ` · sold ${formatDate(record.sold_at, locale)}`}
                  {record.cancelled_at &&
                    ` · cancelled ${formatDate(record.cancelled_at, locale)}`}
                  {record.refunded_at &&
                    ` · refunded ${formatDate(record.refunded_at, locale)}`}
                </p>
                {(record.state === "sold" || record.state === "open") && (
                  <div className="flex gap-1.5 pt-0.5 flex-wrap">
                    <Badge
                      variant={
                        record.payment_status === "paid" ? "sage" : "secondary"
                      }
                      className="text-xs"
                    >
                      {record.payment_status === "paid" ? "Paid" : "Unpaid"}
                    </Badge>
                    <Badge
                      variant={
                        record.fulfillment_status === "delivered"
                          ? "sage"
                          : "secondary"
                      }
                      className="text-xs"
                    >
                      {record.fulfillment_status === "delivered"
                        ? "Delivered"
                        : "Pending pickup"}
                    </Badge>
                  </div>
                )}
                {record.notes && (
                  <p className="text-xs text-muted-foreground italic">
                    {record.notes}
                  </p>
                )}
              </div>
              <StateBadge state={record.state} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Compact inline price — used if we ever want to show price in history row
export { Price }
