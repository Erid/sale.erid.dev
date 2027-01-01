import type { Currency } from "@/lib/domain"
import { formatPrice } from "@/lib/format-price"
import { cn } from "@/lib/utils"

interface PriceProps {
  amount: number
  currency: Currency
  className?: string
}

export function Price({ amount, currency, className }: PriceProps) {
  return (
    <span className={cn("tabular-nums whitespace-nowrap", className)}>
      {formatPrice(amount, currency)}
    </span>
  )
}
