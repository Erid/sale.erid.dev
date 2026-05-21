import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { AvailabilityStatus } from "@/lib/catalog/types"

const STATUS_STYLES: Record<AvailabilityStatus, string> = {
  available: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  requested: "bg-amber-100/90 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300 backdrop-blur-sm",
  sold: "bg-red-100/90 text-red-900 dark:bg-red-900/40 dark:text-red-300 backdrop-blur-sm",
}

interface ItemStatusBadgeProps {
  status: AvailabilityStatus
  className?: string
}

export function ItemStatusBadge({ status, className }: ItemStatusBadgeProps) {
  const t = useTranslations("item.availability")

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        STATUS_STYLES[status],
        className
      )}
    >
      {t(status)}
    </span>
  )
}
