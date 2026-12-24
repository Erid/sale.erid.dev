import { expect, test } from "vitest"
import { formatPrice } from "./format-price"

test("dollars show cents only when there are some", () => {
  expect(formatPrice(20, "USD")).toBe("$20")
  expect(formatPrice(12.5, "USD")).toBe("$12.50")
  expect(formatPrice(1200, "USD")).toBe("$1,200")
})

test("colones never show cents", () => {
  // The space between thousands is a special one, which differs between systems.
  expect(formatPrice(45000, "CRC").replace(/\s/g, " ")).toBe("₡45 000")
  expect(formatPrice(999.6, "CRC").replace(/\s/g, " ")).toBe("₡1 000")
})
