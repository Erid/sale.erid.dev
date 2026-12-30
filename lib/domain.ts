import type { Row } from "@/lib/supabase/database"

// The words the business uses. Check constraints in supabase/schemas allow the same values, and
// lib/supabase/database.ts says which columns they belong to.

export const CONDITIONS = ["new", "like_new", "excellent", "good", "fair", "needs_repair"] as const
export const CURRENCIES = ["CRC", "USD"] as const
export const AVAILABILITY_STATUSES = ["available", "requested", "sold"] as const
export const CUSTOMER_ITEM_STATES = ["open", "cancelled", "sold", "refunded"] as const
export const PAYMENT_STATUSES = ["unpaid", "paid"] as const
export const FULFILLMENT_STATUSES = ["pending_pickup", "delivered"] as const

export type Condition = (typeof CONDITIONS)[number]
export type Currency = (typeof CURRENCIES)[number]
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number]
export type CustomerItemState = (typeof CUSTOMER_ITEM_STATES)[number]
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number]

// Rows leave out what their queries don't select, instead of naming what they do. That way a new
// column fails every query that forgets it.

export type Category = Omit<Row<"categories">, "created_at">
export type Tag = Omit<Row<"tags">, "created_at">
export type Item = Row<"items">
export type ItemImage = Row<"item_images">
export type Customer = Row<"customers">
/** A request or a sale. Only a sale can be without a customer. */
export type CustomerItem = Row<"customer_items">
/** Without the phone number, which visitors can't read. */
export type List = Omit<Row<"lists">, "whatsapp_phone">
