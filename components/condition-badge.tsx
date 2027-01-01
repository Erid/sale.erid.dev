import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { Condition } from "@/lib/domain"

interface ConditionBadgeProps {
  condition: Condition
  /** Says that the word is the condition, where nothing around it does. */
  showLabel?: boolean
  className?: string
}

/** Bars and a word. It has no background, so it can't be mistaken for the item's status. */
export function ConditionBadge({ condition, showLabel = false, className }: ConditionBadgeProps) {
  const t = useTranslations("item")
  const filled = FILLED_BARS[condition]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[10.5px] leading-tight font-semibold text-muted-foreground",
        className,
      )}
    >
      <svg
        width="10.5"
        height="10"
        viewBox="0 0 10.5 10"
        aria-hidden
        className={cn("shrink-0", filled === 1 ? "text-amber-warm-fg" : "text-primary")}
      >
        {BAR_HEIGHTS.map((height, index) => (
          <rect
            key={height}
            x={index * 4}
            y={10 - height}
            width="2.5"
            height={height}
            rx="1"
            className={index < filled ? "fill-current" : "fill-bar-empty"}
          />
        ))}
      </svg>
      {showLabel && <span className="text-muted-foreground">{t("conditionLabel")}</span>}
      {t(`condition.${condition}`)}
    </span>
  )
}

const BAR_HEIGHTS = [4, 7, 10]

const FILLED_BARS: Record<Condition, 1 | 2 | 3> = {
  new: 3,
  like_new: 3,
  excellent: 3,
  good: 2,
  fair: 2,
  needs_repair: 1,
}
