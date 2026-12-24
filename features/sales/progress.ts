import type { CustomerItem } from "@/lib/catalog/types"

type Progress = Pick<CustomerItem, "state" | "payment_status" | "fulfillment_status">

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
