import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { Condition } from "@/lib/catalog/types"

const CONDITION_STYLES: Record<Condition, string> = {
  new: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  like_new: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  excellent: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  good: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  fair: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  needs_repair: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
}

interface ConditionBadgeProps {
  condition: Condition
  className?: string
}

export function ConditionBadge({ condition, className }: ConditionBadgeProps) {
  const t = useTranslations("item.condition")
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium shrink-0",
        CONDITION_STYLES[condition],
        className
      )}
    >
      {t(condition)}
    </span>
  )
}
