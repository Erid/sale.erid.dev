import { createClient } from "@/lib/supabase/server"
import type {
  Category,
  Currency,
  Tag,
  ItemWithDetails,
  ItemImage,
  List,
  ListWithCover,
  ListWithCount,
  FilterState,
} from "./types"

// ---------------------------------------------------------------------------
// Categories and Tags
// ---------------------------------------------------------------------------

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, name_en, slug")
    .order("name")
  if (error) throw error
  return data ?? []
}

export async function getTags(): Promise<Tag[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, name_en, slug")
    .order("name")
  if (error) throw error
  return data ?? []
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

const LIST_SAFE_COLUMNS =
  "id, name, slug, description, is_public, show_sold_items, created_at, updated_at"

export async function getPublicLists(): Promise<ListWithCover[]> {
  const supabase = await createClient()

  const { data: lists, error } = await supabase
    .from("lists")
    .select(LIST_SAFE_COLUMNS)
    .eq("is_public", true)
    .order("created_at", { ascending: false })

  if (error) throw error
  if (!lists || lists.length === 0) return []

  return Promise.all(
    lists.map(async (list: List) => {
      const { count, itemIds } = await getVisibleItemIds(list)

      let coverImages: ItemImage[] = []
      if (itemIds.length > 0) {
        const { data: imgs } = await supabase
          .from("item_images")
          .select("*")
          .in("item_id", itemIds)
          .eq("is_primary", true)
          .order("sort_order")
          .limit(3)
        coverImages = imgs ?? []
      }

      return { ...list, item_count: count, cover_images: coverImages }
    }),
  )
}

export async function getPublicListBySlug(slug: string): Promise<ListWithCount | null> {
  const supabase = await createClient()

  const { data: list, error } = await supabase
    .from("lists")
    .select(LIST_SAFE_COLUMNS)
    .eq("slug", slug)
    .eq("is_public", true)
    .single()

  if (error || !list) return null

  const { count } = await getVisibleItemIds(list)
  return { ...list, item_count: count }
}

/** The first three items a buyer can see in a collection, and how many there are in all. */
async function getVisibleItemIds(list: List): Promise<{ count: number; itemIds: string[] }> {
  const supabase = await createClient()
  let query = supabase
    .from("list_items")
    .select("item_id, items!inner(availability_status)", { count: "exact" })
    .eq("list_id", list.id)
    .order("sort_order")
    .limit(3)
  if (!list.show_sold_items) query = query.neq("items.availability_status", "sold")

  const { data, count, error } = await query
  if (error) throw error
  return { count: count ?? 0, itemIds: data.map((row) => row.item_id) }
}

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

const ITEM_DETAILS =
  "*, images:item_images(*), tags(id, name, name_en, slug), category:categories(id, name, name_en, slug)"

export async function searchItems(opts: {
  list: Pick<List, "slug" | "show_sold_items">
  filters: FilterState
}): Promise<ItemWithDetails[]> {
  const { list, filters } = opts
  const supabase = await createClient()

  let query = supabase
    .rpc("search_items", { query: filters.q || undefined, list_slug: list.slug })
    .select(ITEM_DETAILS)
    .order("sort_order", { referencedTable: "images" })

  if (!list.show_sold_items) query = query.neq("availability_status", "sold")
  if (filters.availability !== "all") {
    query = query.eq("availability_status", filters.availability)
  }
  if (filters.condition) query = query.eq("condition", filters.condition)
  const price = priceCondition(filters)
  if (price) query = query.or(price)

  const { data, error } = await query
  if (error) throw error

  return toItemsWithDetails(data).filter(
    (item) =>
      (!filters.category || item.category?.slug === filters.category) &&
      filters.tags.every((slug) => item.tags.some((tag) => tag.slug === slug)),
  )
}

export async function getItemBySlug(slug: string): Promise<ItemWithDetails | null> {
  const supabase = await createClient()

  const { data: item, error } = await supabase
    .from("items")
    .select(ITEM_DETAILS)
    .eq("slug", slug)
    .order("sort_order", { referencedTable: "images" })
    .single()

  if (error || !item) return null

  const { data: listRows } = await supabase
    .from("list_items")
    .select("lists!inner(slug, is_public)")
    .eq("item_id", item.id)
    .eq("lists.is_public", true)
    .order("sort_order")
    .limit(1)

  const [details] = toItemsWithDetails([item])
  return { ...details, primaryListSlug: listRows?.[0]?.lists.slug ?? null }
}

/** Unsold items ranked by likeness: two points for the same category, one per shared tag. */
export async function getRelatedItems(
  item: ItemWithDetails,
  limit = 6,
): Promise<ItemWithDetails[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .rpc("search_items", {})
    .select(ITEM_DETAILS)
    .neq("id", item.id)
    .neq("availability_status", "sold")
    .order("sort_order", { referencedTable: "images" })

  if (error) return []

  const tagIds = new Set(item.tags.map((tag) => tag.id))
  return toItemsWithDetails(data)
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

/** A price range applies to its own currency only; items in the other currency stay visible. */
function priceCondition(filters: FilterState): string | null {
  const usd = priceRange("USD", filters.minPriceUsd, filters.maxPriceUsd)
  const crc = priceRange("CRC", filters.minPriceCrc, filters.maxPriceCrc)
  if (!usd && !crc) return null
  return `${usd ?? "currency.eq.USD"},${crc ?? "currency.eq.CRC"}`
}

function priceRange(currency: Currency, min: number | "", max: number | ""): string | null {
  if (min === "" && max === "") return null
  const parts = [`currency.eq.${currency}`]
  if (min !== "") parts.push(`price.gte.${min}`)
  if (max !== "") parts.push(`price.lte.${max}`)
  return `and(${parts.join(",")})`
}

/**
 * Check constraints keep condition, status and currency to the values in Condition,
 * AvailabilityStatus and Currency, but the generated types widen them to `string`.
 */
function toItemsWithDetails(rows: unknown[]): ItemWithDetails[] {
  return (rows as Omit<ItemWithDetails, "primaryListSlug">[]).map((row) => ({
    ...row,
    primaryListSlug: null,
  }))
}
