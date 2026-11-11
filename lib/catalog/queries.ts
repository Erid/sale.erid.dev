import { createClient } from "@/lib/supabase/server"
import type {
  Category,
  Tag,
  Item,
  ItemWithDetails,
  ItemImage,
  List,
  ListWithCover,
  ListWithItems,
} from "./types"
import type { FilterState } from "./types"
import { getImagePublicUrl } from "./image"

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

  // For each list, fetch item count and up to 3 cover images
  const enriched = await Promise.all(
    lists.map(async (list: List) => {
      const { count } = await supabase
        .from("list_items")
        .select("*", { count: "exact", head: true })
        .eq("list_id", list.id)

      // Grab the first 3 items' primary images
      const { data: listItemRows } = await supabase
        .from("list_items")
        .select("item_id")
        .eq("list_id", list.id)
        .order("sort_order")
        .limit(3)

      const itemIds = (listItemRows ?? []).map(
        (r: { item_id: string }) => r.item_id
      )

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

      return {
        ...list,
        item_count: count ?? 0,
        cover_images: coverImages,
      } as ListWithCover
    })
  )

  return enriched
}

export async function getPublicListBySlug(
  slug: string
): Promise<ListWithItems | null> {
  const supabase = await createClient()

  const { data: list, error } = await supabase
    .from("lists")
    .select(LIST_SAFE_COLUMNS)
    .eq("slug", slug)
    .eq("is_public", true)
    .single()

  if (error || !list) return null

  const { count } = await supabase
    .from("list_items")
    .select("*", { count: "exact", head: true })
    .eq("list_id", list.id)

  return {
    ...(list as List),
    item_count: count ?? 0,
    items: [], // items fetched separately via searchItems
  }
}

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

export async function searchItems(opts: {
  listSlug?: string
  filters: FilterState
  limit?: number
  offset?: number
}): Promise<ItemWithDetails[]> {
  const supabase = await createClient()
  const { listSlug, filters, limit = 100, offset = 0 } = opts

  // Call the search_items RPC for full-text search + list scoping
  let query = supabase
    .rpc("search_items", {
      query: filters.q || undefined,
      list_slug: listSlug || undefined,
    })
    .range(offset, offset + limit - 1)

  // Apply additional filters
  if (filters.category) {
    const supabase2 = await createClient()
    const { data: cat } = await supabase2
      .from("categories")
      .select("id")
      .eq("slug", filters.category)
      .single()
    if (cat) query = query.eq("category_id", cat.id)
  }

  if (filters.condition) {
    query = query.eq("condition", filters.condition)
  }

  if (filters.availability !== "all") {
    query = query.eq("availability_status", filters.availability)
  }

  if (filters.minPriceUsd !== "" || filters.maxPriceUsd !== "" || filters.minPriceCrc !== "" || filters.maxPriceCrc !== "") {
    const usdActive = filters.minPriceUsd !== "" || filters.maxPriceUsd !== ""
    const crcActive = filters.minPriceCrc !== "" || filters.maxPriceCrc !== ""

    const usdMin = usdActive && filters.minPriceUsd !== "" ? Number(filters.minPriceUsd) : null
    const usdMax = usdActive && filters.maxPriceUsd !== "" ? Number(filters.maxPriceUsd) : null
    const crcMin = crcActive && filters.minPriceCrc !== "" ? Number(filters.minPriceCrc) : null
    const crcMax = crcActive && filters.maxPriceCrc !== "" ? Number(filters.maxPriceCrc) : null

    const usdParts: string[] = ["currency.eq.USD"]
    if (usdMin !== null) usdParts.push(`price.gte.${usdMin}`)
    if (usdMax !== null) usdParts.push(`price.lte.${usdMax}`)

    const crcParts: string[] = ["currency.eq.CRC"]
    if (crcMin !== null) crcParts.push(`price.gte.${crcMin}`)
    if (crcMax !== null) crcParts.push(`price.lte.${crcMax}`)

    if (usdActive && crcActive) {
      query = query.or(`and(${usdParts.join(",")}),and(${crcParts.join(",")})`)
    } else if (usdActive) {
      query = query.or(`and(${usdParts.join(",")}),currency.eq.CRC`)
    } else {
      query = query.or(`and(${crcParts.join(",")}),currency.eq.USD`)
    }
  }

  // If list is configured to show sold items, showSold toggle overrides
  if (!filters.showSold && filters.availability === "all") {
    // Don't hide sold by default — let the list's show_sold_items config handle it
    // The CatalogShell passes showSold=false when list.show_sold_items=false
  }

  const { data: rawItems, error } = await query
  if (error) throw error
  if (!rawItems || rawItems.length === 0) return []

  // Check constraints in Postgres guarantee these enum-like text columns only
  // ever hold the literal values in Condition/AvailabilityStatus/Currency, but
  // `db:types` can't see check constraints, so it widens them to `string`.
  const items = rawItems as Item[]

  const itemIds = items.map((i: Item) => i.id)

  // Batch fetch images, tags, categories
  const supabase2 = await createClient()
  const [imagesResult, itemTagsResult] = await Promise.all([
    supabase2
      .from("item_images")
      .select("*")
      .in("item_id", itemIds)
      .order("sort_order"),
    supabase2
      .from("item_tags")
      .select("item_id, tags(id, name, name_en, slug)")
      .in("item_id", itemIds),
  ])

  const imagesByItemId = new Map<string, ItemImage[]>()
  for (const img of imagesResult.data ?? []) {
    if (!imagesByItemId.has(img.item_id)) imagesByItemId.set(img.item_id, [])
    imagesByItemId.get(img.item_id)!.push(img as ItemImage)
  }

  const tagsByItemId = new Map<string, Tag[]>()
  for (const row of itemTagsResult.data ?? []) {
    const r = row as { item_id: string; tags: Tag | Tag[] }
    if (!tagsByItemId.has(r.item_id)) tagsByItemId.set(r.item_id, [])
    const tag = Array.isArray(r.tags) ? r.tags[0] : r.tags
    if (tag) tagsByItemId.get(r.item_id)!.push(tag)
  }

  // Fetch category names for all unique category_ids
  const categoryIds = [
    ...new Set(
      items.map((i: Item) => i.category_id).filter(Boolean) as string[]
    ),
  ]
  const categoriesById = new Map<string, Category>()
  if (categoryIds.length > 0) {
    const supabase3 = await createClient()
    const { data: cats } = await supabase3
      .from("categories")
      .select("id, name, name_en, slug")
      .in("id", categoryIds)
    for (const c of cats ?? []) categoriesById.set(c.id, c as Category)
  }

  // Filter by tags if requested
  let enriched: ItemWithDetails[] = items.map((item: Item) => ({
    ...item,
    images: imagesByItemId.get(item.id) ?? [],
    tags: tagsByItemId.get(item.id) ?? [],
    category: item.category_id
      ? (categoriesById.get(item.category_id) ?? null)
      : null,
    primaryListSlug: null,
  }))

  if (filters.tags.length > 0) {
    enriched = enriched.filter((item) =>
      filters.tags.every((tagSlug) => item.tags.some((t) => t.slug === tagSlug))
    )
  }

  return enriched
}

export async function getItemBySlug(
  slug: string
): Promise<ItemWithDetails | null> {
  const supabase = await createClient()

  const { data: item, error } = await supabase
    .from("items")
    .select("*")
    .eq("slug", slug)
    .single()

  if (error || !item) return null

  const supabase2 = await createClient()
  const [imagesResult, itemTagsResult, categoryResult, listResult] =
    await Promise.all([
      supabase2
        .from("item_images")
        .select("*")
        .eq("item_id", item.id)
        .order("sort_order"),
      supabase2
        .from("item_tags")
        .select("tags(id, name, name_en, slug)")
        .eq("item_id", item.id),
      item.category_id
        ? supabase2
            .from("categories")
            .select("id, name, name_en, slug")
            .eq("id", item.category_id)
            .single()
        : Promise.resolve({ data: null }),
      supabase2
        .from("list_items")
        .select("lists!inner(slug, is_public)")
        .eq("item_id", item.id)
        .eq("lists.is_public", true)
        .order("sort_order")
        .limit(1),
    ])

  const tags = (itemTagsResult.data ?? [])
    .map((r: { tags: Tag | Tag[] }) => {
      const t = Array.isArray(r.tags) ? r.tags[0] : r.tags
      return t
    })
    .filter(Boolean) as Tag[]

  const firstListRow = (listResult.data ?? [])[0] as
    | {
        lists:
          | { slug: string; is_public: boolean }
          | { slug: string; is_public: boolean }[]
      }
    | undefined
  const primaryListSlug = firstListRow
    ? Array.isArray(firstListRow.lists)
      ? (firstListRow.lists[0]?.slug ?? null)
      : firstListRow.lists.slug
    : null

  return {
    ...(item as Item),
    images: (imagesResult.data ?? []) as ItemImage[],
    tags,
    category: (categoryResult.data as Category | null) ?? null,
    primaryListSlug,
  }
}

export async function getRelatedItems(
  item: ItemWithDetails,
  limit = 6
): Promise<ItemWithDetails[]> {
  const supabase = await createClient()

  // Build a query via list membership (anon can only see public list items)
  // Use search_items with no query and filter by category server-side
  const { data: candidateRows, error } = await supabase
    .rpc("search_items", { query: undefined, list_slug: undefined })
    .neq("id", item.id)
    .neq("availability_status", "sold")
    .limit(50)

  if (error || !candidateRows) return []

  // Score: 2 pts for same category, 1 pt per shared tag
  const candidates = (candidateRows as Item[])
    .map((c) => {
      let score = 0
      if (item.category_id && c.category_id === item.category_id) score += 2
      return { item: c, score }
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((c) => c.item)

  if (candidates.length === 0) return []

  const candidateIds = candidates.map((c) => c.id)
  const supabase2 = await createClient()
  const [imagesResult, itemTagsResult] = await Promise.all([
    supabase2
      .from("item_images")
      .select("*")
      .in("item_id", candidateIds)
      .eq("is_primary", true)
      .order("sort_order"),
    supabase2
      .from("item_tags")
      .select("item_id, tags(id, name, name_en, slug)")
      .in("item_id", candidateIds),
  ])

  const imagesByItemId = new Map<string, ItemImage[]>()
  for (const img of imagesResult.data ?? []) {
    if (!imagesByItemId.has(img.item_id)) imagesByItemId.set(img.item_id, [])
    imagesByItemId.get(img.item_id)!.push(img as ItemImage)
  }

  const tagsByItemId = new Map<string, Tag[]>()
  for (const row of itemTagsResult.data ?? []) {
    const r = row as { item_id: string; tags: Tag | Tag[] }
    if (!tagsByItemId.has(r.item_id)) tagsByItemId.set(r.item_id, [])
    const tag = Array.isArray(r.tags) ? r.tags[0] : r.tags
    if (tag) tagsByItemId.get(r.item_id)!.push(tag)
  }

  // Re-score with tags now available
  return candidates
    .map((c) => {
      const cTags = tagsByItemId.get(c.id) ?? []
      const sharedTags = cTags.filter((t) =>
        item.tags.some((it) => it.id === t.id)
      ).length
      const catScore =
        item.category_id && c.category_id === item.category_id ? 2 : 0
      return { item: c, score: catScore + sharedTags, tags: cTags }
    })
    .sort((a, b) => b.score - a.score)
    .map(({ item: c, tags }) => ({
      ...c,
      images: imagesByItemId.get(c.id) ?? [],
      tags,
      category: null,
      primaryListSlug: null,
    }))
}

// ---------------------------------------------------------------------------
// Utility: get public image URL (re-export for convenience)
// ---------------------------------------------------------------------------
export { getImagePublicUrl }
