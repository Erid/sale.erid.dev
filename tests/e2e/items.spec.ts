import { readFileSync } from "node:fs"
import type { Page } from "@playwright/test"
import { admin, expect, test } from "./support"

const bucket = admin.storage.from("item-images")

test("a seller deletes an item with its photos (ITEMS-3)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  const path = `${item.id}/photo.png`
  await bucket.upload(path, readFileSync("public/logo.png"), { contentType: "image/png" })
  await admin
    .from("item_images")
    .insert({ item_id: item.id, storage_path: path, width: 10, height: 10 })
    .throwOnError()

  await page.goto(`/en/admin/items?q=${workspace.tag}`)
  await page.getByRole("row", { name: item.name }).getByRole("button", { name: "Actions" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  await expect(page.getByText("Item deleted.")).toBeVisible()
  await expect(page.getByRole("row", { name: item.name })).toHaveCount(0)

  const { count } = await admin
    .from("items")
    .select("*", { count: "exact", head: true })
    .eq("id", item.id)
  expect(count).toBe(0)
  const { data: files } = await bucket.list(item.id)
  expect(files).toEqual([])
})

test("deleting an item warns that its sales go too (ITEMS-1, ITEMS-3)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Sofa")
  const customer = await workspace.customer()
  await workspace.sale({ item_id: item.id, customer_id: customer.id, state: "sold" })

  await page.goto(`/en/admin/items?q=${workspace.tag}`)
  const row = page.getByRole("row", { name: item.name })
  await expect(row.getByRole("link", { name: customer.name, exact: true })).toBeVisible()
  await row.getByRole("button", { name: "Actions" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await expect(page.getByRole("alertdialog")).toContainText("1 request or sale")
})

test("items are found by name, category and status (ITEMS-2)", async ({
  sellerPage: page,
  workspace,
}) => {
  const { data: category } = await admin
    .from("categories")
    .insert({ name: workspace.tag, name_en: "", slug: workspace.tag })
    .select()
    .single()
    .throwOnError()
  const table = await workspace.item("Table", {
    name: `Table, oak (large) ${workspace.tag}`,
    category_id: category.id,
  })
  const chair = await workspace.item("Chair", { availability_status: "sold" })
  const row = (name: string) => page.getByRole("row", { name })

  await page.goto("/en/admin/items")
  const search = page.getByPlaceholder("Search items...")
  await expect(async () => {
    await search.fill(workspace.tag)
    await expect(row(chair.name)).toBeVisible({ timeout: 2000 })
  }).toPass()
  await page.getByRole("combobox").nth(1).click()
  await page.getByRole("option", { name: "Sold" }).click()
  await expect(row(table.name)).toHaveCount(0)
  await expect(row(chair.name)).toBeVisible()

  await page.getByRole("combobox").nth(1).click()
  await page.getByRole("option", { name: "All statuses" }).click()
  await expect(row(table.name)).toBeVisible()
  await page.getByRole("combobox").nth(0).click()
  await page.getByRole("option", { name: workspace.tag }).click()
  await expect(row(chair.name)).toHaveCount(0)
  await expect(row(table.name)).toBeVisible()

  await search.fill("table, oak (large)")
  await expect(page).toHaveURL(/q=table/)
  await expect(row(table.name)).toBeVisible()
  await search.fill(`${workspace.tag} nothing`)
  await expect(page.getByText("No items match these filters.")).toBeVisible()
})

test("filters chosen in quick succession all apply (ITEMS-2)", async ({
  sellerPage: page,
  workspace,
}) => {
  await workspace.item("Table")
  await workspace.item("Chair", { availability_status: "sold" })
  await page.goto(`/en/admin/items?q=${workspace.tag}`)
  await expect(page.getByRole("row", { name: "Table" })).toBeVisible()

  // The first choice is still loading when the second one is made.
  const secondChoice = Promise.withResolvers<void>()
  await page.route(/admin\/items\?.*availability=sold/, async (route) => {
    await secondChoice.promise
    await route.continue()
  })
  await page.getByRole("combobox", { name: "Availability" }).click()
  await page.getByRole("option", { name: "Sold" }).click()
  await page.getByPlaceholder("Search items...").fill(`chair ${workspace.tag}`)
  await page.waitForRequest(/admin\/items\?.*q=chair/)
  secondChoice.resolve()

  await expect(page).toHaveURL(/q=chair.*availability=sold/)
  await expect(page.getByRole("row", { name: "Chair" })).toBeVisible()
})

test("a page of items that no longer exists shows the first one", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Rug")
  for (const number of ["9", "x"]) {
    await page.goto(`/en/admin/items?q=${workspace.tag}&page=${number}`)
    await expect(page.getByRole("row", { name: item.name })).toBeVisible()
  }
})

test(
  "a CSV file creates items and explains the rows it skips (ITEMS-4, ITEMS-5, ITEMS-6)",
  { tag: "@smoke" },
  async ({ sellerPage: page, workspace, baseURL }) => {
    const name = `${workspace.tag} Mesa`
    await importCsv(page, [
      "name,description,price,currency,quantity,condition,location_area,comparison_url,image_url",
      `${name},"Oak, solid",25.50,CRC,2,like_new,Garage,https://example.com/a,${baseURL}/opengraph-image`,
      `${name},,abc,,,,,,`,
      `${name},,,,,,,,${baseURL}/robots.txt`,
      `${name},,10,,,,,,`,
    ])

    await expect(page.getByText("3 items imported.")).toBeVisible()
    await expect(page.getByText("Row 3: Price must be 0 or more.")).toBeVisible()
    await expect(page.getByText("Row 4: Image 1: could not be read as an image.")).toBeVisible()

    const { data: items } = await admin
      .from("items")
      .select(
        "id, slug, description, price, currency, quantity, condition, location_area, comparison_url, item_images(storage_path, is_primary)",
      )
      .like("slug", `${workspace.tag}%`)
      .order("slug")
      .throwOnError()
    expect(items.map((item) => item.slug)).toEqual(
      ["", "-2", "-3"].map((suffix) => `${workspace.tag}-mesa${suffix}`),
    )
    expect(items[0]).toMatchObject({
      description: "Oak, solid",
      price: 25.5,
      currency: "CRC",
      quantity: 2,
      condition: "like_new",
      location_area: "Garage",
      comparison_url: "https://example.com/a",
      item_images: [{ is_primary: true }],
    })
    expect(items[1]).toMatchObject({ price: 0, currency: "USD", quantity: 1, condition: "good" })

    // The address has no extension, so the type has to come from the picture itself.
    const { data: files } = await bucket.list(items[0].id)
    await bucket.remove(files!.map((file) => `${items[0].id}/${file.name}`))
    expect(files!.map((file) => file.metadata?.mimetype)).toEqual(["image/png"])
  },
)

test("a long CSV file is imported completely (ITEMS-5)", async ({
  sellerPage: page,
  workspace,
}) => {
  const rows = Array.from({ length: 510 }, (_, index) => `${workspace.tag} ${index},5`)
  await importCsv(page, ["name,price", ...rows])

  await expect(page.getByText("510 items imported.")).toBeVisible({ timeout: 45_000 })
  const { count } = await admin
    .from("items")
    .select("*", { count: "exact", head: true })
    .like("slug", `${workspace.tag}%`)
    .throwOnError()
  expect(count).toBe(510)
})

async function importCsv(page: Page, lines: string[]) {
  await page.goto("/en/admin/items/import")
  const upload = page.getByRole("button", { name: "Import" })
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

test("an import that loses the connection says where it stopped (ITEMS-7)", async ({
  sellerPage: page,
  workspace,
}) => {
  let batches = 0
  await page.route("**/admin/items/import", (route) =>
    route.request().method() === "POST" && ++batches === 2 ? route.abort() : route.fallback(),
  )
  const rows = Array.from({ length: 25 }, (_, index) => `${workspace.tag} ${index}`)
  await importCsv(page, ["name", ...rows])

  await expect(page.getByText("10 items imported.")).toBeVisible()
  await expect(page.getByText("Row 12: The import stopped here.")).toBeVisible()
  expect(batches).toBe(2)
})

test("on a phone, the items page fits the screen", async ({ sellerPage: page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto("/es/admin/items")
  await expect(page.getByRole("link", { name: "Nuevo artículo" })).toBeInViewport({ ratio: 1 })
})
