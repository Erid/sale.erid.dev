import { expect, test as base, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"
import { randomInt, randomUUID } from "node:crypto"
import type { Database } from "../lib/supabase/types"

/** Bypasses row-level security, to arrange data and read it back. Local Supabase only. */
export const admin = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
)

type Tables = Database["public"]["Tables"]

/** Creates rows named after one unique tag, so tests can't see each other's or a developer's data. */
class Workspace {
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

  async clean() {
    await admin.from("items").delete().like("slug", `${this.tag}%`).throwOnError()
    await admin.from("customers").delete().like("name", `${this.tag}%`).throwOnError()
    await admin.from("lists").delete().like("slug", `${this.tag}%`).throwOnError()
    await admin.from("categories").delete().like("slug", `${this.tag}%`).throwOnError()
    await admin.from("tags").delete().like("slug", `${this.tag}%`).throwOnError()
  }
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
    // The dev server compiles the dashboard on its first visit.
    await expect(page).not.toHaveURL(/login$/, { timeout: 30_000 })
    await provide(page)
  },
})

export { expect }
