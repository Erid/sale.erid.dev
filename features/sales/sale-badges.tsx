import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import type { CustomerItemState, FulfillmentStatus, PaymentStatus } from "@/lib/domain"
import { cn } from "@/lib/utils"

const TONE = {
  open: { variant: "amber" },
  sold: { variant: "stone" },
  cancelled: { variant: "secondary" },
  refunded: {
    variant: "outline",
    className:
      "border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-300",
  },
} as const satisfies Record<CustomerItemState, { variant: string; className?: string }>

export function SaleStateBadge({ state }: { state: CustomerItemState }) {
  const t = useTranslations("item.state")
  const tone: { variant: (typeof TONE)[CustomerItemState]["variant"]; className?: string } =
    TONE[state]

  return (
    <Badge variant={tone.variant} className={cn("text-xs shrink-0", tone.className)}>
      {t(state)}
    </Badge>
  )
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
