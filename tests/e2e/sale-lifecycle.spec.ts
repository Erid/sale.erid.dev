import type { Page } from "@playwright/test"
import { admin, expect, test, uniquePhone } from "./support"

test(
  "a seller requests, sells and refunds an item on its page (SALES-1, SALES-4, SALES-5, SALES-6)",
  { tag: "@smoke" },
  async ({ sellerPage: page, workspace }) => {
    const item = await workspace.item("Lamp")
    const phone = uniquePhone()
    await openPanel(page, "en", item.slug)
    await page.getByRole("button", { name: "Requested", exact: true }).click()
    await page.getByRole("button", { name: "Create new customer" }).click()
    const dialog = page.getByRole("dialog", { name: "Mark as Requested" })
    await dialog.getByLabel("Name").fill(workspace.tag)
    await dialog.getByRole("button", { name: "Mark as Requested" }).click()
    await expect(dialog.getByText(/Enter a valid phone number/)).toBeVisible()
    await dialog.locator("input[type=tel]").fill(phone.slice(4))
    await dialog.getByLabel("Request notes").fill("Saturday")
    await dialog.getByRole("button", { name: "Mark as Requested" }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByText("Current Customer")).toBeVisible()
    expect(await salesOf(item.id)).toMatchObject([
      { state: "open", notes: "Saturday", customer: { name: workspace.tag, phone } },
    ])

    // Paid and delivered together make it a sale.
    await page.getByRole("button", { name: "Paid", exact: true }).click()
    await expect.poll(async () => (await salesOf(item.id))[0].payment_status).toBe("paid")
    await page.getByRole("button", { name: "Delivered", exact: true }).click()
    await expect.poll(async () => (await salesOf(item.id))[0].state).toBe("sold")

    // A sold item has to come back before anyone else can request it.
    await expect(page.getByRole("button", { name: "Refund", exact: true })).toBeEnabled()
    await expect(page.getByRole("button", { name: "Requested", exact: true })).toBeDisabled()
    await page.getByRole("button", { name: "Refund", exact: true }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Refund" }).click()
    await expect(page.getByText("Sale refunded. Item returned to stock.")).toBeVisible()
    expect((await salesOf(item.id))[0].state).toBe("refunded")
    await expect(page.getByRole("button", { name: "Requested", exact: true })).toBeEnabled()
  },
)

test("a request can't change the customer who has that phone (SALES-2)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  const customer = await workspace.customer()
  await openPanel(page, "en", item.slug)
  await page.getByRole("button", { name: "Requested", exact: true }).click()
  await page.getByRole("button", { name: "Create new customer" }).click()
  const dialog = page.getByRole("dialog", { name: "Mark as Requested" })
  await dialog.getByPlaceholder("e.g. María García").fill("Someone else")
  await dialog.locator("input[type=tel]").fill(customer.phone.slice(4))
  await dialog.getByRole("button", { name: "Mark as Requested" }).click()
  await expect(dialog.getByText(/already registered/)).toBeVisible()

  const { data } = await admin
    .from("customers")
    .select()
    .eq("id", customer.id)
    .single()
    .throwOnError()
  expect(data).toEqual(customer)
  expect(await salesOf(item.id)).toEqual([])
})

test("a second request is refused and stores no new customer (SALES-1)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  const first = await workspace.customer()
  const phone = uniquePhone()
  await openPanel(page, "en", item.slug)
  await page.getByRole("button", { name: "Requested", exact: true }).click()
  await page.getByRole("button", { name: "Create new customer" }).click()
  // Another seller records a request while this form is open.
  await workspace.sale({ item_id: item.id, customer_id: first.id })

  const dialog = page.getByRole("dialog", { name: "Mark as Requested" })
  await dialog.getByLabel("Name").fill(`${workspace.tag} second`)
  await dialog.locator("input[type=tel]").fill(phone.slice(4))
  await dialog.getByRole("button", { name: "Mark as Requested" }).click()
  await expect(page.getByText("Item already has an active request.")).toBeVisible()

  expect(await salesOf(item.id)).toMatchObject([
    { state: "open", customer: { phone: first.phone } },
  ])
  const { data } = await admin.from("customers").select("id").eq("phone", phone).throwOnError()
  expect(data).toEqual([])
})

test("an outdated screen can't undo a completed sale (SALES-10)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  const customer = await workspace.customer()
  const sale = await workspace.sale({ item_id: item.id, customer_id: customer.id })
  await page.goto(`/en/admin/customers/${customer.id}`)
  await expect(page.getByRole("button", { name: "Cancel Request" })).toBeVisible()
  const completed = {
    state: "sold",
    payment_status: "paid",
    fulfillment_status: "delivered",
  } as const
  await admin.from("customer_items").update(completed).eq("id", sale.id).throwOnError()

  await page.getByRole("button", { name: "Cancel Request" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel Request" }).click()
  await expect(page.getByText(/This record changed/)).toBeVisible()
  expect(await salesOf(item.id)).toMatchObject([completed])
  // The screen catches up.
  await expect(page.getByRole("button", { name: "Cancel Request" })).toHaveCount(0)
})

test("a sale without a customer counts as revenue until it is refunded (SALES-7, DASHBOARD-5)", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list()
  const item = await workspace.item("Lamp", { price: 45 }, list.id)
  await openPanel(page, "en", item.slug)
  await page.getByRole("button", { name: "Sold", exact: true }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Mark Sold" }).click()
  await expect(page.getByText("No customer recorded")).toBeVisible()
  expect(await salesOf(item.id)).toMatchObject([
    { state: "sold", payment_status: "paid", fulfillment_status: "delivered", customer: null },
  ])

  await page.goto("/en/admin/sales")
  await expect(page.getByRole("row", { name: item.name })).toContainText("No customer recorded")
  const earnings = page.getByRole("listitem").filter({ hasText: /^e2e-.*\$45$/ })
  await page.goto("/en/admin")
  await expect(earnings.filter({ hasText: list.name }).last()).toBeVisible()

  await openPanel(page, "en", item.slug)
  await page.getByRole("button", { name: "Refund", exact: true }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Refund" }).click()
  await expect(page.getByText("Sale refunded. Item returned to stock.")).toBeVisible()
  await page.goto("/en/admin")
  await expect(page.getByRole("heading", { name: "Revenue by collection" })).toBeVisible()
  await expect(page.getByRole("link", { name: list.name })).toHaveCount(0)
})

test("on a phone, the sales page completes a sale, and a lost connection is explained (SALES-9)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  const customer = await workspace.customer()
  await workspace.sale({
    item_id: item.id,
    customer_id: customer.id,
    state: "sold",
    fulfillment_status: "delivered",
  })
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto("/es/admin/sales?filter=needs_follow_up")
  const pay = page
    .getByRole("row", { name: item.name })
    .getByRole("button", { name: "Marcar pagado" })
  // Inside the screen, without scrolling sideways.
  await expect(pay).toBeVisible()
  const box = (await pay.boundingBox())!
  expect(box.x + box.width).toBeLessThanOrEqual(390)

  const offline = (route: Parameters<Parameters<Page["route"]>[1]>[0]) =>
    route.request().method() === "POST" ? route.abort() : route.fallback()
  await page.route("**/*", offline)
  await pay.click()
  await expect(page.getByText("No se pudo actualizar.")).toBeVisible()
  await page.unroute("**/*", offline)

  await pay.click()
  await expect.poll(async () => (await salesOf(item.id))[0].payment_status).toBe("paid")
  await expect(page.getByRole("row", { name: item.name })).toHaveCount(0)
})

test("the item page links to the customer in the same language (SALES-11)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  const customer = await workspace.customer()
  await workspace.sale({ item_id: item.id, customer_id: customer.id })
  await openPanel(page, "en", item.slug)
  await expect(page.getByRole("link", { name: "View customer profile" })).toHaveAttribute(
    "href",
    `/en/admin/customers/${customer.id}`,
  )
})

async function openPanel(page: Page, locale: string, slug: string) {
  await page.goto(`/${locale}/i/${slug}`)
  await page.getByRole("button", { name: "Admin Panel" }).click()
  await expect(page.getByText("Availability", { exact: true })).toBeVisible()
}

async function salesOf(itemId: string) {
  const { data } = await admin
    .from("customer_items")
    .select("state, payment_status, fulfillment_status, notes, customer:customers(name, phone)")
    .eq("item_id", itemId)
    .throwOnError()
  return data
}
