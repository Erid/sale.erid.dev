import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import type { CustomerItemState, FulfillmentStatus, PaymentStatus } from "@/lib/domain"

const TONE = {
  open: "amber",
  sold: "stone",
  cancelled: "secondary",
  refunded: "outline",
} as const satisfies Record<CustomerItemState, string>

export function SaleStateBadge({ state }: { state: CustomerItemState }) {
  const t = useTranslations("item.state")
  return <Badge variant={TONE[state]}>{t(state)}</Badge>
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const t = useTranslations("item.payment")
  return (
    <Badge variant={status === "paid" ? "sage" : "secondary"} className="text-xs">
      {t(status)}
    </Badge>
  )
}

export function FulfillmentBadge({ status }: { status: FulfillmentStatus }) {
  const t = useTranslations("item.fulfillment")
  return (
    <Badge variant={status === "delivered" ? "sage" : "secondary"} className="text-xs">
      {t(status)}
    </Badge>
  )
}
