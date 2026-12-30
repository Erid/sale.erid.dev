import { expect, test as base, type Locator, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"
import { randomInt, randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import type { Database } from "@/lib/supabase/database"

/** Bypasses row-level security, to arrange data and read it back. Local Supabase only. */
export const admin = connect(process.env.SUPABASE_SERVICE_ROLE_KEY!)
/** Someone who hasn't signed in, talking to the database without the app in between. */
export const buyer = connect(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)

/** A database client of its own, for example to sign in with. */
export function connect(key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!) {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false },
  })
}

type Tables = Database["public"]["Tables"]

/** Creates rows named after one unique tag, so tests can't see each other's or a developer's data. */
export class Workspace {
  readonly tag = "e2e-" + randomUUID()

  async list(values: Partial<Tables["lists"]["Insert"]> = {}) {
    const row = { slug: this.tag, name: this.tag, is_public: true, whatsapp_phone: "+12025550100" }
    const { data } = await admin
      .from("lists")
      .insert({ ...row, ...values })
      .select()
      .single()
      .throwOnError()
    return data
  }

  async item(label: string, values: Partial<Tables["items"]["Insert"]> = {}, listId?: string) {
    const name = `${label} ${this.tag}`
    const { data } = await admin
      .from("items")
      .insert({ name, slug: `${this.tag}-${label.toLowerCase()}`, ...values })
      .select()
      .single()
      .throwOnError()
    if (listId)
      await admin.from("list_items").insert({ list_id: listId, item_id: data.id }).throwOnError()
    return data
  }

  async customer(values: Partial<Tables["customers"]["Insert"]> = {}) {
    const { data } = await admin
      .from("customers")
      .insert({ name: this.tag, phone: uniquePhone(), ...values })
      .select()
      .single()
      .throwOnError()
    return data
  }

  async sale(values: Tables["customer_items"]["Insert"]) {
    const { data } = await admin
      .from("customer_items")
      .insert(values)
      .select()
      .single()
      .throwOnError()
    return data
  }

  /** The size has to be the real one, because a card's height comes from it. */
  async photo(itemId: string, position = 0) {
    const path = `${itemId}/${position}.png`
    const { error } = await photos.upload(path, picture, { contentType: "image/png" })
    if (error) throw error
    await admin
      .from("item_images")
      .insert({
        item_id: itemId,
        storage_path: path,
        width: 373,
        height: 373,
        sort_order: position,
        is_primary: position === 0,
      })
      .throwOnError()
  }

  async tagItem(itemId: string, ...slugs: string[]) {
    const tagIds = await Promise.all(slugs.map(tagId))
    await admin
      .from("item_tags")
      .insert(tagIds.map((tag_id) => ({ item_id: itemId, tag_id })))
      .throwOnError()
  }

  async clean() {
    const { data: files } = await admin
      .from("item_images")
      .select("storage_path, items!inner(slug)")
      .like("items.slug", `${this.tag}%`)
      .throwOnError()
    if (files.length > 0) await photos.remove(files.map((file) => file.storage_path))
    await admin.from("items").delete().like("slug", `${this.tag}%`).throwOnError()
    await admin.from("customers").delete().like("name", `${this.tag}%`).throwOnError()
    await admin.from("lists").delete().like("slug", `${this.tag}%`).throwOnError()
    await admin.from("categories").delete().like("slug", `${this.tag}%`).throwOnError()
    await admin.from("tags").delete().like("slug", `${this.tag}%`).throwOnError()
  }
}

const photos = admin.storage.from("item-images")
const picture = readFileSync("app/icon.png")

/** Tags and categories come from supabase/seed.sql. */
export async function tagId(slug: string) {
  const { data } = await admin.from("tags").select("id").eq("slug", slug).single().throwOnError()
  return data.id
}

/** Every item card on a catalog page. */
export function cards(page: Page) {
  return page.locator('main a[href*="/i/e2e-"]')
}

export function card(page: Page, label: string) {
  return page.locator(`a[href*="/e2e-"][href$="-${label.toLowerCase()}"]`)
}

/**
 * Types with 50 ms between keys on the page's own clock, so a slow computer can't turn a gap into
 * the pause that sends the text.
 */
export async function typeWithoutPausing(input: Locator, text: string) {
  const { clock } = input.page()
  await clock.install()
  // The clock can only be stopped at a time that is still ahead.
  await clock.pauseAt(Date.now() + 10_000)
  for (const key of text) {
    await input.press(key)
    await clock.runFor(50)
  }
  await clock.resume()
}

/** Names a new item, once opening the details shows that the form is ready to be used. */
export async function fillName(page: Page, name: string) {
  await expect(async () => {
    await page.getByRole("button", { name: "Show more details" }).click()
    await expect(page.getByLabel("Slug")).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.getByLabel("Name *").fill(name)
  await page.getByRole("button", { name: "Hide details" }).click()
}

/** Imports a CSV file with these lines on the seller's import page. */
export async function importCsv(page: Page, locale: "en" | "es", lines: string[]) {
  await page.goto(`/${locale}/admin/items/import`)
  const upload = page.getByRole("button", { name: locale === "en" ? "Import" : "Importar" })
  // Choosing the file does nothing until the page is ready, so choose it again if needed.
  await expect(async () => {
    await page.locator("input[type=file]").setInputFiles({
      name: "items.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(lines.join("\n")),
    })
    await expect(upload).toBeEnabled({ timeout: 1000 })
  }).toPass()
  await upload.click()
}

/** A Costa Rican number, stored as "+506" and eight digits. */
export function uniquePhone() {
  return "+506" + randomInt(20_000_000, 90_000_000)
}

interface Seller {
  email: string
  password: string
}

export const test = base.extend<{ workspace: Workspace; seller: Seller; sellerPage: Page }>({
  workspace: async ({}, provide) => {
    const workspace = new Workspace()
    await provide(workspace)
    await workspace.clean()
  },
  /** A seller account that exists only for this test. */
  seller: async ({}, provide) => {
    const seller = { email: `e2e-${randomUUID()}@example.com`, password: randomUUID() }
    const { data, error } = await admin.auth.admin.createUser({ ...seller, email_confirm: true })
    if (error) throw error
    await provide(seller)
    await admin.auth.admin.deleteUser(data.user.id)
  },
  /** A page signed in as that seller. */
  sellerPage: async ({ page, seller }, provide) => {
    await page.goto("/en/admin/login")
    await page.locator("input[type=email]").fill(seller.email)
    await page.locator("input[type=password]").fill(seller.password)
    await page.locator("button[type=submit]").click()
    // `next dev` compiles the dashboard on its first visit.
    await expect(page).not.toHaveURL(/login$/, { timeout: 30_000 })
    await provide(page)
  },
})

export { expect }
