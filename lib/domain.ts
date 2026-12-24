// The words the business uses. Check constraints in supabase/schemas allow the same values.

export const CONDITIONS = ["new", "like_new", "excellent", "good", "fair", "needs_repair"] as const
export const CURRENCIES = ["CRC", "USD"] as const
export const AVAILABILITY_STATUSES = ["available", "requested", "sold"] as const

export type Condition = (typeof CONDITIONS)[number]
export type Currency = (typeof CURRENCIES)[number]
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number]
export type CustomerItemState = "open" | "cancelled" | "sold" | "refunded"
export type PaymentStatus = "unpaid" | "paid"
export type FulfillmentStatus = "pending_pickup" | "delivered"

export interface Category {
  id: string
  name: string
  name_en: string
  slug: string
}

export interface Tag {
  id: string
  name: string
  name_en: string
  slug: string
}

export interface ItemImage {
  id: string
  item_id: string
  storage_path: string
  alt_text: string | null
  sort_order: number
  is_primary: boolean
  width: number
  height: number
}

export interface Item {
  id: string
  name: string
  name_en: string | null
  slug: string
  description: string | null
  description_en: string | null
  price: number
  currency: Currency
  quantity: number
  condition: Condition
  availability_status: AvailabilityStatus
  category_id: string | null
  location_area: string | null
  comparison_url: string | null
  comparison_price: number | null
  created_at: string
  updated_at: string
}

export interface Customer {
  id: string
  name: string
  phone: string
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CustomerItem {
  id: string
  item_id: string
  /** Null for a sale without a customer. A request always has one. */
  customer_id: string | null
  state: CustomerItemState
  payment_status: PaymentStatus
  fulfillment_status: FulfillmentStatus
  notes: string | null
  requested_at: string
  sold_at: string | null
  cancelled_at: string | null
  paid_at: string | null
  delivered_at: string | null
  refunded_at: string | null
  // Joined relations (present when fetched with select)
  customer?: Customer
  item?: Item
}

export interface List {
  id: string
  name: string
  slug: string
  description: string | null
  is_public: boolean
  show_sold_items: boolean
  created_at: string
  updated_at: string
}
