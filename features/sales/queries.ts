import "server-only"
import type { Customer, CustomerItem, Item } from "@/lib/catalog/types"
import { createClient } from "@/lib/supabase/server"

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
export const NEEDS_FOLLOW_UP =
  "state.eq.open,and(state.eq.sold,or(payment_status.neq.paid,fulfillment_status.neq.delivered))"

type Sale = Omit<CustomerItem, "item" | "customer">

export interface SaleRow extends Sale {
  customer: Pick<Customer, "id" | "name"> | null
  item: Pick<Item, "name" | "slug" | "price" | "currency">
}

export interface ItemSale extends Sale {
  customer: Pick<Customer, "id" | "name" | "phone"> | null
}

/** One page of requests and sales, newest request first. */
export async function getSales(
  filter: SalesFilter,
  page: number,
): Promise<{ sales: SaleRow[]; total: number; page: number }> {
  const supabase = await createClient()
  const offset = (page - 1) * SALES_PAGE_SIZE
  let query = supabase
    .from("customer_items")
    .select("*, customer:customers(id, name), item:items(name, slug, price, currency)", {
      count: "exact",
    })
    .order("requested_at", { ascending: false })
    // Records requested in the same instant need a fixed order, or paging could skip one.
    .order("id")
    .range(offset, offset + SALES_PAGE_SIZE - 1)

  if (filter === "needs_follow_up") query = query.or(NEEDS_FOLLOW_UP)
  else if (filter !== "all") query = query.eq("state", filter)

  const { data, count, error } = await query
  // The page no longer exists, for example because its last record was completed.
  if (error?.code === "PGRST103" && page > 1) return getSales(filter, 1)
  if (error) throw error

  return { sales: data as SaleRow[], total: count ?? 0, page }
}

/** Every request and sale an item has had, newest request first. Empty for buyers. */
export async function getItemSales(itemId: string): Promise<ItemSale[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("customer_items")
    .select("*, customer:customers(id, name, phone)")
    .eq("item_id", itemId)
    .order("requested_at", { ascending: false })
  if (error) throw error
  return data as ItemSale[]
}
