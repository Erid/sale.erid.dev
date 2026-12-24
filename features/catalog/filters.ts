import { z } from "zod"
import { AVAILABILITY_STATUSES, CONDITIONS } from "@/lib/domain"

const price = z
  .string()
  .regex(/^\d+(\.\d+)?$/)
  .transform(Number)
  .nullable()
  .catch(null)

/**
 * The filters as the address holds them, such as `?category=toys&tags=wooden&maxUsd=50`.
 * Anyone can edit an address, so a value that makes no sense turns off that filter only.
 */
const filterSchema = z.object({
  q: z.string().catch(""),
  category: z.string().catch(""),
  tags: z.preprocess(
    (value) => (typeof value === "string" ? [value] : value),
    z.array(z.string()).catch([]),
  ),
  condition: z.enum(CONDITIONS).nullable().catch(null),
  availability: z.enum(AVAILABILITY_STATUSES).nullable().catch(null),
  minUsd: price,
  maxUsd: price,
  minCrc: price,
  maxCrc: price,
})

export type Filters = z.infer<typeof filterSchema>

export type RawSearchParams = Record<string, string | string[] | undefined>

export function parseFilters(params: RawSearchParams): Filters {
  return filterSchema.parse(params)
}

export const NO_FILTERS = parseFilters({})
export const NO_PRICES = { minUsd: null, maxUsd: null, minCrc: null, maxCrc: null }

export function filtersToSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(filters)) {
    for (const entry of [value].flat()) {
      if (entry !== null && entry !== "") params.append(name, String(entry))
    }
  }
  return params
}

export function hasPriceFilter(filters: Filters): boolean {
  return [filters.minUsd, filters.maxUsd, filters.minCrc, filters.maxCrc].some(
    (value) => value !== null,
  )
}

/** Counts kinds of filter: three tags are one, and so are a minimum and a maximum price. */
export function countActiveFilters(filters: Filters): number {
  return [
    filters.q,
    filters.category,
    filters.tags.length > 0,
    filters.condition,
    filters.availability,
    hasPriceFilter(filters),
  ].filter(Boolean).length
}
