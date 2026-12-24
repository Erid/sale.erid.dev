import type { Locale } from "next-intl"
/** A date such as "Dec 24, 2026". The time zone is fixed so the server and browser agree on the day. */
export function formatDate(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleDateString(locale === "es" ? "es-CR" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Costa_Rica",
  })
}
