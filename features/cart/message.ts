import type { Item } from "@/lib/domain"
import { formatPrice } from "@/lib/format-price"
import type { AppLocale } from "@/lib/i18n/localized"

interface ChatMessage {
  phone: string
  locale: AppLocale
  items: Pick<Item, "name" | "price" | "currency">[]
}

/** A WhatsApp link that opens a chat with the seller and a draft for the buyer to send. */
export function buildChatUrl({ phone, locale, items }: ChatMessage): string {
  const { greeting, total, footer } = TEXT[locale]
  const lines = items.map(
    ({ name, price, currency }) => `• ${name} — ${formatPrice(price, currency)}`,
  )
  const totals = totalByCurrency(items).map(
    ([currency, amount]) => `${total}: ${formatPrice(amount, currency)}`,
  )
  const text = [
    greeting,
    "",
    ...lines,
    ...(items.length > 1 ? ["", ...totals] : []),
    "",
    footer,
  ].join("\n")
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
}

/** Prices are never converted, so each currency has its own total. */
export function totalByCurrency(items: Pick<Item, "price" | "currency">[]) {
  const totals = new Map<Item["currency"], number>()
  for (const { price, currency } of items) {
    totals.set(currency, (totals.get(currency) ?? 0) + price)
  }
  return [...totals]
}

const TEXT = {
  en: {
    greeting: "Hi! I'm interested in the following items from your garage sale:",
    total: "Total",
    footer: "Please let me know if they are still available. Thank you!",
  },
  es: {
    greeting: "¡Hola! Me interesan los siguientes artículos de tu venta de garaje:",
    total: "Total",
    footer: "Por favor avísame si todavía están disponibles. ¡Gracias!",
  },
}
