import { z } from "zod"
import { DEFAULT_FILTERS, type Condition, type FilterState } from "./types"

// ---------------------------------------------------------------------------
// Zod schema for URL-driven filter state
// ---------------------------------------------------------------------------

const CONDITIONS = ["new", "like_new", "excellent", "good", "fair", "needs_repair"] as const

const AVAILABILITY_OPTIONS = ["available", "requested", "sold", "all"] as const

export const filterSchema = z.object({
  q: z.string().optional().default(""),
  category: z.string().optional().default(""),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      if (!v) return []
      return Array.isArray(v) ? v : [v]
    }),
  condition: z
    .enum(CONDITIONS)
    .optional()
    .default("" as Condition),
  availability: z.enum(AVAILABILITY_OPTIONS).optional().default("all"),
  minUsd: z.coerce.number().optional(),
  maxUsd: z.coerce.number().optional(),
  minCrc: z.coerce.number().optional(),
  maxCrc: z.coerce.number().optional(),
})

// ---------------------------------------------------------------------------
// Parse raw URLSearchParams / Next.js searchParams into FilterState
// ---------------------------------------------------------------------------

type RawSearchParams = Record<string, string | string[] | undefined>

export function parseFilters(raw: RawSearchParams): FilterState {
  const result = filterSchema.safeParse(raw)
  if (!result.success) {
    return DEFAULT_FILTERS
  }
  return {
    q: result.data.q ?? "",
    category: result.data.category ?? "",
    tags: result.data.tags ?? [],
    condition: (result.data.condition ?? "") as Condition | "",
    availability: result.data.availability ?? "all",
    minPriceUsd: result.data.minUsd ?? "",
    maxPriceUsd: result.data.maxUsd ?? "",
    minPriceCrc: result.data.minCrc ?? "",
    maxPriceCrc: result.data.maxCrc ?? "",
  }
}

// ---------------------------------------------------------------------------
// Serialize FilterState back to URLSearchParams string
// ---------------------------------------------------------------------------

export function filtersToSearchParams(filters: FilterState): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.q) params.set("q", filters.q)
  if (filters.category) params.set("category", filters.category)
  filters.tags.forEach((t) => params.append("tags", t))
  if (filters.condition) params.set("condition", filters.condition)
  if (filters.availability !== "all") params.set("availability", filters.availability)
  if (filters.minPriceUsd !== "") params.set("minUsd", String(filters.minPriceUsd))
  if (filters.maxPriceUsd !== "") params.set("maxUsd", String(filters.maxPriceUsd))
  if (filters.minPriceCrc !== "") params.set("minCrc", String(filters.minPriceCrc))
  if (filters.maxPriceCrc !== "") params.set("maxCrc", String(filters.maxPriceCrc))
  return params
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0
  if (filters.q) count++
  if (filters.category) count++
  if (filters.tags.length > 0) count++
  if (filters.condition) count++
  if (filters.availability !== "all") count++
  if (filters.minPriceUsd !== "" || filters.maxPriceUsd !== "") count++
  if (filters.minPriceCrc !== "" || filters.maxPriceCrc !== "") count++
  return count
}
