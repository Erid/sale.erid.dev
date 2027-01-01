import type { APIRequestContext, Page } from "@playwright/test"
import { randomBytes } from "node:crypto"
import { admin, expect, test } from "./support"

test.beforeEach(async ({ context }) => {
  // Never reach WhatsApp from a test.
  await context.route("https://wa.me/**", (route) => route.fulfill({ body: "chat" }))
})

test("the cart shows English names and survives a reload (CART-1, CART-2, CART-4)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", { price: 20, name_en: "English lamp" }, list.id)

  await addToCart(page, lamp.slug)
  await page.reload()
  const cart = await openCart(page)
  await expect(cart.getByText("English lamp", { exact: true })).toBeVisible()
  await expect(cart.getByText("$20").first()).toBeVisible()
})

test(
  "checkout keeps the cart's order, each currency apart, and what the cart previews (CART-6, CART-7, CART-15)",
  { tag: "@smoke" },
  async ({ page, context, workspace }) => {
    const list = await workspace.list()
    const lamp = await workspace.item("Lamp", { price: 20 }, list.id)
    const desk = await workspace.item("Desk", { price: 5000, currency: "CRC" }, list.id)
    const rug = await workspace.item("Rug", { price: 12.5 }, list.id)

    for (const item of [rug, desk, lamp]) await addToCart(page, item.slug)
    const cart = await openCart(page)
    const preview = await cart.getByText(/^Hi! I'm interested/).textContent()
    const [chat] = await Promise.all([
      context.waitForEvent("page"),
      cart.getByRole("button", { name: "Open WhatsApp Draft" }).click(),
    ])
    await chat.waitForURL(/wa\.me/)
    const url = new URL(chat.url())
    expect(url.pathname).toBe("/12025550100")
    const text = url.searchParams.get("text")!
    expect(text).toBe(preview)
    expect(text).toContain(`from ${list.name}:`)
    const lines = text.replace(/[\u00a0\u202f]/g, " ").split("\n")
    expect(lines.filter((line) => line.startsWith("•") || line.startsWith("Total"))).toEqual([
      `• ${rug.name} — $12.50`,
      `• ${desk.name} — ₡5 000`,
      `• ${lamp.name} — $20`,
      "Total: $32.50",
      "Total: ₡5 000",
    ])
    const { count } = await admin
      .from("customer_items")
      .select("*", { count: "exact", head: true })
      .in("item_id", [lamp.id, desk.id, rug.id])
    expect(count).toBe(0)
  },
)

test("the cart can be opened while a message shows", async ({ page, workspace }) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)

  await addToCart(page, lamp.slug)
  // A message under the pointer stays, so one that covers the cart button would block it for good.
  await page.getByText("Added to cart.").hover()
  await expect(await openCart(page)).toContainText(lamp.name)
})

test("a blocked new tab opens the chat in the same one (CART-10, CART-11)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  await page.addInitScript(() => {
    window.open = () => null
  })

  await page.goto(`/en/i/${lamp.slug}`)
  await page.getByRole("button", { name: "Ask on WhatsApp" }).first().click()
  await page.waitForURL(/wa\.me/)
})

test("an item that is gone is named as such and can be removed (CART-1, CART-5)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  await addToCart(page, lamp.slug)
  await admin.from("items").delete().eq("id", lamp.id).throwOnError()

  await page.goto("/en")
  const cart = await openCart(page)
  await expect(cart.getByText("No longer available", { exact: true })).toBeVisible()
  await expect(cart.getByText(lamp.id)).toHaveCount(0)
  await expect(cart.getByRole("button", { name: "Open WhatsApp Draft" })).toBeDisabled()
  await cart.getByRole("button", { name: "Remove" }).click()
  await expect(cart.getByText("Your cart is empty")).toBeVisible()
})

test("an item sold after the cart opened is reviewed before sending (CART-8)", async ({
  page,
  context,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  const desk = await workspace.item("Desk", {}, list.id)
  await addToCart(page, lamp.slug)
  await addToCart(page, desk.slug)

  await page.goto(`/es/l/${list.slug}`)
  const cart = await openCart(page, "Carrito")
  await expect(cart.getByText(desk.name, { exact: true })).toBeVisible()
  const customer = await workspace.customer()
  await workspace.sale({ item_id: desk.id, customer_id: customer.id, state: "sold" })

  const send = cart.getByRole("button", { name: "Abrir borrador en WhatsApp" })
  await send.click()
  const review = page.getByRole("alertdialog", { name: /ya no están disponibles/ })
  await expect(review.getByText(`${desk.name} (vendido)`)).toBeVisible()
  await review.getByRole("button", { name: "Volver" }).click()
  await expect(cart.getByText(desk.name, { exact: true })).toBeVisible()

  await send.click()
  const [chat] = await Promise.all([
    context.waitForEvent("page"),
    review.getByRole("button", { name: "Quitar y abrir borrador" }).click(),
  ])
  await chat.waitForURL(/wa\.me/)
  expect(new URL(chat.url()).searchParams.get("text")).toContain(lamp.name)
  expect(new URL(chat.url()).searchParams.get("text")).not.toContain(desk.name)
  await expect(await openCart(page, "Carrito")).toContainText(lamp.name)
  await expect(cart.getByText(desk.name, { exact: true })).toHaveCount(0)
})

test("clearing the cart asks first (CART-14)", async ({ page, workspace }) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  await addToCart(page, lamp.slug)
  const cart = await openCart(page)
  await cart.getByRole("button", { name: "Clear cart" }).click()
  const question = page.getByRole("alertdialog", { name: "Clear your cart?" })
  await question.getByRole("button", { name: "Cancel" }).click()
  await expect(cart.getByText(lamp.name, { exact: true })).toBeVisible()

  await cart.getByRole("button", { name: "Clear cart" }).click()
  await question.getByRole("button", { name: "Yes, clear cart" }).click()
  await expect(cart.getByText("Your cart is empty")).toBeVisible()
  // The page behind the drawer still works afterwards.
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Add to Cart" })).toBeEnabled()
})

test("a failed checkout says so and can be tried again", async ({ page, context, workspace }) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  await addToCart(page, lamp.slug)
  const cart = await openCart(page)
  const send = cart.getByRole("button", { name: "Open WhatsApp Draft" })

  await context.route("**/api/whatsapp", (route) => route.abort())
  await send.click()
  await expect(page.getByText("Couldn't open WhatsApp. Please try again.")).toBeVisible()
  await context.unroute("**/api/whatsapp")
  const [chat] = await Promise.all([context.waitForEvent("page"), send.click()])
  await chat.waitForURL(/wa\.me/)
})

test("a cart that can't load can be tried again", async ({ page, context, workspace }) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  await addToCart(page, lamp.slug)
  await context.route("**/api/cart?*", (route) => route.abort())
  const cart = await openCart(page)
  await expect(cart.getByText("Couldn't load your cart.")).toBeVisible()
  await context.unroute("**/api/cart?*")
  await cart.getByRole("button", { name: "Try again" }).click()
  await expect(cart.getByText(lamp.name, { exact: true })).toBeVisible()
})

test("two tabs share one cart (CART-2)", async ({ page, context, workspace }) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  const desk = await workspace.item("Desk", {}, list.id)
  const other = await context.newPage()
  await other.goto(`/en/i/${desk.slug}`)
  await expect(other.getByRole("button", { name: "Add to Cart" })).toBeVisible()

  await addToCart(page, lamp.slug)
  await other.getByRole("button", { name: "Add to Cart" }).click()
  await page.reload()
  const cart = await openCart(page)
  await expect(cart.getByText(lamp.name, { exact: true })).toBeVisible()
  await expect(cart.getByText(desk.name, { exact: true })).toBeVisible()
})

test("a cart holds one collection, and an item in several fits any of them (CART-3)", async ({
  page,
  workspace,
}) => {
  const first = await workspace.list()
  const second = await workspace.list({
    slug: `${workspace.tag}-b`,
    whatsapp_phone: "+12025550199",
  })
  const lamp = await workspace.item("Lamp", {}, second.id)
  const both = await workspace.item("Desk", {}, first.id)
  await admin
    .from("list_items")
    .insert({ list_id: second.id, item_id: both.id, sort_order: 5 })
    .throwOnError()
  const rug = await workspace.item("Rug", {}, first.id)

  await addToCart(page, lamp.slug)
  await addToCart(page, both.slug)

  await page.goto(`/en/i/${rug.slug}`)
  await page.getByRole("button", { name: "Add to Cart" }).click()
  const question = page.getByRole("alertdialog", { name: "Different collection" })
  await question.getByRole("button", { name: "Continue shopping" }).click()
  await expect(page.getByRole("button", { name: "Add to Cart" })).toBeVisible()
  await page.getByRole("button", { name: "Add to Cart" }).click()
  await question.getByRole("button", { name: "Clear and add" }).click()

  const cart = await openCart(page)
  await expect(cart.getByText(rug.name, { exact: true })).toBeVisible()
  await expect(cart.getByText(lamp.name, { exact: true })).toHaveCount(0)
})

test("only available items can be requested, and any can leave the cart (CART-1)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const customer = await workspace.customer()
  const lamp = await workspace.item("Lamp", {}, list.id)
  const desk = await workspace.item("Desk", {}, list.id)
  await addToCart(page, desk.slug)
  for (const { id } of [lamp, desk])
    await workspace.sale({ item_id: id, customer_id: customer.id, state: "open" })

  await page.goto(`/en/i/${lamp.slug}`)
  await expect(page.getByRole("button", { name: "Currently unavailable" })).toBeDisabled()
  await expect(page.getByRole("button", { name: "Ask on WhatsApp" }).first()).toBeDisabled()
  await page.goto(`/en/i/${desk.slug}`)
  await page.getByRole("button", { name: "In Cart · Remove" }).click()
  await expect(page.getByRole("button", { name: "Currently unavailable" })).toBeDisabled()
})

test("the seller's number stays hidden until a valid request", async ({ request, workspace }) => {
  const shown = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, shown.id)
  const hidden = await workspace.list({ slug: `${workspace.tag}-b`, is_public: false })
  const desk = await workspace.item("Desk", {}, hidden.id)

  for (const path of ["/en", `/en/l/${shown.slug}`, `/es/i/${lamp.slug}`, "/sitemap.xml"]) {
    const html = await (await request.get(path)).text()
    expect(html).not.toContain("2025550100")
    expect(html).not.toContain("wa.me")
  }

  const send = (data: object) => request.post("/api/whatsapp", { data })
  const ok = await send({ listSlug: shown.slug, itemIds: [lamp.id] })
  expect(ok.status()).toBe(200)
  expect((await ok.json()).url).toContain("wa.me/12025550100")
  expect(ok.headers()["cache-control"]).toContain("no-store")
  expect(ok.headers()["x-robots-tag"]).toContain("noindex")
  for (const [data, status] of [
    [{ listSlug: hidden.slug, itemIds: [desk.id] }, 200],
    [{ listSlug: shown.slug, itemIds: [desk.id] }, 200],
    [{ listSlug: shown.slug, itemIds: [] }, 400],
    [{ listSlug: shown.slug, itemIds: ["x"] }, 400],
  ] as const) {
    const response = await send(data)
    expect(response.status()).toBe(status)
    expect(await response.text()).not.toContain("wa.me")
  }
  expect((await request.get("/api/whatsapp")).status()).toBe(405)
})

test("a visitor's 21st checkout in an hour is refused, but not another visitor's (CART-13)", async ({
  request,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  const selection = { listSlug: list.slug, itemIds: [lamp.id] }

  const visitor = await visitorAtLimit(request, selection)
  const refused = await checkOut(request, visitor, selection)
  expect(refused.status()).toBe(429)
  expect(await refused.text()).not.toContain("wa.me")
  expect(refused.headers()["cache-control"]).toContain("no-store")

  expect((await checkOut(request, randomAddress(), selection)).status()).toBe(200)
})

test("a buyer at the limit is told so in their language and keeps the cart (CART-13)", async ({
  page,
  context,
  request,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  const visitor = await visitorAtLimit(request, { listSlug: list.slug, itemIds: [lamp.id] })
  // CloudFront adds this header in production.
  await context.route("**/api/whatsapp", (route) =>
    route.continue({ headers: { ...route.request().headers(), "x-visitor-address": visitor } }),
  )

  await addToCart(page, lamp.slug)
  const cart = await openCart(page)
  await cart.getByRole("button", { name: "Open WhatsApp Draft" }).click()
  await expect(page.getByText(/^Too many requests from your connection/)).toBeVisible()
  await expect(cart.getByText(lamp.name, { exact: true })).toBeVisible()

  await page.goto(`/es/i/${lamp.slug}`)
  await page.getByRole("button", { name: "Consultar por WhatsApp" }).first().click()
  await expect(page.getByText(/^Demasiadas solicitudes desde tu conexión/)).toBeVisible()
  expect(context.pages()).toHaveLength(1)
})

interface CheckoutRequest {
  listSlug: string
  itemIds: string[]
}

/** The address of a visitor who has just used up the 20 checkouts of this hour. */
async function visitorAtLimit(request: APIRequestContext, selection: CheckoutRequest) {
  await awaitSteadyHour()
  const address = randomAddress()
  const answers = await Promise.all(
    Array.from({ length: 20 }, () => checkOut(request, address, selection)),
  )
  expect(answers.map((answer) => answer.status())).toEqual(Array(20).fill(200))
  return address
}

/** Counting starts again every hour, so a test must not run across the turn of one. */
async function awaitSteadyHour() {
  const HOUR = 3_600_000
  const left = HOUR - (Date.now() % HOUR)
  if (left > 30_000) return
  test.setTimeout(120_000)
  await new Promise((resolve) => setTimeout(resolve, left + 1000))
}

function checkOut(request: APIRequestContext, address: string, data: CheckoutRequest) {
  return request.post("/api/whatsapp", { data, headers: { "x-visitor-address": address } })
}

/** From the IPv6 range that is reserved for examples. */
function randomAddress() {
  const [a, b] = randomBytes(4).toString("hex").match(/.{4}/g)!
  return `2001:db8:${a}:${b}::1`
}

async function addToCart(page: Page, slug: string) {
  await page.goto(`/en/i/${slug}`)
  await page.getByRole("button", { name: "Add to Cart" }).click()
  await expect(page.getByRole("button", { name: "In Cart · Remove" })).toBeVisible()
}

/** The name starts with this; the number of items may follow. */
async function openCart(page: Page, name = "Cart") {
  await page.getByRole("banner").getByRole("button", { name }).click()
  const cart = page.getByRole("dialog", { name: /Cart|Carrito/ })
  await expect(cart).toBeVisible()
  return cart
}
