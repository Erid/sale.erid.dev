import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Currency, CustomerItem } from "@/lib/catalog/types"

// ---------------------------------------------------------------------------
// Types returned by admin queries
// ---------------------------------------------------------------------------

export interface CurrencyTotals {
  inventoryValue: number
  paidRevenue: number
  pendingRevenue: number
  toCollect: number
  toDeliver: number
  itemCount: number
}

export interface DashboardStats {
  totalItems: number
  available: number
  requested: number
  sold: number
  totalCustomers: number
  needsFollowUp: number
  byCurrency: Record<Currency, CurrencyTotals>
}

export interface FollowUpRecord {
  id: string
  item_id: string
  customer_id: string
  state: string
  payment_status: string
  fulfillment_status: string
  notes: string | null
  requested_at: string
  sold_at: string | null
  paid_at: string | null
  delivered_at: string | null
  customer: { id: string; name: string; phone: string | null } | null
  item: { id: string; name: string; slug: string; price: number; currency: string } | null
}

export interface FollowUpBuckets {
  /** Sold but unpaid, whether or not it was delivered. */
  awaitingPayment: FollowUpRecord[]
  paidAwaitingDelivery: FollowUpRecord[]
  requestedNoAction: FollowUpRecord[]
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient()

  const [itemsResult, recordsResult, customersResult] = await Promise.all([
    supabase.from("items").select("id, availability_status, price, quantity, currency"),
    supabase
      .from("customer_items")
      .select("id, item_id, state, payment_status, fulfillment_status, items(id, price, currency)"),
    supabase.from("customers").select("id", { count: "exact", head: true }),
  ])

  if (itemsResult.error) throw itemsResult.error

  const items = itemsResult.data ?? []
  const records = (recordsResult.data ?? []) as unknown as Array<{
    id: string
    item_id: string
    state: string
    payment_status: string
    fulfillment_status: string
    items: { id: string; price: number; currency: string } | null
  }>

  const emptyCurrencyTotals = (): CurrencyTotals => ({
    inventoryValue: 0,
    paidRevenue: 0,
    pendingRevenue: 0,
    toCollect: 0,
    toDeliver: 0,
    itemCount: 0,
  })

  const stats: DashboardStats = {
    totalItems: items.length,
    available: 0,
    requested: 0,
    sold: 0,
    totalCustomers: customersResult.count ?? 0,
    needsFollowUp: 0,
    byCurrency: {
      USD: emptyCurrencyTotals(),
      CRC: emptyCurrencyTotals(),
    },
  }

  for (const item of items) {
    const currency: Currency = item.currency === "CRC" ? "CRC" : "USD"
    const bucket = stats.byCurrency[currency]

    if (item.availability_status === "available") stats.available++
    if (item.availability_status === "requested") stats.requested++
    if (item.availability_status === "sold") stats.sold++

    bucket.itemCount++

    if (item.availability_status !== "sold") {
      bucket.inventoryValue += Number(item.price) * (item.quantity ?? 1)
    }
  }

  // Revenue and needs-follow-up from customer_items
  for (const record of records) {
    const itemData = record.items
    if (!itemData) continue
    const currency: Currency = itemData.currency === "CRC" ? "CRC" : "USD"
    const bucket = stats.byCurrency[currency]

    if (record.state === "sold" && record.payment_status === "paid") {
      bucket.paidRevenue += Number(itemData.price)
    }
    if (record.state === "open" && record.payment_status === "unpaid") {
      bucket.pendingRevenue += Number(itemData.price)
    }
    // Sold but not yet paid → need to collect
    if (record.state === "sold" && record.payment_status === "unpaid") {
      bucket.toCollect += Number(itemData.price)
    }
    // Paid but not yet delivered → need to deliver
    if (
      record.state === "sold" &&
      record.payment_status === "paid" &&
      record.fulfillment_status === "pending_pickup"
    ) {
      bucket.toDeliver += Number(itemData.price)
    }

    // Needs follow-up: open, or sold-but-incomplete payment/fulfillment
    const needsAttention =
      record.state === "open" ||
      (record.state === "sold" &&
        !(record.payment_status === "paid" && record.fulfillment_status === "delivered"))
    if (needsAttention) stats.needsFollowUp++
  }

  return stats
}

// ---------------------------------------------------------------------------
// Sales page query
// ---------------------------------------------------------------------------

export const SALES_FILTERS = [
  "all",
  "needs_follow_up",
  "open",
  "sold",
  "cancelled",
  "refunded",
] as const
export type SalesFilter = (typeof SALES_FILTERS)[number]

export const SALES_PAGE_SIZE = 50

/** A request nobody has closed, or a sale still missing its payment or its delivery. */
const NEEDS_FOLLOW_UP =
  "state.eq.open,and(state.eq.sold,or(payment_status.neq.paid,fulfillment_status.neq.delivered))"

export async function getSalesActivity(
  filter: SalesFilter,
  page: number,
): Promise<{ records: CustomerItem[]; total: number; page: number }> {
  const supabase = await createClient()
  const offset = (page - 1) * SALES_PAGE_SIZE

  let query = supabase
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, cancelled_at, paid_at, delivered_at, refunded_at, customer:customers(id, name, phone, notes, created_at, updated_at), item:items(id, name, slug, price, currency, availability_status)",
      { count: "exact" },
    )
    .order("requested_at", { ascending: false })
    // Records requested in the same instant need a fixed order, or paging could skip one.
    .order("id")
    .range(offset, offset + SALES_PAGE_SIZE - 1)

  if (filter === "needs_follow_up") query = query.or(NEEDS_FOLLOW_UP)
  else if (filter !== "all") query = query.eq("state", filter)

  const { data, count, error } = await query
  // The page no longer exists, for example because its last record was completed.
  if (error?.code === "PGRST103" && page > 1) return getSalesActivity(filter, 1)
  if (error) throw error

  return { records: data as unknown as CustomerItem[], total: count ?? 0, page }
}

// ---------------------------------------------------------------------------
// Follow-up buckets for dashboard
// ---------------------------------------------------------------------------

export async function getFollowUpItems(): Promise<FollowUpBuckets> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, paid_at, delivered_at, customer:customers(id, name, phone), item:items(id, name, slug, price, currency)",
    )
    .or(NEEDS_FOLLOW_UP)
    .order("requested_at", { ascending: true })

  if (error) throw error

  const sold = data.filter((record) => record.state === "sold")
  return {
    awaitingPayment: sold.filter((record) => record.payment_status === "unpaid"),
    paidAwaitingDelivery: sold.filter((record) => record.payment_status === "paid"),
    requestedNoAction: data.filter((record) => record.state === "open"),
  }
}
