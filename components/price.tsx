import type { Currency } from "@/lib/domain"
import { formatPrice } from "@/lib/format-price"

interface PriceProps {
  amount: number
  currency: Currency
  className?: string
}

export function Price({ amount, currency, className }: PriceProps) {
  return <span className={className}>{formatPrice(amount, currency)}</span>
}
