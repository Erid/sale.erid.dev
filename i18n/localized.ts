import type { Locale } from "next-intl"

// Sellers write in Spanish and may add English. Queries return both, and the screen picks one.

/** The English name on English pages, if there is one, and otherwise the Spanish name. */
export function pickLocalized(row: { name: string; name_en: string | null }, locale: Locale) {
  return (locale === "en" && row.name_en) || row.name
}

export function pickDescription(
  row: { description: string | null; description_en: string | null },
  locale: Locale,
) {
  return (locale === "en" && row.description_en) || row.description
}
