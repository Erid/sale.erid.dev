import "server-only"
import { cache } from "react"
import type { Category, Currency, Item, ItemImage, List, Tag } from "@/lib/domain"
import { crcPerUsd } from "@/lib/exchange-rate"
import { mainPhoto } from "@/lib/photos"
import { createClient } from "@/lib/supabase/server"
import { hasLinkedPrice, type Filters } from "./filters"
import { toColones, type PriceRange } from "./price-range"

export interface Collection extends List {
  /** How many of its items a buyer can see. */
  item_count: number
  /** When the collection or one of those items last changed. */
  changed_at: string
  /** Up to three, from the first items that have a photo. */
  cover_photos: ItemImage[]
}

export interface CatalogItem extends Item {
  images: ItemImage[]
  tags: Tag[]
  category: Category | null
}

export interface ItemPage extends CatalogItem {
  /** The public collections it is in, newest first. A buyer requests it through one of them. */
  lists: Pick<List, "slug" | "name">[]
}

// Visitors can't read every column, so `*` would fail.
const LIST_COLUMNS =
  "id, name, slug, description, is_public, show_sold_items, created_at, updated_at"

const ITEM_DETAILS =
  "*, images:item_images(*), tags(id, name, name_en, slug), category:categories(id, name, name_en, slug)"

/** Public collections, newest first. */
export async function getPublicCollections(): Promise<Collection[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("lists")
    .select(LIST_COLUMNS)
    .eq("is_public", true)
    .order("created_at", { ascending: false })
  if (error) throw error

  return Promise.all(data.map(toCollection))
}

/** Null when there is no such collection or it is private. Cached for the page and its metadata. */
export const getPublicCollection = cache(async (slug: string): Promise<Collection | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("lists")
    .select(LIST_COLUMNS)
    .eq("slug", slug)
    .eq("is_public", true)
    .maybeSingle()
  if (error) throw error

  return data && toCollection(data)
})

/** The items of a collection that match the filters, in the seller's order. */
export async function searchItems(
  list: Pick<List, "slug" | "show_sold_items">,
  filters: Filters,
): Promise<CatalogItem[]> {
  const supabase = await createClient()

  let query = supabase
    .rpc("search_items", { query: filters.q || undefined, list_slug: list.slug })
    .select(ITEM_DETAILS)
    .order("sort_order", { referencedTable: "images" })

  if (!list.show_sold_items) query = query.neq("availability_status", "sold")
  if (filters.availability) query = query.eq("availability_status", filters.availability)
  if (filters.condition) query = query.eq("condition", filters.condition)
  const price = priceCondition(filters, crcPerUsd())
  if (price) query = query.or(price)

  const { data, error } = await query
  if (error) throw error

  return data.filter(
    (item) =>
      (!filters.category || item.category?.slug === filters.category) &&
      filters.tags.every((slug) => item.tags.some((tag) => tag.slug === slug)),
  )
}

/** The categories a buyer can filter a collection by: those of the items they can see in it. */
export async function getCollectionCategories(
  list: Pick<List, "id" | "show_sold_items">,
): Promise<Category[]> {
  const supabase = await createClient()
  let query = supabase
    .from("categories")
    .select("id, name, name_en, slug, items!inner(list_items!inner(list_id))")
    .eq("items.list_items.list_id", list.id)
    .order("name")
  if (!list.show_sold_items) query = query.neq("items.availability_status", "sold")

  const { data, error } = await query
  if (error) throw error
  return data.map(({ id, name, name_en, slug }) => ({ id, name, name_en, slug }))
}

/** Null when there is no such item or the visitor can't see it. Cached like the collection. */
export const getItemPage = cache(async (slug: string): Promise<ItemPage | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("items")
    .select(ITEM_DETAILS)
    .eq("slug", slug)
    .order("sort_order", { referencedTable: "images" })
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  const { data: lists, error: listsError } = await supabase
    .from("lists")
    .select("slug, name, list_items!inner(item_id)")
    .eq("list_items.item_id", data.id)
    .eq("is_public", true)
    .order("created_at", { ascending: false })
  if (listsError) throw listsError

  return { ...data, lists: lists.map(({ slug, name }) => ({ slug, name })) }
})

/** Unsold public items ranked by likeness: two points for the same category, one per shared tag. */
export async function getRelatedItems(item: CatalogItem, limit = 6): Promise<CatalogItem[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .rpc("search_items", {})
    .select(ITEM_DETAILS)
    .neq("id", item.id)
    .neq("availability_status", "sold")
    .order("sort_order", { referencedTable: "images" })
  if (error) {
    // The item is what the buyer came for, so its page still opens without them.
    console.error("Loading related items failed", error)
    return []
  }

  const tagIds = new Set(item.tags.map((tag) => tag.id))
  return data
    .map((candidate) => {
      const sameCategory = item.category_id && candidate.category_id === item.category_id
      const sharedTags = candidate.tags.filter((tag) => tagIds.has(tag.id)).length
      return { candidate, score: (sameCategory ? 2 : 0) + sharedTags }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ candidate }) => candidate)
}

/** What search engines should know about: every public collection and the items in them. */
export async function getPublicPages() {
  const supabase = await createClient()
  const [collections, items] = await Promise.all([
    supabase.from("lists").select("slug, updated_at").eq("is_public", true),
    supabase.rpc("search_items", {}).select("slug, updated_at"),
  ])
  if (collections.error) throw collections.error
  if (items.error) throw items.error
  return { collections: collections.data, items: items.data }
}

async function toCollection(list: List): Promise<Collection> {
  const supabase = await createClient()
  // Counts them all, and returns only the one that changed last.
  let count = supabase
    .from("list_items")
    .select("items!inner(availability_status, updated_at)", { count: "exact" })
    .eq("list_id", list.id)
    .order("items(updated_at)", { ascending: false })
    .limit(1)
  let covers = supabase
    .from("list_items")
    .select("items!inner(availability_status, images:item_images!inner(*))")
    .eq("list_id", list.id)
    .order("sort_order")
    .order("sort_order", { referencedTable: "items.images" })
    .limit(3)
  if (!list.show_sold_items) {
    count = count.neq("items.availability_status", "sold")
    covers = covers.neq("items.availability_status", "sold")
  }

  const [counted, covered] = await Promise.all([count, covers])
  if (counted.error) throw counted.error
  if (covered.error) throw covered.error
  const [lastChanged] = counted.data
  return {
    ...list,
    item_count: counted.count ?? 0,
    changed_at:
      lastChanged && lastChanged.items.updated_at > list.updated_at
        ? lastChanged.items.updated_at
        : list.updated_at,
    cover_photos: covered.data.flatMap(({ items }) => mainPhoto(items.images) ?? []),
  }
}

/** One range for both currencies, or one for each, where a currency without a range shows it all. */
function priceCondition(filters: Filters, crcPerUsd: number): string | null {
  const linked = { min: filters.minPrice, max: filters.maxPrice }
  const usd = hasLinkedPrice(filters) ? linked : { min: filters.minUsd, max: filters.maxUsd }
  const crc = hasLinkedPrice(filters)
    ? toColones(linked, crcPerUsd)
    : { min: filters.minCrc, max: filters.maxCrc }
  const isOpen = ({ min, max }: PriceRange) => min === null && max === null
  if (isOpen(usd) && isOpen(crc)) return null
  return `${within("USD", usd)},${within("CRC", crc)}`
}

function within(currency: Currency, { min, max }: PriceRange): string {
  const parts = [`currency.eq.${currency}`]
  if (min !== null) parts.push(`price.gte.${min}`)
  if (max !== null) parts.push(`price.lte.${max}`)
  return `and(${parts.join(",")})`
}
