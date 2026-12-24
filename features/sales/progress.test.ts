import { describe, expect, test } from "vitest"
import { currentSale, isComplete, nextStep } from "./progress"

type Sale = Parameters<typeof nextStep>[0]

describe("what a sale is waiting for (DASHBOARD-3, SALES-8)", () => {
  test.each<[...Row, ReturnType<typeof nextStep>]>([
    ["open", "unpaid", "pending_pickup", "answer"],
    ["open", "paid", "pending_pickup", "delivery"],
    ["open", "unpaid", "delivered", "payment"],
    ["sold", "unpaid", "pending_pickup", "payment"],
    ["sold", "unpaid", "delivered", "payment"],
    ["sold", "paid", "pending_pickup", "delivery"],
    ["sold", "paid", "delivered", null],
    ["cancelled", "unpaid", "pending_pickup", null],
    ["refunded", "paid", "pending_pickup", null],
  ])("%s, %s and %s: %s", (state, payment, fulfillment, step) => {
    expect(nextStep(sale(state, payment, fulfillment))).toBe(step)
  })
})

test("only a sale that is paid and delivered is complete (SALES-5)", () => {
  expect(isComplete(sale("sold", "paid", "delivered"))).toBe(true)
  expect(isComplete(sale("sold", "paid", "pending_pickup"))).toBe(false)
  expect(isComplete(sale("open", "paid", "delivered"))).toBe(false)
})

test("a sale decides an item's status before a request does, and past ones don't (SALES-6)", () => {
  const request = sale("open", "unpaid", "pending_pickup")
  const sold = sale("sold", "unpaid", "pending_pickup")
  const refunded = sale("refunded", "paid", "delivered")
  expect(currentSale([refunded, request, sold])).toBe(sold)
  expect(currentSale([refunded, request])).toBe(request)
  expect(currentSale([refunded])).toBeUndefined()
})

type Row = [Sale["state"], Sale["payment_status"], Sale["fulfillment_status"]]

function sale(...[state, payment_status, fulfillment_status]: Row): Sale {
  return { state, payment_status, fulfillment_status }
}
