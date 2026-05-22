import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Condition } from "@/lib/catalog/types"

const CONDITION_TONE: Record<
  Condition,
  "sage" | "terracotta" | "amber" | "stone" | "outline"
> = {
  new: "sage",
  like_new: "sage",
  excellent: "terracotta",
  good: "terracotta",
  fair: "amber",
  needs_repair: "stone",
}

interface ConditionBadgeProps {
  condition: Condition
  className?: string
}

export function ConditionBadge({ condition, className }: ConditionBadgeProps) {
  const t = useTranslations("item.condition")
  return (
    <Badge
      variant={CONDITION_TONE[condition]}
      className={cn("capitalize", className)}
    >
      {t(condition)}
    </Badge>
  )
}
