"use client"

import { useState } from "react"
import { Check, Clock } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Chip } from "@/components/chip"
import { Price } from "@/components/price"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { setFulfillmentStatus, setPaymentStatus } from "@/features/sales/actions"
import { elapsed, nextStep, waitingSince } from "@/features/sales/progress"
import type { SaleRow } from "@/features/sales/queries"
import { useSaleAction } from "@/features/sales/use-sale-action"
import { Link } from "@/i18n/navigation"
import { formatDate } from "@/lib/format-date"

const TABS = ["all", "payment", "delivery", "answer"] as const
const TONE = { payment: "urgent", delivery: "amber", answer: "secondary" } as const

interface FollowUpQueueProps {
  /** The longest waiting first. */
  sales: SaleRow[]
  /** When the server read them, so that it and the browser agree on how long each has waited. */
  now: Date
}

/** Every request and sale that needs something from the seller, in one list with a filter. */
export function FollowUpQueue({ sales, now }: FollowUpQueueProps) {
  const t = useTranslations("admin.dashboard")
  const [tab, setTab] = useState<(typeof TABS)[number]>("all")
  const inTab = (key: typeof tab) =>
    key === "all" ? sales : sales.filter((sale) => nextStep(sale) === key)
  const shown = inTab(tab)

  return (
    <section aria-label={t("title")} className="min-w-0 space-y-2.5">
      <div className="no-scrollbar -mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 py-0.5 lg:mx-0 lg:px-0">
        {TABS.map((key) => (
          <Chip key={key} active={tab === key} onClick={() => setTab(key)}>
            {t(`tabs.${key}`)} ({inTab(key).length})
          </Chip>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-6.5 text-center text-[13.5px] text-muted-foreground shadow-soft">
          {sales.length === 0 ? t("allCaughtUp") : t("noneInTab")}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {shown.map((sale) => (
            <FollowUp key={sale.id} sale={sale} now={now} />
          ))}
        </ul>
      )}
    </section>
  )
}

function FollowUp({ sale, now }: { sale: SaleRow; now: Date }) {
  const t = useTranslations("admin.dashboard")
  const tActions = useTranslations("admin.saleActions")
  const locale = useLocale()
  const { isPending, run } = useSaleAction()
  const isPaid = sale.payment_status === "paid"
  const isDelivered = sale.fulfillment_status === "delivered"
  const isOpen = sale.state === "open"
  const step = nextStep(sale) ?? "answer"
  const since = waitingSince(sale)
  const { unit, count } = elapsed(since.at, now)

  return (
    <li className="flex flex-col gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-3 shadow-soft sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={TONE[step]} className="font-mono text-[10.5px] font-bold">
            <Clock />
            {t(unit === "days" ? "waitingDays" : "waitingHours", { count })}
          </Badge>
          <span className="text-[11px] font-semibold text-muted-foreground">
            {t(`steps.${step}`)}
          </span>
        </div>
        <p className="mt-1 text-[13.5px] leading-snug font-bold">
          <Link href={`/admin/items/${sale.item_id}`} className="hover:underline">
            {sale.item.name}
          </Link>{" "}
          <Price
            amount={sale.item.price}
            currency={sale.item.currency}
            className="font-mono whitespace-nowrap text-primary"
          />
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {sale.customer ? (
            <Link href={`/admin/customers/${sale.customer.id}`} className="hover:underline">
              {sale.customer.name}
            </Link>
          ) : (
            tActions("noCustomer")
          )}{" "}
          · {t(`since.${since.step}`, { date: formatDate(since.at, locale) })}
        </p>
      </div>
      {/* The second of the two steps also turns a request into a sale. */}
      <div className="flex shrink-0 gap-2">
        {!isPaid && (
          <Button
            className="text-xs"
            disabled={isPending}
            onClick={() =>
              run(
                () => setPaymentStatus(sale.id, "paid"),
                isOpen && isDelivered ? t("markedSold") : t("markedPaid"),
              )
            }
          >
            <Check />
            {tActions("markPaid")}
          </Button>
        )}
        {!isDelivered && (
          <Button
            variant="outline"
            className="text-xs"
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
