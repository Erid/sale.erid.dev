import { isComplete } from "@/features/sales/progress"
import type { CustomerItem } from "@/lib/catalog/types"

export type ActivityGroup = "active" | "completed" | "refunded" | "cancelled"

/** A sale is active until it is both paid and delivered, because the seller still has to follow up. */
export function activityGroup(
  record: Pick<CustomerItem, "state" | "payment_status" | "fulfillment_status">,
): ActivityGroup {
  if (record.state === "cancelled" || record.state === "refunded") return record.state
  return isComplete(record) ? "completed" : "active"
}
