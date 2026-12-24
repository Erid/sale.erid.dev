import { test, expect } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"
import { randomUUID } from "node:crypto"
import type { Database } from "../lib/supabase/types"
import { uniquePhone } from "./support"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const admin = createClient<Database>(url, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const buyer = createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)

test("public registration is closed", async () => {
  const result = await buyer.auth.signUp({
    email: randomUUID() + "@example.com",
    password: randomUUID(),
  })
  expect(result.error?.code).toBe("signup_disabled")
})

test("the health check reaches the database and reveals nothing else", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
})

test("shared links have a preview image", async ({ request }) => {
  const home = await (await request.get("/es")).text()
  expect(home).toMatch(/property="og:image" content="https?:\/\/[^"]+\/opengraph-image/)
  for (const path of ["/opengraph-image", "/twitter-image"]) {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toBe("image/png")
  }
})

test("anonymous buyers cannot read customers, read list phones, or save items or lists", async () => {
  for (const result of [
    await buyer.from("customers").select("id"),
    await buyer.from("lists").select("whatsapp_phone"),
    await buyer.rpc("save_item", { item_data: {}, list_ids: [], tag_ids: [] }),
    await buyer.rpc("save_list", { list_data: {}, item_ids: [] }),
    await buyer.rpc("dashboard_totals"),
  ])
    expect(result.error?.code).toBe("42501")
})

test("a seller publishes a photo and edits the price, then checkout catches a later sale", async ({
  page,
  browser,
}) => {
  const slug = "e2e-" + randomUUID()
  const email = slug + "@example.com"
  const password = randomUUID()
  const seller = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (seller.error) throw seller.error
  const guest = await browser.newContext({ baseURL: "http://127.0.0.1:3100" })
  try {
    const { data: list } = await admin
      .from("lists")
      .insert({
        slug,
        name: slug,
        is_public: true,
        whatsapp_phone: "+12025550100",
      })
      .select("id")
      .single()
      .throwOnError()
    await page.goto("/en/admin/login")
    await page.locator("input[type=email]").fill(email)
    await page.locator("input[type=password]").fill(password)
    const signedIn = page.waitForResponse((response) => response.url().includes("/auth/v1/token"))
    await page.locator("button[type=submit]").click()
    const authResponse = await signedIn
    expect(new URL(authResponse.url()).origin).toBe(url)
    expect(authResponse.status()).toBe(200)
    await expect(page).not.toHaveURL(/login$/)
    await page.goto("/en/admin/items/new")
    await page.locator("[name=name]").fill(slug)
    await page.locator("[name=price]").fill("12")
    await page.getByLabel("Images").setInputFiles("app/icon.png")
    await page.getByRole("button", { name: "Select collections" }).click()
    await page.getByRole("option", { name: slug }).click()
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Save Item" }).click()
    await expect(page).toHaveURL(/\/admin\/items\/[\da-f-]{36}$/)
    const id = page.url().split("/").pop()!
    await admin
      .from("list_items")
      .update({ sort_order: 7 })
      .eq("list_id", list.id)
      .eq("item_id", id)
      .throwOnError()
    await page.locator("[name=price]").fill("18")
    await page.getByRole("button", { name: "Save Item" }).click()
    await expect(page.getByText("Item updated.")).toBeVisible()
    const membership = await buyer
      .from("list_items")
      .select("sort_order")
      .eq("list_id", list.id)
      .single()
      .throwOnError()
    expect(membership.data.sort_order).toBe(7)
    const { data: saved } = await admin
      .from("items")
      .select("*")
      .eq("id", id)
      .single()
      .throwOnError()
    const session = createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)
    const auth = await session.auth.signInWithPassword({ email, password })
    expect(auth.error).toBeNull()
    const rejected = await session.rpc("save_item", {
      item_data: { ...saved, price: 100 },
      existing_id: id,
      list_ids: [randomUUID()],
      tag_ids: [],
    })
    expect(rejected.error?.code).toBe("23503")
    const after = await buyer.from("items").select("price").eq("id", id).single().throwOnError()
    expect(after.data.price).toBe(18)
    const englishName = "English " + slug
    await admin.from("items").update({ name_en: englishName }).eq("id", id).throwOnError()
    const outbound = await guest.request.post("/api/whatsapp", {
      data: { itemIds: [id], listSlug: slug, locale: "en" },
    })
    expect(outbound.status()).toBe(200)
    expect(new URL((await outbound.json()).url).searchParams.get("text")).toContain(englishName)
    const photos = await buyer.from("item_images").select("id").eq("item_id", id).throwOnError()
    expect(photos.data).toHaveLength(1)
    const visitor = await guest.newPage()
    await visitor.goto("/en/i/" + slug)
    await expect(visitor.getByRole("heading", { name: englishName })).toBeVisible()
    await visitor.getByRole("button", { name: "Add to Cart" }).click()
    await visitor.getByRole("button", { name: /^Cart/ }).click()
    const checkout = visitor.getByRole("button", {
      name: "Send WhatsApp Request",
    })
    // The sale below has to come after the cart has read the item as available.
    await expect(visitor.getByRole("dialog").getByText(englishName)).toBeVisible()
    await expect(checkout).toBeEnabled()
    const customer = await admin
      .from("customers")
      .insert({ name: slug, phone: uniquePhone() })
      .select("id")
      .single()
      .throwOnError()
    await admin
      .from("customer_items")
      .insert({ customer_id: customer.data.id, item_id: id, state: "sold" })
      .throwOnError()
    await checkout.click()
    await expect(visitor.getByText(/All items in your cart are unavailable/)).toBeVisible()
  } finally {
    const photos = await admin
      .from("items")
      .select("item_images(storage_path)")
      .eq("slug", slug)
      .maybeSingle()
    const paths = photos.data?.item_images.map((image) => image.storage_path) ?? []
    if (paths.length) await admin.storage.from("item-images").remove(paths)
    await admin.from("items").delete().eq("slug", slug)
    await admin.from("customers").delete().eq("name", slug)
    await admin.from("lists").delete().eq("slug", slug)
    await admin.auth.admin.deleteUser(seller.data.user.id)
    await guest.close()
  }
})
