import "server-only"

/**
 * How many colones the price filter counts for a dollar. Nothing else uses it: every price and
 * total keeps the currency its seller chose (ADR-002).
 */
export function crcPerUsd(): number {
  const rate = Number(process.env.CRC_PER_USD)
  // A typing mistake in the setting shouldn't take the catalog down.
  return Number.isFinite(rate) && rate > 0 ? rate : 450
}
