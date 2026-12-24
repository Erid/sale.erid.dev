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
