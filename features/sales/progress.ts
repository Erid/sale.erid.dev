import type { CustomerItem } from "@/lib/domain"

type Progress = Pick<CustomerItem, "state" | "payment_status" | "fulfillment_status">
type Times = Pick<CustomerItem, "requested_at" | "sold_at" | "paid_at" | "delivered_at">
type Step = "requested" | "sold" | "paid" | "delivered"

/** A sale needs follow-up until it is both paid and delivered. */
export function isComplete(sale: Progress): boolean {
  return (
    sale.state === "sold" &&
    sale.payment_status === "paid" &&
    sale.fulfillment_status === "delivered"
  )
}

/** The sale or request that decides an item's status. A sale wins, as in the database trigger. */
export function currentSale<T extends Progress>(sales: T[]): T | undefined {
  return sales.find((sale) => sale.state === "sold") ?? sales.find((sale) => sale.state === "open")
}

/**
 * What an open request or an incomplete sale is waiting for. Someone who has the item has to pay
 * first; "answer" is a request nobody has acted on. dashboard_totals in the database adds up the
 * same groups.
 */
export function nextStep(sale: Progress): "payment" | "delivery" | "answer" | null {
  if ((sale.state !== "open" && sale.state !== "sold") || isComplete(sale)) return null
  if (sale.payment_status === "paid") return "delivery"
  return sale.state === "sold" || sale.fulfillment_status === "delivered" ? "payment" : "answer"
}

/**
 * The step the wait began with: for a payment, the delivery or the sale; for a delivery, the
 * payment. Records from before a step's time was kept count from the step before it.
 */
export function waitingSince(sale: Progress & Times): { step: Step; at: string } {
  const step = nextStep(sale)
  if (step === "payment" && sale.delivered_at) return { step: "delivered", at: sale.delivered_at }
  if (step === "delivery" && sale.paid_at) return { step: "paid", at: sale.paid_at }
  if (step !== "answer" && sale.sold_at) return { step: "sold", at: sale.sold_at }
  return { step: "requested", at: sale.requested_at }
}

/** The whole days that have passed, or the hours when it is less than one. */
export function elapsed(since: string, now: Date): { unit: "days" | "hours"; count: number } {
  const hours = Math.max(0, Math.floor((now.getTime() - new Date(since).getTime()) / 3_600_000))
  return hours < 24
    ? { unit: "hours", count: hours }
    : { unit: "days", count: Math.floor(hours / 24) }
}
