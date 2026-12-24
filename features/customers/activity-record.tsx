"use client"

import { useLocale, useTranslations } from "next-intl"
import { Package } from "lucide-react"
import { Price } from "@/components/catalog/price"
import { SaleActions } from "@/features/sales/sale-actions"
import { FulfillmentBadge, PaymentBadge, SaleStateBadge } from "@/features/sales/sale-badges"
import { Link } from "@/i18n/navigation"
import { formatDate } from "@/lib/format-date"
import type { CustomerRecord } from "./queries"

/** One requested or bought item, with the next steps the seller can take. */
export function ActivityRecord({ record }: { record: CustomerRecord }) {
  const t = useTranslations("admin.customerDetail")
  const locale = useLocale()
  const { item } = record

  return (
    <div className="rounded-xl border border-border/50 bg-card p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Package className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="min-w-0">
            <Link
              href={`/i/${item.slug}`}
              className="font-medium text-sm hover:text-primary transition-colors truncate block"
            >
              {item.name}
            </Link>
            <Price
              amount={item.price}
              currency={item.currency}
              className="text-xs text-muted-foreground"
            />
          </div>
        </div>
        <div className="flex gap-1.5 shrink-0">
          <SaleStateBadge state={record.state} />
        </div>
      </div>

      {/* Sub-statuses */}
      {(record.state === "open" || record.state === "sold") && (
        <div className="flex gap-2 flex-wrap">
          <PaymentBadge status={record.payment_status} />
          <FulfillmentBadge status={record.fulfillment_status} />
        </div>
      )}

      {/* Notes */}
      {record.notes && <p className="text-xs text-muted-foreground italic">{record.notes}</p>}

      {/* Dates */}
      <p className="text-xs text-muted-foreground">
        {t("requested")} {formatDate(record.requested_at, locale)}
        {record.sold_at && ` · ${t("sold")} ${formatDate(record.sold_at, locale)}`}
        {record.cancelled_at &&
          ` · ${t("cancelled_on")} ${formatDate(record.cancelled_at, locale)}`}
        {record.refunded_at && ` · ${t("refunded_on")} ${formatDate(record.refunded_at, locale)}`}
      </p>

      <SaleActions sale={record} />
    </div>
  )
}
