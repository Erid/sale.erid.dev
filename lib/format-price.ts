import type { Currency } from "./domain"

const formats: Record<Currency, Intl.NumberFormat> = {
  USD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    // $20 and $12.50, never $20.00 or $12.5.
    trailingZeroDisplay: "stripIfInteger",
  }),
  CRC: new Intl.NumberFormat("es-CR", {
    style: "currency",
    currency: "CRC",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }),
}

/** Each currency keeps the format people use for it, whatever the language of the page. */
export function formatPrice(amount: number, currency: Currency): string {
  return formats[currency].format(amount)
}
