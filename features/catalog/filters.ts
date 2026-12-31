import { z } from "zod"
import { AVAILABILITY_STATUSES, CONDITIONS } from "@/lib/domain"

const NO_SPLIT_PRICES = { minUsd: null, maxUsd: null, minCrc: null, maxCrc: null }

const price = z
  .string()
  .regex(/^\d+(\.\d+)?$/)
  .transform(Number)
  .nullable()
  .catch(null)

/**
 * The filters as the address holds them, such as `?category=toys&tags=wooden&maxPrice=50`.
 * Anyone can edit an address, so a value that makes no sense turns off that filter only.
 */
const filterSchema = z
  .object({
    q: z.string().catch(""),
    category: z.string().catch(""),
    tags: z.preprocess(
      (value) => (typeof value === "string" ? [value] : value),
      z.array(z.string()).catch([]),
    ),
    condition: z.enum(CONDITIONS).nullable().catch(null),
    availability: z.enum(AVAILABILITY_STATUSES).nullable().catch(null),
    // In dollars, and compared with prices in colones too.
    minPrice: price,
    maxPrice: price,
    // Each for its own currency only.
    minUsd: price,
    maxUsd: price,
    minCrc: price,
    maxCrc: price,
  })
  // The sliders show one kind of range at a time, so nothing may filter behind their back.
  .transform((filters) => (hasLinkedPrice(filters) ? { ...filters, ...NO_SPLIT_PRICES } : filters))

export type Filters = z.infer<typeof filterSchema>

export type RawSearchParams = Record<string, string | string[] | undefined>

export function parseFilters(params: RawSearchParams): Filters {
  return filterSchema.parse(params)
}

export const NO_FILTERS = parseFilters({})
export const NO_PRICES = { minPrice: null, maxPrice: null, ...NO_SPLIT_PRICES }

export function filtersToSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(filters)) {
    for (const entry of [value].flat()) {
      if (entry !== null && entry !== "") params.append(name, String(entry))
    }
  }
  return params
}

/** Written out because the schema calls the function below, so its type can't come from the schema. */
interface LinkedPrice {
  minPrice: number | null
  maxPrice: number | null
}

/** Whether one range applies to both currencies. */
export function hasLinkedPrice({ minPrice, maxPrice }: LinkedPrice): boolean {
  return minPrice !== null || maxPrice !== null
}

/** Whether a currency has a range of its own. */
export function hasSplitPrice({ minUsd, maxUsd, minCrc, maxCrc }: Filters) {
  return [minUsd, maxUsd, minCrc, maxCrc].some((price) => price !== null)
}

/** Counts kinds of filter: three tags are one, and so are a minimum and a maximum price. */
export function countActiveFilters(filters: Filters): number {
  return [
    filters.q,
    filters.category,
    filters.tags.length > 0,
    filters.condition,
    filters.availability,
    hasLinkedPrice(filters) || hasSplitPrice(filters),
  ].filter(Boolean).length
}
