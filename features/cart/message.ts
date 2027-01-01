import type { Locale } from "next-intl"
import { pickLocalized } from "@/i18n/localized"
import type { Item } from "@/lib/domain"
import { formatPrice } from "@/lib/format-price"

type DraftItem = Pick<Item, "name" | "name_en" | "price" | "currency"> & { collection_name: string }

/**
 * What the buyer sends to the seller, whichever app they use. The cart previews it with this same
 * function, so that what it shows is what the chat opens with. Needs at least one item.
 */
export function draftText(items: DraftItem[], locale: Locale): string {
  const text = TEXT[locale][items.length === 1 ? "one" : "many"]
  const lines = items.map(
    (item) => `• ${pickLocalized(item, locale)} — ${formatPrice(item.price, item.currency)}`,
  )
  const totals = totalByCurrency(items).map(
    ([currency, amount]) => `Total: ${formatPrice(amount, currency)}`,
  )
  return [
    text.greeting(items[0].collection_name),
    "",
    ...lines,
    ...(items.length > 1 ? ["", ...totals] : []),
    "",
    text.question,
  ].join("\n")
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
    one: {
      greeting: (collection: string) => `Hi! I'm interested in this item from ${collection}:`,
      question: "Is it still available?",
    },
    many: {
      greeting: (collection: string) => `Hi! I'm interested in these items from ${collection}:`,
      question: "Are these still available?",
    },
  },
  es: {
    one: {
      greeting: (collection: string) => `¡Hola! Me interesa este artículo de ${collection}:`,
      question: "¿Todavía está disponible?",
    },
    many: {
      greeting: (collection: string) => `¡Hola! Me interesan estos artículos de ${collection}:`,
      question: "¿Cuáles siguen disponibles?",
    },
  },
}
