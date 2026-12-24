import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import type { CustomerItemState } from "@/lib/catalog/types"
import { cn } from "@/lib/utils"

const TONE = {
  open: { variant: "amber" },
  sold: { variant: "stone" },
  cancelled: { variant: "secondary" },
  refunded: { variant: "outline", className: "border-purple-300 text-purple-700 bg-purple-50" },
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
