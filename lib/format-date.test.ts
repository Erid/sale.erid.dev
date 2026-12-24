import { expect, test } from "vitest"
import { formatDate } from "./format-date"

test("a sale late in the evening keeps its day in Costa Rica", () => {
  // 8 p.m. on December 24 there is already December 25 in UTC.
  expect(formatDate("2026-12-25T02:00:00Z", "en")).toBe("Dec 24, 2026")
  expect(formatDate("2026-12-25T02:00:00Z", "es")).toMatch(/^24 dic\.? 2026$/)
})
