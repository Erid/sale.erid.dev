import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import type { AvailabilityStatus } from "@/lib/domain"

interface ItemStatusBadgeProps {
  status: AvailabilityStatus
  className?: string
}

export function ItemStatusBadge({ status, className }: ItemStatusBadgeProps) {
  const t = useTranslations("item.availability")

  return (
    <Badge variant={STATUS_TONE[status]} className={className}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {t(status)}
    </Badge>
  )
}

const STATUS_TONE: Record<AvailabilityStatus, "sage" | "amber" | "stone"> = {
  available: "sage",
  requested: "amber",
  sold: "stone",
}
