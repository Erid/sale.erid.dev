// Fills local Supabase with demo collections, a few sales and a seller to sign in with.
// `pnpm db:seed` replaces the demo data; `pnpm db:seed --keep` leaves it alone if it is there.
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/lib/supabase/database"
import { customers, items, lists, PHOTO_SIZES, seller, type DemoItem } from "./demo-data.mts"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
// This deletes rows, so it checks the address itself instead of trusting whoever ran it.
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("The demo data only goes into local Supabase. Use pnpm db:seed.")
}
// Everything this script adds has a slug that starts with "demo-". The collection in older clones
// is called "demo".
const DEMO_LISTS = "slug.eq.demo,slug.like.demo-%"

const supabase = createClient<Database>(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})

await addSeller()
if (process.argv.includes("--keep") && (await demoExists())) {
  console.log("The demo data is already there, so it was left as it is.")
} else {
  await removeDemo()
  await addDemo()
  console.log(`Added the demo data: ${items.length} items in ${lists.length} collections`)
}
console.log(`Seller sign-in: ${seller.email} / ${seller.password}`)

/** Sets the password on an existing account too, so the sign-in printed above always works. */
async function addSeller() {
  const { error } = await supabase.auth.admin.createUser({ ...seller, email_confirm: true })
  if (!error) return
  if (error.code !== "email_exists") throw error

  const { data, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  if (listError) throw listError
  const user = data.users.find(({ email }) => email === seller.email)
  if (!user) throw error
  const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
    password: seller.password,
  })
  if (updateError) throw updateError
}

async function demoExists() {
  const { data } = await supabase.from("lists").select("id").or(DEMO_LISTS).limit(1).throwOnError()
  return data.length > 0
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
  await supabase.from("lists").delete().or(DEMO_LISTS).throwOnError()
}

async function addDemo() {
  const [categoryIds, tagIds] = await Promise.all([idsBySlug("categories"), idsBySlug("tags")])

  const { data: savedItems } = await supabase
    .from("items")
    .insert(
      items.map(
        ({ category, tags: _tags, lists: _lists, photos: _photos, sale: _sale, ...item }) => ({
          ...item,
          category_id: categoryIds.get(category) ?? null,
        }),
      ),
      // A column that only some rows fill in keeps its default in the others.
      { defaultToNull: false },
    )
    .select("id, slug")
    .throwOnError()
  const itemIds = new Map(savedItems.map((item) => [item.slug, item.id]))
  const idOf = (item: DemoItem) => itemIds.get(item.slug)!

  const { data: savedLists } = await supabase
    .from("lists")
    .insert(lists)
    .select("id, slug")
    .throwOnError()
  await supabase
    .from("list_items")
    .insert(
      savedLists.flatMap((list) =>
        items
          .filter((item) => item.lists.includes(list.slug))
          .map((item, sort_order) => ({ list_id: list.id, item_id: idOf(item), sort_order })),
      ),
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
  await Promise.all(items.map((item) => addPhotos(item, idOf(item))))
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
    .select("id, name")
    .throwOnError()
  const customerIds = new Map(savedCustomers.map((customer) => [customer.name, customer.id]))

  await supabase
    .from("customer_items")
    .insert(
      items.flatMap((item) => {
        if (!item.sale) return []
        const { customer, ...sale } = item.sale
        const customer_id = customer ? customerIds.get(customer) : null
        if (customer_id === undefined) throw new Error(`There is no demo customer ${customer}`)
        return [{ ...sale, item_id: idOf(item), customer_id }]
      }),
      { defaultToNull: false },
    )
    .throwOnError()
}

async function addPhotos(item: DemoItem, itemId: string) {
  for (const [position, photo] of item.photos.entries()) {
    const path = `${itemId}/${position}.jpg`
    const file = await readFile(join(import.meta.dirname, "demo-photos", `${photo}.jpg`))
    const { error } = await supabase.storage
      .from("item-images")
      .upload(path, file, { contentType: "image/jpeg" })
    if (error) throw error

    const [width, height] = PHOTO_SIZES[photo]
    await supabase
      .from("item_images")
      .insert({
        item_id: itemId,
        storage_path: path,
        alt_text: `${item.name_en ?? item.name}, photo ${position + 1}`,
        sort_order: position,
        is_primary: position === 0,
        width,
        height,
      })
      .throwOnError()
  }
}
