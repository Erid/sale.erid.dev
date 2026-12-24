"use client"

import { useState, type ReactNode } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Price } from "@/components/catalog/price"
import { Button } from "@/components/ui/button"
import { setFulfillmentStatus, setPaymentStatus } from "@/features/sales/actions"
import type { SaleRow } from "@/features/sales/queries"
import { useSaleAction } from "@/features/sales/use-sale-action"
import { Link } from "@/i18n/navigation"
import { formatDate } from "@/lib/format-date"
import { cn } from "@/lib/utils"

const TONES = {
  terracotta: { icon: "text-terracotta", count: "bg-terracotta/10 text-terracotta" },
  amber: { icon: "text-amber-warm-fg", count: "bg-amber-warm/10 text-amber-warm-fg" },
  stone: { icon: "text-stone-fg", count: "bg-stone text-stone-fg" },
}

interface FollowUpSectionProps {
  title: string
  description: string
  sales: SaleRow[]
  tone: keyof typeof TONES
  icon: ReactNode
}

/** Requests and sales waiting for the same step. The title folds the list. */
export function FollowUpSection({ title, description, sales, tone, icon }: FollowUpSectionProps) {
  const t = useTranslations("admin.dashboard")
  const [open, setOpen] = useState(true)

  return (
    <div className="rounded-2xl border border-border/50 bg-card shadow-soft overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left"
      >
        <span className={cn("shrink-0 [&>svg]:size-4", TONES[tone].icon)}>{icon}</span>
        <span className="flex-1 text-sm font-medium">{title}</span>
        <span
          className={cn(
            "text-xs",
            sales.length > 0
              ? ["font-semibold px-2 py-0.5 rounded-full", TONES[tone].count]
              : "text-muted-foreground",
          )}
        >
          {sales.length}
        </span>
      </button>
      {open && (
        <div className="border-t border-border/40">
          <p className="px-4 py-2 text-xs text-muted-foreground bg-muted/30">
            {sales.length > 0 ? description : t("allClear")}
          </p>
          <ul className="divide-y divide-border/40">
            {sales.map((sale) => (
              <FollowUp key={sale.id} sale={sale} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function FollowUp({ sale }: { sale: SaleRow }) {
  const t = useTranslations("admin.dashboard")
  const tActions = useTranslations("admin.saleActions")
  const locale = useLocale()
  const { isPending, run } = useSaleAction()
  const isPaid = sale.payment_status === "paid"
  const isDelivered = sale.fulfillment_status === "delivered"
  const isOpen = sale.state === "open"

  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/admin/items/${sale.item_id}`}
            className="text-sm font-medium truncate hover:underline"
          >
            {sale.item.name}
          </Link>
          <Price
            amount={sale.item.price}
            currency={sale.item.currency}
            className="text-sm text-muted-foreground shrink-0"
          />
        </div>
        <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
          {sale.customer ? (
            <Link
              href={`/admin/customers/${sale.customer.id}`}
              className="hover:underline truncate"
            >
              {sale.customer.name}
            </Link>
          ) : (
            <span>{tActions("noCustomer")}</span>
          )}
          <span aria-hidden>·</span>
          <span>{formatDate(sale.requested_at, locale)}</span>
        </div>
      </div>
      {/* The second of the two steps also turns a request into a sale. */}
      <div className="flex items-center gap-2 shrink-0">
        {!isPaid && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() =>
              run(
                () => setPaymentStatus(sale.id, "paid"),
                isOpen && isDelivered ? t("markedSold") : t("markedPaid"),
              )
            }
          >
            {tActions("markPaid")}
          </Button>
        )}
        {!isDelivered && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() =>
              run(
                () => setFulfillmentStatus(sale.id, "delivered"),
                isOpen && isPaid ? t("markedSold") : t("markedDelivered"),
              )
            }
          >
            {tActions("markDelivered")}
          </Button>
        )}
      </div>
    </li>
  )
}
