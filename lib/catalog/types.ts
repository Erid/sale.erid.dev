// ---------------------------------------------------------------------------
// Shared domain types for the public catalog
// ---------------------------------------------------------------------------

export type Condition = "new" | "like_new" | "excellent" | "good" | "fair" | "needs_repair"

export type AvailabilityStatus = "available" | "requested" | "sold"
export type CustomerItemState = "open" | "cancelled" | "sold" | "refunded"
export type PaymentStatus = "unpaid" | "paid"
export type FulfillmentStatus = "pending_pickup" | "delivered"
export type Currency = "USD" | "CRC"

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

export interface ItemWithDetails extends Item {
  images: ItemImage[]
  tags: Tag[]
  category: Category | null
  /** Slug of the first public list this item belongs to; null if none. */
  primaryListSlug: string | null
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

export interface ListWithCount extends List {
  /** How many of its items a buyer can see. */
  item_count: number
}

export interface ListWithCover extends ListWithCount {
  cover_images: ItemImage[]
}

// ---------------------------------------------------------------------------
// Filter state (mirrors the URL search params schema)
// ---------------------------------------------------------------------------
export interface FilterState {
  q: string
  category: string
  tags: string[]
  condition: Condition | ""
  availability: "available" | "requested" | "sold" | "all"
  minPriceUsd: number | ""
  maxPriceUsd: number | ""
  minPriceCrc: number | ""
  maxPriceCrc: number | ""
}

export const DEFAULT_FILTERS: FilterState = {
  q: "",
  category: "",
  tags: [],
  condition: "",
  availability: "all",
  minPriceUsd: "",
  maxPriceUsd: "",
  minPriceCrc: "",
  maxPriceCrc: "",
}
