import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { AvailabilityStatus } from "@/lib/catalog/types"

const STATUS_TONE: Record<
  AvailabilityStatus,
  "sage" | "amber" | "stone"
> = {
  available: "sage",
  requested: "amber",
  sold: "stone",
}

interface ItemStatusBadgeProps {
  status: AvailabilityStatus
  className?: string
}

export function ItemStatusBadge({ status, className }: ItemStatusBadgeProps) {
  const t = useTranslations("item.availability")

  return (
    <Badge
      variant={STATUS_TONE[status]}
      className={cn("capitalize", className)}
    >
      {t(status)}
    </Badge>
  )
}
