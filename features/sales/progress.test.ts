import { describe, expect, test } from "vitest"
import { currentSale, elapsed, isComplete, nextStep, waitingSince } from "./progress"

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

describe("the wait counts from the last step (DASHBOARD-6)", () => {
  const times = {
    requested_at: "2026-12-01T15:00:00Z",
    sold_at: "2026-12-02T15:00:00Z",
    paid_at: "2026-12-03T15:00:00Z",
    delivered_at: "2026-12-04T15:00:00Z",
  }
  test.each<[...Row, Partial<typeof times>, string]>([
    ["open", "unpaid", "pending_pickup", {}, "requested"],
    ["sold", "unpaid", "pending_pickup", { sold_at: times.sold_at }, "sold"],
    ["sold", "unpaid", "delivered", times, "delivered"],
    ["open", "unpaid", "delivered", { delivered_at: times.delivered_at }, "delivered"],
    ["sold", "paid", "pending_pickup", times, "paid"],
    ["sold", "paid", "pending_pickup", { sold_at: times.sold_at }, "sold"],
    ["open", "paid", "pending_pickup", {}, "requested"],
  ])("%s, %s and %s", (state, payment, fulfillment, known, step) => {
    const none = { sold_at: null, paid_at: null, delivered_at: null }
    const record = { ...sale(state, payment, fulfillment), ...none, ...known }
    expect(waitingSince({ ...record, requested_at: times.requested_at })).toEqual({
      step,
      at: times[`${step}_at` as keyof typeof times],
    })
  })
})

test("a wait is told in whole days, or in hours on the first day (DASHBOARD-6)", () => {
  const now = new Date("2026-12-31T12:00:00Z")
  expect(elapsed("2026-12-31T11:30:00Z", now)).toEqual({ unit: "hours", count: 0 })
  expect(elapsed("2026-12-30T12:30:00Z", now)).toEqual({ unit: "hours", count: 23 })
  expect(elapsed("2026-12-30T12:00:00Z", now)).toEqual({ unit: "days", count: 1 })
  expect(elapsed("2026-12-27T00:00:00Z", now)).toEqual({ unit: "days", count: 4 })
  // A clock that runs behind the database's.
  expect(elapsed("2026-12-31T12:00:05Z", now)).toEqual({ unit: "hours", count: 0 })
})

type Row = [Sale["state"], Sale["payment_status"], Sale["fulfillment_status"]]

function sale(...[state, payment_status, fulfillment_status]: Row): Sale {
  return { state, payment_status, fulfillment_status }
}
