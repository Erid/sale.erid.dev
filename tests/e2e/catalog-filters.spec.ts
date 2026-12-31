import { admin, card, cards, expect, test } from "./support"

test("search finds the start of a word and ignores accents (CATALOG-5)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  await workspace.item("Lamp", { name: "Lámpara de pie" }, list.id)
  await workspace.item("Desk", { name: "Escritorio" }, list.id)

  for (const query of ["lamp", "LAMPARA", "lámp pie"]) {
    await page.goto(`/en/l/${list.slug}?q=${encodeURIComponent(query)}`)
    await expect(cards(page)).toHaveCount(1)
    await expect(cards(page)).toHaveAttribute("href", /-lamp$/)
  }
  await page.goto(`/en/l/${list.slug}?q=${encodeURIComponent("' & ( \\ :* !")}`)
  await expect(page.getByText("No items match these filters")).toBeVisible()
})

test("switching category shows only that category (CATALOG-6)", async ({ page, workspace }) => {
  const list = await workspace.list()
  await workspace.item("Robot", { category_id: await categoryId("toys") }, list.id)
  await workspace.item("Novel", { category_id: await categoryId("books") }, list.id)
  await workspace.item("Kettle", { category_id: await categoryId("kitchen") }, list.id)

  await page.goto(`/en/l/${list.slug}?category=toys`)
  await expect(card(page, "Robot")).toBeVisible()
  await expect(card(page, "Novel")).toHaveCount(0)

  await page.getByRole("button", { name: "Books", exact: true }).click()
  await expect(card(page, "Novel")).toBeVisible()
  await expect(card(page, "Robot")).toHaveCount(0)
  await expect(card(page, "Kettle")).toHaveCount(0)
  await expect(page).toHaveURL(/category=books/)
})

test(
  "tags, price and search combine, and typing keeps the cursor in the box (CATALOG-6, CATALOG-8, CATALOG-9)",
  { tag: "@smoke" },
  async ({ page, workspace }) => {
    const list = await workspace.list()
    const both = await workspace.item("Blocks", { price: 20 }, list.id)
    const one = await workspace.item("Train", { price: 20 }, list.id)
    const dear = await workspace.item("Castle", { price: 90 }, list.id)
    await workspace.tagItem(both.id, "wooden", "montessori")
    await workspace.tagItem(one.id, "wooden")
    await workspace.tagItem(dear.id, "wooden", "montessori")

    await page.goto(`/en/l/${list.slug}?tags=wooden&tags=montessori`)
    await expect(card(page, "Blocks")).toBeVisible()
    await expect(card(page, "Castle")).toBeVisible()
    await expect(card(page, "Train")).toHaveCount(0)

    await page.goto(`/en/l/${list.slug}?tags=wooden&maxUsd=50`)
    await expect(card(page, "Train")).toBeVisible()
    await expect(card(page, "Castle")).toHaveCount(0)
    await expect(page.getByText("2 of 3 items")).toBeVisible()

    const search = page.getByPlaceholder("Search items...")
    // Slower than the search delay, so results arrive while the buyer is still typing.
    await search.pressSequentially("blocks", { delay: 350 })
    await expect(card(page, "Train")).toHaveCount(0)
    await expect(card(page, "Blocks")).toBeVisible()
    await expect(page).toHaveURL(/q=blocks/)
    await expect(search).toHaveValue("blocks")
    await expect(search).toBeFocused()

    await search.fill("nothing-like-this")
    await expect(page.getByText("No items match these filters")).toBeVisible()
    await page.getByRole("button", { name: "Clear filters" }).last().click()
    await expect(card(page, "Castle")).toBeVisible()
    await expect(search).toHaveValue("")
  },
)

test("a filter that makes no sense is ignored and the rest still apply (CATALOG-8)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  await workspace.item("Lamp", { price: 20 }, list.id)
  await workspace.item("Desk", { price: 90 }, list.id)

  await page.goto(`/en/l/${list.slug}?maxUsd=50&condition=broken&minUsd=abc`)
  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page)).toHaveAttribute("href", /-lamp$/)
})

test("every filter is reachable (CATALOG-6)", async ({ page, workspace }) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", { price: 20 }, list.id)
  await workspace.item("Desk", { price: 90, availability_status: "requested" }, list.id)
  await workspace.tagItem(lamp.id, "wooden")

  await page.goto(`/en/l/${list.slug}`)
  await expect(cards(page)).toHaveCount(2)
  await page.getByRole("button", { name: "Filters", exact: true }).click()
  const panel = page.getByRole("dialog", { name: "Filters" })
  await panel.getByRole("button", { name: "Wooden", exact: true }).click()
  await expect(page).toHaveURL(/tags=wooden/)
  await expect(cards(page)).toHaveCount(1)
  await expect(panel.getByRole("button", { name: "Show 1 item" })).toBeVisible()
  await panel.getByRole("button", { name: "Clear all" }).click()
  await expect(cards(page)).toHaveCount(2)

  await panel.getByRole("button", { name: "Available", exact: true }).click()
  await expect(cards(page)).toHaveCount(1)
  await panel.getByRole("button", { name: "Clear all" }).click()
  await panel.getByRole("button", { name: "Show 2 items" }).click()
  await expect(panel).toHaveCount(0)
})

test("a price range covers both currencies until the buyer splits them (CATALOG-6, CATALOG-7, CATALOG-9)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  await workspace.item("Lamp", { price: 20 }, list.id)
  await workspace.item("Desk", { price: 90 }, list.id)
  // About $11 and $100 at the reference rate of 450.
  await workspace.item("Mug", { price: 5_000, currency: "CRC" }, list.id)
  await workspace.item("Rug", { price: 45_000, currency: "CRC" }, list.id)

  await page.goto(`/en/l/${list.slug}`)
  await page.getByRole("button", { name: "Filters", exact: true }).click()
  await page.getByRole("button", { name: "Under $30" }).click()
  await expect(page).toHaveURL(/\?maxPrice=30$/)
  await expect(cards(page)).toHaveCount(2)
  await expect(card(page, "Lamp")).toHaveCount(1)
  await expect(card(page, "Mug")).toHaveCount(1)

  // An arrow key moves a slider one step and applies it at once.
  await page.getByRole("slider", { name: "Minimum price" }).press("ArrowRight")
  await expect(page).toHaveURL(/minPrice=5&maxPrice=30$/)

  await page.getByRole("button", { name: "Split USD & CRC" }).click()
  await expect(page).toHaveURL(/minUsd=5&maxUsd=30&maxCrc=15000$/)
  await page.getByRole("slider", { name: "Maximum price in USD" }).press("End")
  await expect(page).toHaveURL(/minUsd=5&maxCrc=15000$/)
  await expect(card(page, "Desk")).toHaveCount(1)
  await expect(card(page, "Rug")).toHaveCount(0)

  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await page.getByRole("button", { name: "Remove CRC ₡0–₡15k filter" }).click()
  await expect(cards(page)).toHaveCount(4)
  await page.getByRole("button", { name: "Clear all" }).click()
  await expect(page).toHaveURL(new RegExp(`${list.slug}$`))
})

test("an older link with a range for one currency leaves the other alone (CATALOG-7, CATALOG-8)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  await workspace.item("Lamp", { price: 20 }, list.id)
  await workspace.item("Desk", { price: 90 }, list.id)
  await workspace.item("Rug", { price: 45_000, currency: "CRC" }, list.id)

  await page.goto(`/en/l/${list.slug}?maxUsd=50`)
  await expect(card(page, "Lamp")).toBeVisible()
  await expect(card(page, "Rug")).toBeVisible()
  await expect(card(page, "Desk")).toHaveCount(0)
})

async function categoryId(slug: string) {
  const { data } = await admin.from("categories").select("id").eq("slug", slug).single()
  return data!.id
}
