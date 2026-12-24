import "server-only"
import type { AvailabilityStatus, Customer, Item, ItemImage, Tag } from "@/lib/catalog/types"
import { containsPattern } from "@/lib/supabase/search"
import { createClient } from "@/lib/supabase/server"

export const ITEMS_PAGE_SIZE = 50

export interface ItemFilters {
  q: string
  /** A category's id, or "" for all. */
  category: string
  availability: AvailabilityStatus | "all"
}

type Thumbnail = Pick<ItemImage, "storage_path" | "alt_text" | "is_primary">

export interface ItemRow extends Pick<
  Item,
  "id" | "name" | "slug" | "price" | "currency" | "condition" | "availability_status"
> {
  images: Thumbnail[]
  category: { name: string } | null
  /** Who has an open request for it or, without one, who bought it last. */
  customer: Pick<Customer, "id" | "name"> | null
  /** Every request and sale it ever had, including cancelled ones. */
  sales_count: number
}

export interface ItemDetails extends Item {
  images: ItemImage[]
  tags: Tag[]
  list_ids: string[]
}

/** What a collection needs to show an item that can be added to it. */
export interface ItemOption extends Pick<Item, "id" | "name" | "availability_status"> {
  images: Thumbnail[]
}

/** One page of items, newest first. */
export async function getItems(
  filters: ItemFilters,
  page: number,
): Promise<{ items: ItemRow[]; total: number; page: number }> {
  const supabase = await createClient()
  const offset = (page - 1) * ITEMS_PAGE_SIZE
  let query = supabase
    .from("items")
    .select(
      "id, name, slug, price, currency, condition, availability_status, category:categories(name), images:item_images(storage_path, alt_text, is_primary), sales:customer_items(state, customer:customers(id, name))",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    // Imported items can share a creation time and need a fixed order, or paging could skip one.
    .order("id")
    .order("sort_order", { referencedTable: "item_images" })
    .order("requested_at", { referencedTable: "customer_items", ascending: false })
    .range(offset, offset + ITEMS_PAGE_SIZE - 1)

  const q = filters.q.trim()
  if (q) query = query.or(`name.ilike.${containsPattern(q)},slug.ilike.${containsPattern(q)}`)
  if (filters.category) query = query.eq("category_id", filters.category)
  if (filters.availability !== "all") query = query.eq("availability_status", filters.availability)

  const { data, count, error } = await query
  // The page no longer exists, for example because its last item was deleted.
  if (error?.code === "PGRST103" && page > 1) return getItems(filters, 1)
  if (error) throw error

  const items = data.map(({ sales, ...item }) => {
    const current =
      sales.find((sale) => sale.state === "open") ?? sales.find((sale) => sale.state === "sold")
    return { ...item, customer: current?.customer ?? null, sales_count: sales.length } as ItemRow
  })
  return { items, total: count ?? 0, page }
}

export async function getItem(id: string): Promise<ItemDetails | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("items")
    .select("*, images:item_images(*), tags(id, name, name_en, slug), list_items(list_id)")
    .eq("id", id)
    .order("sort_order", { referencedTable: "item_images" })
    .single()
  if (error) return null

  const { list_items, ...item } = data
  return { ...item, list_ids: list_items.map((row) => row.list_id) } as ItemDetails
}

/** Items a seller can add to a collection, newest first. The API returns at most 1,000. */
export async function getItemOptions(): Promise<ItemOption[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("items")
    .select("id, name, availability_status, images:item_images(storage_path, alt_text, is_primary)")
    .order("created_at", { ascending: false })
    .order("sort_order", { referencedTable: "item_images" })
  if (error) throw error
  return data as ItemOption[]
}
