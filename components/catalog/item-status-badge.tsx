import { Badge } from "@/components/ui/badge"
import { useTranslations } from "next-intl"
import type { AvailabilityStatus } from "@/lib/catalog/types"

interface ItemStatusBadgeProps {
  status: AvailabilityStatus
  className?: string
}

export function ItemStatusBadge({ status, className }: ItemStatusBadgeProps) {
  const t = useTranslations("item.availability")

  const variant =
    status === "sold"
      ? "destructive"
      : status === "requested"
        ? "secondary"
        : "outline"

  return (
    <Badge variant={variant} className={className}>
      {t(status)}
    </Badge>
  )
}
