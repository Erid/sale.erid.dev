import "server-only"
import type { Currency, List } from "@/lib/catalog/types"
import { createClient } from "@/lib/supabase/server"

export interface CollectionRow extends List {
  item_count: number
}

export interface CollectionDetails extends List {
  whatsapp_phone: string
  /** In the order they appear in the collection. */
  item_ids: string[]
}

export interface CollectionRevenue {
  id: string
  name: string
  paidRevenue: Record<Currency, number>
}

export async function getCollections(): Promise<CollectionRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("lists")
    .select(
      "id, name, slug, description, is_public, show_sold_items, created_at, updated_at, list_items(count)",
    )
    .order("created_at", { ascending: false })
  if (error) throw error

  return data.map(({ list_items, ...list }) => ({ ...list, item_count: list_items[0]?.count ?? 0 }))
}

/** One collection with its phone number, which only sellers can read. */
export async function getCollection(id: string): Promise<CollectionDetails | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("lists")
    .select("*, list_items(item_id)")
    .eq("id", id)
    .order("sort_order", { referencedTable: "list_items" })
    .single()
  if (error) return null

  const { list_items, ...list } = data
  return { ...list, item_ids: list_items.map((row) => row.item_id) }
}

/** What each collection's paid sales add up to. An item in two collections counts in both. */
export async function getCollectionRevenue(): Promise<CollectionRevenue[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("lists")
    .select("id, name, list_items(items(price, currency, customer_items(state, payment_status)))")
    .order("created_at", { ascending: false })
  if (error) throw error

  return data.map(({ id, name, list_items }) => {
    const paidRevenue: Record<Currency, number> = { USD: 0, CRC: 0 }
    for (const { items: item } of list_items) {
      const isPaid = item.customer_items.some(
        (sale) => sale.state === "sold" && sale.payment_status === "paid",
      )
      if (isPaid) paidRevenue[item.currency as Currency] += Number(item.price)
    }
    return { id, name, paidRevenue }
  })
}
