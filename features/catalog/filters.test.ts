import { expect, test } from "vitest"
import { countActiveFilters, filtersToSearchParams, NO_FILTERS, parseFilters } from "./filters"

test("filters survive a trip through the address (CATALOG-8)", () => {
  const filters = {
    ...NO_FILTERS,
    q: "lámpara & mesa",
    category: "home",
    tags: ["wooden", "decor"],
    condition: "good" as const,
    availability: "available" as const,
    minUsd: 0,
    maxCrc: 45000.5,
  }
  expect(parseFilters(read(filtersToSearchParams(filters)))).toEqual(filters)
  expect(filtersToSearchParams(NO_FILTERS).toString()).toBe("")
})

test("a value that makes no sense turns off only its own filter (CATALOG-8)", () => {
  const params = { condition: "broken", minUsd: "-5", maxUsd: "50", minCrc: "1e3", q: ["a", "b"] }
  expect(parseFilters(params)).toEqual({ ...NO_FILTERS, maxUsd: 50 })
})

test("one tag in the address is a list of one (CATALOG-8)", () => {
  expect(parseFilters({ tags: "wooden" }).tags).toEqual(["wooden"])
})

test("a range for both currencies replaces those for one (CATALOG-7)", () => {
  expect(parseFilters({ minPrice: "15", maxUsd: "50", maxCrc: "9000" })).toEqual({
    ...NO_FILTERS,
    minPrice: 15,
  })
})

test("several tags count as one filter, and so do several prices", () => {
  expect(countActiveFilters(NO_FILTERS)).toBe(0)
  expect(
    countActiveFilters({ ...NO_FILTERS, tags: ["wooden", "decor"], minUsd: 0, maxCrc: 5000 }),
  ).toBe(2)
})

/** As Next.js hands the address to a page: a repeated name becomes a list. */
function read(params: URLSearchParams) {
  return Object.fromEntries(
    [...new Set(params.keys())].map((name) => {
      const values = params.getAll(name)
      return [name, values.length > 1 ? values : values[0]]
    }),
  )
}
