import { useLocale, useTranslations } from "next-intl"
import { History, User } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { formatDate } from "@/lib/format-date"
import type { ItemSale } from "./queries"
import { FulfillmentBadge, PaymentBadge, SaleStateBadge } from "./sale-badges"

/** Everyone who requested or bought an item, for sellers on the item's public page. */
export function ItemHistory({ sales }: { sales: ItemSale[] }) {
  const t = useTranslations("item.history")
  const tActions = useTranslations("admin.saleActions")
  const locale = useLocale()

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("title")}
        </h3>
      </div>

      <div className="space-y-2">
        {sales.map((sale) => (
          <div
            key={sale.id}
            className="rounded-xl border border-border/50 bg-card px-3 py-2.5 flex items-start gap-3"
          >
            <div className="flex-1 min-w-0 space-y-0.5">
              {sale.customer ? (
                <Link
                  href={`/admin/customers/${sale.customer.id}`}
                  className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors"
                >
                  <User className="h-3 w-3 text-muted-foreground shrink-0" />
                  <span className="truncate">{sale.customer.name}</span>
                </Link>
              ) : (
                <p className="text-sm text-muted-foreground">{tActions("noCustomer")}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {formatDate(sale.requested_at, locale)}
                {sale.sold_at && ` · ${t("sold", { date: formatDate(sale.sold_at, locale) })}`}
                {sale.cancelled_at &&
                  ` · ${t("cancelled", { date: formatDate(sale.cancelled_at, locale) })}`}
                {sale.refunded_at &&
                  ` · ${t("refunded", { date: formatDate(sale.refunded_at, locale) })}`}
              </p>
              {(sale.state === "sold" || sale.state === "open") && (
                <div className="flex gap-1.5 pt-0.5 flex-wrap">
                  <PaymentBadge status={sale.payment_status} />
                  <FulfillmentBadge status={sale.fulfillment_status} />
                </div>
              )}
              {sale.notes && <p className="text-xs text-muted-foreground italic">{sale.notes}</p>}
            </div>
            <SaleStateBadge state={sale.state} />
          </div>
        ))}
      </div>
    </div>
  )
}
