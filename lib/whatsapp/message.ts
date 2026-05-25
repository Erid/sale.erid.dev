// ---------------------------------------------------------------------------
// Server-side only — builds the wa.me URL with a localized message.
// The phone number flows in from the database (via admin client) and is
// never returned to the browser; only the full wa.me URL is returned.
// ---------------------------------------------------------------------------

export interface WaMeItem {
  name: string
  price: number | string
  currency: string
}

const MESSAGES = {
  en: {
    greeting:
      "Hi! I'm interested in the following items from your garage sale:",
    total: "Total",
    footer: "Please let me know if they are still available. Thank you!",
  },
  es: {
    greeting:
      "¡Hola! Me interesan los siguientes artículos de tu venta de garaje:",
    total: "Total",
    footer: "Por favor avísame si todavía están disponibles. ¡Gracias!",
  },
} as const

type Locale = keyof typeof MESSAGES

function formatPrice(amount: number | string, currency: string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(num)
  } catch {
    return `${currency} ${num.toFixed(2)}`
  }
}

export function buildWaMeUrl({
  phone,
  items,
  locale = "en",
}: {
  phone: string
  items: WaMeItem[]
  locale?: string
}): string {
  const lang: Locale = locale === "es" ? "es" : "en"
  const strings = MESSAGES[lang]

  const lines: string[] = [strings.greeting, ""]

  for (const item of items) {
    const price = formatPrice(item.price, item.currency)
    lines.push(`• ${item.name} — ${price}`)
  }

  if (items.length > 1) {
    // Calculate totals grouped by currency
    const totals = new Map<string, number>()
    for (const item of items) {
      const num =
        typeof item.price === "string" ? parseFloat(item.price) : item.price
      totals.set(item.currency, (totals.get(item.currency) ?? 0) + num)
    }
    lines.push("")
    for (const [currency, amount] of totals) {
      lines.push(`${strings.total}: ${formatPrice(amount, currency)}`)
    }
  }

  lines.push("", strings.footer)

  const text = lines.join("\n")
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
}
