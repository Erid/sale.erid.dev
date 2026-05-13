/**
 * Locale-aware display helpers.
 *
 * Queries always return both `name` (Spanish, required) and `name_en` (English,
 * optional for items, required for categories/tags). These helpers pick the
 * right value at the render edge without changing the underlying data model.
 */

export type AppLocale = "en" | "es";

/**
 * Returns `name_en` when locale is "en" and the field is non-empty,
 * otherwise falls back to the Spanish `name`.
 */
export function pickLocalized<
  T extends { name: string; name_en?: string | null },
>(row: T, locale: AppLocale): string {
  if (locale === "en" && row.name_en) return row.name_en;
  return row.name;
}

/**
 * Returns `description_en` when locale is "en" and the field is non-empty,
 * otherwise falls back to the Spanish `description`.
 */
export function pickDescription(
  row: { description: string | null; description_en?: string | null },
  locale: AppLocale
): string | null {
  if (locale === "en" && row.description_en) return row.description_en;
  return row.description;
}
