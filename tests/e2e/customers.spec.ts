import { admin, expect, test, typeWithoutPausing, uniquePhone } from "./support"

test(
  "a seller creates and edits a customer (CUSTOMERS-1)",
  { tag: "@smoke" },
  async ({ sellerPage: page, workspace }) => {
    const phone = uniquePhone()

    await page.goto("/en/admin/customers")
    await page.getByRole("link", { name: "New Customer" }).click()
    await page.getByRole("button", { name: "Save" }).click()
    await expect(page.getByText("Name is required.")).toBeVisible()
    await expect(page.getByText("Enter a valid phone number")).toBeVisible()

    await page.locator("[name=name]").fill(workspace.tag)
    await page.locator("input[type=tel]").fill(phone.slice(4))
    await page.getByRole("button", { name: "Save" }).click()
    await expect(page.getByText("Customer created.")).toBeVisible()
    await expect(page.getByRole("heading", { name: workspace.tag })).toBeVisible()

    await page.locator("[name=name]").fill(`${workspace.tag} Vargas`)
    await page.locator("[name=notes]").fill("Prefers mornings")
    await page.getByRole("button", { name: "Save" }).click()
    await expect(page.getByText("Customer updated.")).toBeVisible()
    await expect(page.getByRole("heading", { name: `${workspace.tag} Vargas` })).toBeVisible()

    const { data } = await admin
      .from("customers")
      .select("name, phone, notes")
      .eq("phone", phone)
      .throwOnError()
    expect(data).toEqual([{ name: `${workspace.tag} Vargas`, phone, notes: "Prefers mornings" }])
  },
)

test("a phone number already registered is reported and can be corrected (CUSTOMERS-2)", async ({
  sellerPage: page,
  workspace,
}) => {
  const existing = await workspace.customer()

  await page.goto("/en/admin/customers/new")
  await page.locator("[name=name]").fill(`${workspace.tag} Second`)
  await page.locator("input[type=tel]").fill(existing.phone.slice(4))
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("This phone number is already registered.")).toBeVisible()
  await expect(page.locator("[name=name]")).toHaveValue(`${workspace.tag} Second`)

  await page.locator("input[type=tel]").fill(uniquePhone().slice(4))
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Customer created.")).toBeVisible()
})

test("customers are found by name or by phone as it is shown (CUSTOMERS-3)", async ({
  sellerPage: page,
  workspace,
}) => {
  const ana = await workspace.customer({ name: `${workspace.tag} Mora, Ana (work) 100%` })
  const luis = await workspace.customer({ name: `${workspace.tag} Luis` })
  const local = luis.phone.slice(4)
  const row = (name: string) => page.getByRole("row", { name })

  await page.goto("/en/admin/customers")
  const search = page.getByPlaceholder("Search by name or phone...")
  await search.fill(`${workspace.tag} mora, ana (work) 100%`)
  await expect(row(ana.name)).toBeVisible()
  await expect(row(luis.name)).toHaveCount(0)

  await search.fill(`${local.slice(0, 4)}-${local.slice(4)}`)
  await expect(row(luis.name)).toBeVisible()
  await expect(row(ana.name)).toHaveCount(0)

  await search.fill(`${workspace.tag} nobody`)
  await expect(page.getByText("No customers match your search.")).toBeVisible()
})

test("typing a search asks the server once (CUSTOMERS-3)", async ({
  sellerPage: page,
  workspace,
}) => {
  await workspace.customer()
  await page.goto("/en/admin/customers")
  const search = page.getByPlaceholder("Search by name or phone...")
  // A first search shows that the page is ready to be typed in.
  await expect(async () => {
    await search.fill("e2e")
    await expect(page).toHaveURL(/q=e2e$/, { timeout: 1000 })
    await search.fill("")
    await expect(page).not.toHaveURL(/q=/, { timeout: 1000 })
  }).toPass()
  const searches = new Set<string>()
  page.on("request", (request) => {
    const query = new URL(request.url()).searchParams.get("q")
    if (query) searches.add(query)
  })

  await typeWithoutPausing(search, workspace.tag)
  await expect(page).toHaveURL(new RegExp(`q=${workspace.tag}$`))
  await expect(page.getByRole("row", { name: workspace.tag })).toBeVisible()
  expect([...searches]).toEqual([workspace.tag])
})

test("only a customer without history can be deleted (CUSTOMERS-8)", async ({
  sellerPage: page,
  workspace,
}) => {
  const known = await workspace.customer({ name: `${workspace.tag} Known` })
  const unused = await workspace.customer({ name: `${workspace.tag} Unused` })
  const item = await workspace.item("Lamp")
  await workspace.sale({ item_id: item.id, customer_id: known.id, state: "cancelled" })

  async function remove(id: string) {
    await page.goto(`/en/admin/customers/${id}`)
    await page.getByRole("button", { name: "Delete" }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  }
  await remove(known.id)
  await expect(page.getByText("Cannot delete a customer with transaction history.")).toBeVisible()
  await remove(unused.id)
  await expect(page.getByText("Customer deleted.")).toBeVisible()
  await expect(page).toHaveURL(/\/en\/admin\/customers$/)

  const { data } = await admin
    .from("customers")
    .select("id")
    .in("id", [known.id, unused.id])
    .throwOnError()
  expect(data).toEqual([{ id: known.id }])
})

test("a customer's page groups their items and completes a sale (CUSTOMERS-4, CUSTOMERS-6, CUSTOMERS-7, SALES-5, SALES-9)", async ({
  sellerPage: page,
  workspace,
}) => {
  const customer = await workspace.customer()
  const add = async (label: string, values: object) => {
    const item = await workspace.item(label, { price: 10 })
    await workspace.sale({ item_id: item.id, customer_id: customer.id, ...values })
    return item
  }
  const done = { state: "sold", payment_status: "paid", fulfillment_status: "delivered" }
  const unpaid = await add("Unpaid", { state: "sold" })
  const requested = await add("Requested", {})
  await add("Done", done)
  await add("Returned", { ...done, state: "refunded" })
  await add("Dropped", { state: "cancelled" })

  await page.goto("/en/admin/customers")
  const row = page.getByRole("row", { name: customer.name })
  await expect(row).toContainText("2 active")
  await expect(row).toContainText("2 sold")
  await expect(row).toContainText("1 cancelled")
  await row.getByRole("link", { name: customer.name }).click()

  const group = (title: string) =>
    page.locator("section section", { has: page.getByRole("heading", { name: title }) })
  await expect(group("Active / Needs Follow-up")).toContainText("(2)")
  await expect(group("Completed Sales")).toContainText("Done")
  await expect(group("Refunded")).toContainText("Returned")
  await expect(group("Cancelled")).toContainText("Dropped")

  await page.getByRole("button", { name: "Mark Paid" }).click()
  await expect(page.getByRole("button", { name: "Mark Paid" })).toHaveCount(0)
  await page.getByRole("button", { name: "Mark Delivered" }).click()
  await expect(group("Completed Sales").getByRole("link", { name: unpaid.name })).toBeVisible()

  await page.getByRole("button", { name: "Cancel Request" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel Request" }).click()
  await expect(group("Cancelled").getByRole("link", { name: requested.name })).toBeVisible()
  await expect(page.getByText("No active items.")).toBeVisible()
})

test("a requested item is marked sold from the customer's page (CUSTOMERS-7, SALES-3)", async ({
  sellerPage: page,
  workspace,
}) => {
  const customer = await workspace.customer()
  const item = await workspace.item("Chair")
  await workspace.sale({ item_id: item.id, customer_id: customer.id })

  await page.goto(`/en/admin/customers/${customer.id}`)
  await page.getByRole("button", { name: "Mark Sold" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Mark Sold" }).click()
  await expect(page.getByRole("heading", { name: "Completed Sales" })).toBeVisible()
  await expect(page.getByText("No active items.")).toBeVisible()
})

test("a seller finds an existing customer while requesting an item (SALES-1)", async ({
  sellerPage: page,
  workspace,
}) => {
  const customer = await workspace.customer({ name: `${workspace.tag} Mora, Ana` })
  const item = await workspace.item("Desk")

  await page.goto(`/en/i/${item.slug}`)
  await page.getByRole("button", { name: "Admin Panel" }).click()
  await page.getByRole("button", { name: "Requested", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Mark as Requested" })
  await dialog.getByRole("button", { name: "Search by name or phone..." }).click()
  await page.getByRole("combobox").fill(`${workspace.tag} mora, ana`)
  await page.getByRole("option", { name: customer.name }).click()
  await dialog.getByRole("button", { name: "Mark as Requested" }).click()
  await expect(page.getByText("Request saved.")).toBeVisible()

  const { data } = await admin
    .from("customer_items")
    .select("customer_id, state")
    .eq("item_id", item.id)
    .throwOnError()
  expect(data).toEqual([{ customer_id: customer.id, state: "open" }])
})
