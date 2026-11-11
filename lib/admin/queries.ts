import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Item, ItemImage, Tag, Category, List, Currency, CustomerItem } from "@/lib/catalog/types"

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
  activeRecord?: CustomerItem | null
}

export interface AdminListRow extends List {
  item_count: number
}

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
  deliveredAwaitingPayment: FollowUpRecord[]
  paidAwaitingDelivery: FollowUpRecord[]
  requestedNoAction: FollowUpRecord[]
}

export interface ListRevenue {
  id: string
  name: string
  slug: string
  paidRevenue: Record<Currency, number>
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
    if (record.state === "sold" && record.payment_status === "paid" && record.fulfillment_status === "pending_pickup") {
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
// Recent activity for dashboard
// ---------------------------------------------------------------------------

export async function getRecentCustomerItems(limit = 8): Promise<CustomerItem[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, cancelled_at, paid_at, delivered_at, refunded_at, customers(id, name, phone, notes, created_at, updated_at), items(id, name, slug, price, currency, availability_status)"
    )
    .order("requested_at", { ascending: false })
    .limit(limit)

  return ((data ?? []) as unknown[]).map((r) => {
    const row = r as Record<string, unknown>
    const { customers, items, ...rest } = row
    return { ...rest, customer: customers, item: items } as unknown as CustomerItem
  })
}

// ---------------------------------------------------------------------------
// Sales page query
// ---------------------------------------------------------------------------

export type SalesFilter = "all" | "needs_follow_up" | "open" | "sold" | "cancelled" | "refunded"

export async function getSalesActivity(opts: {
  filter?: SalesFilter
  page?: number
  pageSize?: number
}): Promise<{ records: CustomerItem[]; total: number }> {
  const supabase = await createClient()
  const { filter = "all", page = 1, pageSize = 50 } = opts
  const offset = (page - 1) * pageSize

  let query = supabase
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, cancelled_at, paid_at, delivered_at, refunded_at, customers(id, name, phone, notes, created_at, updated_at), items(id, name, slug, price, currency, availability_status)",
      { count: "exact" }
    )
    .order("requested_at", { ascending: false })
    .range(offset, offset + pageSize - 1)

  if (filter === "open") {
    query = query.eq("state", "open")
  } else if (filter === "sold") {
    query = query.eq("state", "sold")
  } else if (filter === "cancelled") {
    query = query.eq("state", "cancelled")
  } else if (filter === "refunded") {
    query = query.eq("state", "refunded")
  }
  // "needs_follow_up" is filtered client-side after fetch for simplicity,
  // or we can use a server-side or clause:
  // open OR (sold AND (payment_status != 'paid' OR fulfillment_status != 'delivered'))

  const { data, count, error } = await query
  if (error) throw error

  let records = ((data ?? []) as unknown[]).map((r) => {
    const row = r as Record<string, unknown>
    const { customers, items, ...rest } = row
    return { ...rest, customer: customers, item: items } as unknown as CustomerItem
  })

  if (filter === "needs_follow_up") {
    records = records.filter(
      (r) =>
        r.state === "open" ||
        (r.state === "sold" &&
          !(r.payment_status === "paid" && r.fulfillment_status === "delivered"))
    )
  }

  return { records, total: count ?? 0 }
}

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

export async function getAdminItems(opts: {
  q?: string
  categoryId?: string
  availability?: string
  page?: number
  pageSize?: number
}): Promise<{ items: AdminItemRow[]; total: number }> {
  const supabase = await createClient()
  const { q, categoryId, availability, page = 1, pageSize = 50 } = opts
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

  const { data: rawItems, count, error } = await query
  if (error) throw error
  if (!rawItems || rawItems.length === 0) return { items: [], total: count ?? 0 }

  // See the matching note in lib/catalog/queries.ts::searchItems — check
  // constraints keep these columns to their literal unions in Postgres, but
  // db:types can't see check constraints so it widens them to `string`.
  const items = rawItems as Item[]

  const itemIds = items.map((i: Item) => i.id)
  const supabase2 = await createClient()

  const [imagesResult, tagsResult, listItemsResult, activeRecordsResult] = await Promise.all([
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
    supabase2
      .from("customer_items")
      .select("id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, cancelled_at, paid_at, delivered_at, refunded_at, customers(id, name, phone, notes, created_at, updated_at)")
      .in("item_id", itemIds)
      .in("state", ["open", "sold"])
      .order("requested_at", { ascending: false }),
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

  // Pick the most recent active record per item (open first, then sold)
  const activeByItemId = new Map<string, CustomerItem>()
  for (const row of (activeRecordsResult.data ?? []) as unknown[]) {
    const r = row as Record<string, unknown>
    const { customers, ...rest } = r
    const record = { ...rest, customer: customers } as unknown as CustomerItem
    const existing = activeByItemId.get(record.item_id)
    if (!existing || (record.state === "open" && existing.state !== "open")) {
      activeByItemId.set(record.item_id, record)
    }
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
    activeRecord: activeByItemId.get(item.id) ?? null,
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

// ---------------------------------------------------------------------------
// Follow-up buckets for dashboard
// ---------------------------------------------------------------------------

export async function getFollowUpItems(): Promise<FollowUpBuckets> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, paid_at, delivered_at, customers(id, name, phone), items(id, name, slug, price, currency)"
    )
    .in("state", ["open", "sold"])
    .order("requested_at", { ascending: true })

  if (error) throw error

  const records = ((data ?? []) as unknown[]).map((r) => {
    const row = r as Record<string, unknown>
    const { customers, items, ...rest } = row
    return { ...rest, customer: customers, item: items } as unknown as FollowUpRecord
  })

  const deliveredAwaitingPayment = records.filter(
    (r) =>
      r.state === "sold" &&
      r.payment_status === "unpaid" &&
      r.fulfillment_status === "delivered"
  )
  const paidAwaitingDelivery = records.filter(
    (r) =>
      r.state === "sold" &&
      r.payment_status === "paid" &&
      r.fulfillment_status === "pending_pickup"
  )
  const requestedNoAction = records.filter((r) => r.state === "open")

  return { deliveredAwaitingPayment, paidAwaitingDelivery, requestedNoAction }
}

// ---------------------------------------------------------------------------
// Per-list paid revenue for dashboard and lists page
// ---------------------------------------------------------------------------

export async function getListRevenue(): Promise<ListRevenue[]> {
  const supabase = await createClient()

  const { data: lists, error: listsError } = await supabase
    .from("lists")
    .select("id, name, slug")
    .order("created_at", { ascending: false })

  if (listsError) throw listsError
  if (!lists || lists.length === 0) return []

  const { data: soldItems, error: soldError } = await supabase
    .from("list_items")
    .select("list_id, items(id, price, currency, customer_items(state, payment_status))")

  if (soldError) throw soldError

  type SoldRow = {
    list_id: string
    items: { id: string; price: number; currency: string; customer_items: { state: string; payment_status: string }[] } | null
  }

  const revenueByList = new Map<string, Record<Currency, number>>()
  for (const list of lists) {
    revenueByList.set(list.id, { USD: 0, CRC: 0 })
  }

  for (const row of (soldItems ?? []) as unknown as SoldRow[]) {
    const item = row.items
    if (!item) continue
    const currency: Currency = item.currency === "CRC" ? "CRC" : "USD"
    const hasPaidSale = item.customer_items?.some(
      (ci) => ci.state === "sold" && ci.payment_status === "paid"
    )
    if (hasPaidSale) {
      const bucket = revenueByList.get(row.list_id)
      if (bucket) bucket[currency] += Number(item.price)
    }
  }

  return lists.map((list) => ({
    id: list.id,
    name: list.name,
    slug: list.slug,
    paidRevenue: revenueByList.get(list.id) ?? { USD: 0, CRC: 0 },
  }))
}
