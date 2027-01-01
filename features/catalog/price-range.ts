import type { Currency } from "@/lib/domain"
import { formatPrice } from "@/lib/format-price"

/** What the sliders offer. Their top end means "no limit", for the few items above it. */
export const PRICE_SCALE = {
  USD: { top: 400, step: 5 },
  CRC: { top: 200_000, step: 5_000 },
} as const satisfies Record<Currency, { top: number; step: number }>

export interface PriceRange {
  min: number | null
  max: number | null
}

/** "$15–$120", "₡10k–₡50k" or, without a maximum, "$120+". */
export function formatRange({ min, max }: PriceRange, currency: Currency): string {
  const from = shortPrice(min ?? 0, currency)
  return max === null ? `${from}+` : `${from}–${shortPrice(max, currency)}`
}

/** The same range in colones, for comparing only. */
export function toColones({ min, max }: PriceRange, crcPerUsd: number): PriceRange {
  return {
    min: min === null ? null : min * crcPerUsd,
    max: max === null ? null : max * crcPerUsd,
  }
}

/** A range in the other currency that its slider can show. */
export function toScale({ min, max }: PriceRange, currency: Currency, rate: number): PriceRange {
  const { top, step } = PRICE_SCALE[currency]
  const convert = (price: number | null) =>
    price === null ? null : Math.min(Math.round((price * rate) / step) * step, top)
  const from = convert(min)
  const to = convert(max)
  return { min: from || null, max: to === null || to >= top ? null : Math.max(to, step) }
}

function shortPrice(price: number, currency: Currency): string {
  return currency === "CRC" && price >= 1000
    ? `₡${Math.round(price / 1000)}k`
    : formatPrice(price, currency)
}
