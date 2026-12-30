// Fills local Supabase with a demo collection, a few sales and a seller to sign in with.
// `pnpm db:seed` replaces the demo collection; `pnpm db:seed --keep` leaves an existing one alone.
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/lib/supabase/database"
import { customers, items, list, seller, type DemoItem } from "./demo-data.mts"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
// This deletes rows, so it checks the address itself instead of trusting whoever ran it.
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("The demo data only goes into local Supabase. Use pnpm db:seed.")
}
const supabase = createClient<Database>(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})

await addSeller()
if (process.argv.includes("--keep") && (await demoExists())) {
  console.log("The demo collection is already there, so it was left as it is.")
} else {
  await removeDemo()
  await addDemo()
  console.log(`Added the demo collection: ${items.length} items at /en/l/${list.slug}`)
}
console.log(`Seller sign-in: ${seller.email} / ${seller.password}`)

async function addSeller() {
  const { error } = await supabase.auth.admin.createUser({ ...seller, email_confirm: true })
  if (error && error.code !== "email_exists") throw error
}

async function demoExists() {
  const { data } = await supabase
    .from("lists")
    .select("id")
    .eq("slug", list.slug)
    .maybeSingle()
    .throwOnError()
  return data !== null
}

async function removeDemo() {
  const { data: photos } = await supabase
    .from("item_images")
    .select("storage_path, items!inner(slug)")
    .like("items.slug", "demo-%")
    .throwOnError()
  if (photos.length > 0) {
    const { error } = await supabase.storage
      .from("item-images")
      .remove(photos.map((photo) => photo.storage_path))
    if (error) throw error
  }
  // Photo rows, tags, collection entries and sales go with the item.
  await supabase.from("items").delete().like("slug", "demo-%").throwOnError()
  await supabase.from("lists").delete().eq("slug", list.slug).throwOnError()
}

async function addDemo() {
  const [categoryIds, tagIds] = await Promise.all([idsBySlug("categories"), idsBySlug("tags")])

  const { data: savedItems } = await supabase
    .from("items")
    .insert(
      items.map(({ category, tags: _tags, sale: _sale, photo: _photo, ...item }) => ({
        ...item,
        category_id: categoryIds.get(category) ?? null,
      })),
    )
    .select("id, slug")
    .throwOnError()
  const itemIds = new Map(savedItems.map((item) => [item.slug, item.id]))
  const idOf = (item: DemoItem) => itemIds.get(item.slug)!

  const { data: savedList } = await supabase
    .from("lists")
    .insert(list)
    .select("id")
    .single()
    .throwOnError()
  await supabase
    .from("list_items")
    .insert(
      items.map((item, sort_order) => ({
        list_id: savedList.id,
        item_id: idOf(item),
        sort_order,
      })),
    )
    .throwOnError()
  await supabase
    .from("item_tags")
    .insert(
      items.flatMap((item) =>
        item.tags.flatMap((tag) => {
          const tag_id = tagIds.get(tag)
          return tag_id ? [{ item_id: idOf(item), tag_id }] : []
        }),
      ),
    )
    .throwOnError()

  await addSales(idOf)
  await Promise.all(items.flatMap((item) => [0, 1].map((n) => addPhoto(item, idOf(item), n))))
}

async function idsBySlug(table: "categories" | "tags") {
  const { data } = await supabase.from(table).select("id, slug").throwOnError()
  return new Map(data.map((row) => [row.slug, row.id]))
}

async function addSales(idOf: (item: DemoItem) => string) {
  // Reused rather than replaced, because a demo customer may have other sales by now.
  const { data: savedCustomers } = await supabase
    .from("customers")
    .upsert(customers, { onConflict: "phone" })
    .select("id, phone")
    .throwOnError()
  const customerIds = new Map(savedCustomers.map((customer) => [customer.phone, customer.id]))

  // One at a time, because the rows don't all fill in the same columns.
  for (const item of items) {
    if (!item.sale) continue
    const { customerPhone, ...sale } = item.sale
    await supabase
      .from("customer_items")
      .insert({
        ...sale,
        item_id: idOf(item),
        customer_id: customerPhone ? customerIds.get(customerPhone) : null,
      })
      .throwOnError()
  }
}

/** Photos come from the internet; without it the demo still works, with fewer photos. */
async function addPhoto(item: DemoItem, itemId: string, position: number) {
  const [width, height] = [800, 1000]
  const path = `${itemId}/${position}.jpg`
  let photo: ArrayBuffer
  try {
    const response = await fetch(
      `https://picsum.photos/seed/${item.photo}_${position}/${width}/${height}`,
      { signal: AbortSignal.timeout(20_000) },
    )
    if (!response.ok) throw new Error(`status ${response.status}`)
    photo = await response.arrayBuffer()
  } catch (error) {
    console.warn(`No photo ${position + 1} for ${item.name_en}: ${error}`)
    return
  }

  const { error } = await supabase.storage
    .from("item-images")
    .upload(path, photo, { contentType: "image/jpeg" })
  if (error) throw error
  await supabase
    .from("item_images")
    .insert({
      item_id: itemId,
      storage_path: path,
      alt_text: `${item.name_en}, photo ${position + 1}`,
      sort_order: position,
      is_primary: position === 0,
      width,
      height,
    })
    .throwOnError()
}
