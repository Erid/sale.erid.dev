import { expect, test } from "vitest"
import { formatRange, toColones, toScale } from "./price-range"

test("a range reads the same way with or without its ends (CATALOG-7)", () => {
  expect(formatRange({ min: 15, max: 120 }, "USD")).toBe("$15–$120")
  expect(formatRange({ min: null, max: 30 }, "USD")).toBe("$0–$30")
  expect(formatRange({ min: 120, max: null }, "USD")).toBe("$120+")
  expect(formatRange(toColones({ min: 15, max: 120 }, 450), "CRC")).toBe("₡7k–₡54k")
})

test("splitting a range gives colones that the slider can show (CATALOG-7)", () => {
  expect(toScale({ min: 15, max: 120 }, "CRC", 450)).toEqual({ min: 5_000, max: 55_000 })
  // Cheaper than one step, or dearer than the slider reaches.
  expect(toScale({ min: 5, max: 5 }, "CRC", 450)).toEqual({ min: null, max: 5_000 })
  expect(toScale({ min: 30, max: 900 }, "CRC", 450)).toEqual({ min: 15_000, max: null })
})
