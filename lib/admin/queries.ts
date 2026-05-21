import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Item, ItemImage, Tag, Category, List, Currency } from "@/lib/catalog/types"

// ---------------------------------------------------------------------------
// Admin-safe column list for lists (excludes whatsapp_phone which is column-
// revoked for anon/authenticated; the phone is fetched via service_role in the
// /api/admin/lists/[id]/phone route).
// ---------------------------------------------------------------------------
const ADMIN_LIST_COLUMNS =
  "id, name, slug, description, is_public, show_sold_items, created_at, updated_at"

// ---------------------------------------------------------------------------
// Types returned by admin queries
// ---------------------------------------------------------------------------

export interface AdminItemRow extends Item {
  images: ItemImage[]
  tags: Tag[]
  category: Category | null
  list_ids: string[]
}

export interface AdminListRow extends List {
  item_count: number
}

export interface CurrencyTotals {
  inventoryValue: number
  paidRevenue: number
  pendingRevenue: number
  itemCount: number
}

export interface DashboardStats {
  totalItems: number
  available: number
  requested: number
  sold: number
  paid: number
  delivered: number
  byCurrency: Record<Currency, CurrencyTotals>
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("items")
    .select(
      "availability_status, payment_status, fulfillment_status, price, quantity, currency"
    )

  if (error) throw error

  const rows = data ?? []

  const emptyCurrencyTotals = (): CurrencyTotals => ({
    inventoryValue: 0,
    paidRevenue: 0,
    pendingRevenue: 0,
    itemCount: 0,
  })

  const stats: DashboardStats = {
    totalItems: rows.length,
    available: 0,
    requested: 0,
    sold: 0,
    paid: 0,
    delivered: 0,
    byCurrency: {
      USD: emptyCurrencyTotals(),
      CRC: emptyCurrencyTotals(),
    },
  }

  for (const row of rows) {
    const currency: Currency = row.currency === "CRC" ? "CRC" : "USD"
    const bucket = stats.byCurrency[currency]

    if (row.availability_status === "available") stats.available++
    if (row.availability_status === "requested") stats.requested++
    if (row.availability_status === "sold") stats.sold++
    if (row.payment_status === "paid") stats.paid++
    if (row.fulfillment_status === "delivered") stats.delivered++

    bucket.itemCount++

    if (row.availability_status !== "sold") {
      bucket.inventoryValue += Number(row.price) * (row.quantity ?? 1)
    }
    if (row.payment_status === "paid") {
      bucket.paidRevenue += Number(row.price)
    }
    if (
      row.availability_status === "requested" &&
      row.payment_status === "unpaid"
    ) {
      bucket.pendingRevenue += Number(row.price)
    }
  }

  return stats
}

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

export async function getAdminItems(opts: {
  q?: string
  categoryId?: string
  availability?: string
  payment?: string
  page?: number
  pageSize?: number
}): Promise<{ items: AdminItemRow[]; total: number }> {
  const supabase = await createClient()
  const { q, categoryId, availability, payment, page = 1, pageSize = 50 } = opts
  const offset = (page - 1) * pageSize

  let query = supabase
    .from("items")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + pageSize - 1)

  if (q) {
    query = query.or(`name.ilike.%${q}%,slug.ilike.%${q}%`)
  }
  if (categoryId) {
    query = query.eq("category_id", categoryId)
  }
  if (availability && availability !== "all") {
    query = query.eq("availability_status", availability)
  }
  if (payment && payment !== "all") {
    query = query.eq("payment_status", payment)
  }

  const { data: items, count, error } = await query
  if (error) throw error
  if (!items || items.length === 0) return { items: [], total: count ?? 0 }

  const itemIds = items.map((i: Item) => i.id)
  const supabase2 = await createClient()

  const [imagesResult, tagsResult, listItemsResult] = await Promise.all([
    supabase2
      .from("item_images")
      .select("*")
      .in("item_id", itemIds)
      .order("sort_order"),
    supabase2
      .from("item_tags")
      .select("item_id, tags(id, name, name_en, slug)")
      .in("item_id", itemIds),
    supabase2
      .from("list_items")
      .select("item_id, list_id")
      .in("item_id", itemIds),
  ])

  const imagesByItemId = new Map<string, ItemImage[]>()
  for (const img of imagesResult.data ?? []) {
    if (!imagesByItemId.has(img.item_id)) imagesByItemId.set(img.item_id, [])
    imagesByItemId.get(img.item_id)!.push(img as ItemImage)
  }

  const tagsByItemId = new Map<string, Tag[]>()
  for (const row of tagsResult.data ?? []) {
    const r = row as { item_id: string; tags: Tag | Tag[] }
    if (!tagsByItemId.has(r.item_id)) tagsByItemId.set(r.item_id, [])
    const tag = Array.isArray(r.tags) ? r.tags[0] : r.tags
    if (tag) tagsByItemId.get(r.item_id)!.push(tag)
  }

  const listIdsByItemId = new Map<string, string[]>()
  for (const row of listItemsResult.data ?? []) {
    const r = row as { item_id: string; list_id: string }
    if (!listIdsByItemId.has(r.item_id)) listIdsByItemId.set(r.item_id, [])
    listIdsByItemId.get(r.item_id)!.push(r.list_id)
  }

  // Fetch categories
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

  const enriched: AdminItemRow[] = items.map((item: Item) => ({
    ...item,
    images: imagesByItemId.get(item.id) ?? [],
    tags: tagsByItemId.get(item.id) ?? [],
    category: item.category_id
      ? (categoriesById.get(item.category_id) ?? null)
      : null,
    list_ids: listIdsByItemId.get(item.id) ?? [],
  }))

  return { items: enriched, total: count ?? 0 }
}

export async function getAdminItem(id: string): Promise<AdminItemRow | null> {
  const supabase = await createClient()

  const { data: item, error } = await supabase
    .from("items")
    .select("*")
    .eq("id", id)
    .single()

  if (error || !item) return null

  const supabase2 = await createClient()
  const [imagesResult, tagsResult, listItemsResult, categoryResult] =
    await Promise.all([
      supabase2
        .from("item_images")
        .select("*")
        .eq("item_id", id)
        .order("sort_order"),
      supabase2
        .from("item_tags")
        .select("tags(id, name, name_en, slug)")
        .eq("item_id", id),
      supabase2.from("list_items").select("list_id").eq("item_id", id),
      item.category_id
        ? supabase2
            .from("categories")
            .select("id, name, name_en, slug")
            .eq("id", item.category_id)
            .single()
        : Promise.resolve({ data: null }),
    ])

  const tags = (tagsResult.data ?? [])
    .map((r: { tags: Tag | Tag[] }) => {
      const t = Array.isArray(r.tags) ? r.tags[0] : r.tags
      return t
    })
    .filter(Boolean) as Tag[]

  const list_ids = (listItemsResult.data ?? []).map(
    (r: { list_id: string }) => r.list_id
  )

  return {
    ...(item as Item),
    images: (imagesResult.data ?? []) as ItemImage[],
    tags,
    category: (categoryResult.data as Category | null) ?? null,
    list_ids,
  }
}

// ---------------------------------------------------------------------------
// Lists (safe columns — excludes whatsapp_phone)
// ---------------------------------------------------------------------------

export async function getAdminLists(): Promise<AdminListRow[]> {
  const supabase = await createClient()

  const { data: lists, error } = await supabase
    .from("lists")
    .select(ADMIN_LIST_COLUMNS)
    .order("created_at", { ascending: false })

  if (error) throw error
  if (!lists || lists.length === 0) return []

  const supabase2 = await createClient()
  const enriched = await Promise.all(
    lists.map(async (list: List) => {
      const { count } = await supabase2
        .from("list_items")
        .select("*", { count: "exact", head: true })
        .eq("list_id", list.id)
      return { ...list, item_count: count ?? 0 } as AdminListRow
    })
  )

  return enriched
}

export async function getAdminList(id: string): Promise<AdminListRow | null> {
  const supabase = await createClient()

  const { data: list, error } = await supabase
    .from("lists")
    .select(ADMIN_LIST_COLUMNS)
    .eq("id", id)
    .single()

  if (error || !list) return null

  const { count } = await supabase
    .from("list_items")
    .select("*", { count: "exact", head: true })
    .eq("list_id", id)

  return { ...(list as List), item_count: count ?? 0 }
}

export async function getListItemIds(listId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("list_items")
    .select("item_id")
    .eq("list_id", listId)
    .order("sort_order")
  return (data ?? []).map((r: { item_id: string }) => r.item_id)
}

// ---------------------------------------------------------------------------
// Slug uniqueness checks
// ---------------------------------------------------------------------------

export async function isItemSlugTaken(
  slug: string,
  excludeId?: string
): Promise<boolean> {
  const supabase = await createClient()
  let query = supabase.from("items").select("id").eq("slug", slug)
  if (excludeId) query = query.neq("id", excludeId)
  const { data } = await query.limit(1)
  return (data?.length ?? 0) > 0
}

export async function isListSlugTaken(
  slug: string,
  excludeId?: string
): Promise<boolean> {
  const supabase = await createClient()
  let query = supabase.from("lists").select("id").eq("slug", slug)
  if (excludeId) query = query.neq("id", excludeId)
  const { data } = await query.limit(1)
  return (data?.length ?? 0) > 0
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export interface AdminCategoryRow {
  id: string
  name: string
  name_en: string
  slug: string
  created_at: string
  item_count: number
}

export async function getAdminCategories(): Promise<AdminCategoryRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, name_en, slug, created_at")
    .order("name")
  if (error) throw error
  if (!data || data.length === 0) return []

  const supabase2 = await createClient()
  const counts = await Promise.all(
    data.map(async (cat) => {
      const { count } = await supabase2
        .from("items")
        .select("*", { count: "exact", head: true })
        .eq("category_id", cat.id)
      return { id: cat.id, count: count ?? 0 }
    })
  )
  const countById = new Map(counts.map((c) => [c.id, c.count]))

  return data.map((cat) => ({ ...cat, item_count: countById.get(cat.id) ?? 0 }))
}

export async function isCategorySlugTaken(
  slug: string,
  excludeId?: string
): Promise<boolean> {
  const supabase = await createClient()
  let query = supabase.from("categories").select("id").eq("slug", slug)
  if (excludeId) query = query.neq("id", excludeId)
  const { data } = await query.limit(1)
  return (data?.length ?? 0) > 0
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

export interface AdminTagRow {
  id: string
  name: string
  name_en: string
  slug: string
  created_at: string
  item_count: number
}

export async function getAdminTags(): Promise<AdminTagRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, name_en, slug, created_at")
    .order("name")
  if (error) throw error
  if (!data || data.length === 0) return []

  const supabase2 = await createClient()
  const counts = await Promise.all(
    data.map(async (tag) => {
      const { count } = await supabase2
        .from("item_tags")
        .select("*", { count: "exact", head: true })
        .eq("tag_id", tag.id)
      return { id: tag.id, count: count ?? 0 }
    })
  )
  const countById = new Map(counts.map((c) => [c.id, c.count]))

  return data.map((tag) => ({ ...tag, item_count: countById.get(tag.id) ?? 0 }))
}

export async function isTagSlugTaken(
  slug: string,
  excludeId?: string
): Promise<boolean> {
  const supabase = await createClient()
  let query = supabase.from("tags").select("id").eq("slug", slug)
  if (excludeId) query = query.neq("id", excludeId)
  const { data } = await query.limit(1)
  return (data?.length ?? 0) > 0
}
