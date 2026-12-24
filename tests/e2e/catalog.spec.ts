import { admin, card, cards, expect, tagId, test, type Workspace } from "./support"

test(
  "a collection keeps the seller's order, with or without photos (CATALOG-3, COLLECTIONS-4)",
  { tag: "@smoke" },
  async ({ page, workspace }) => {
    const list = await workspace.list()
    // Created in the opposite order, so sorting by date would reverse them.
    for (const [label, position] of [
      ["Rug", 2],
      ["Desk", 1],
      ["Lamp", 0],
    ] as const) {
      const item = await workspace.item(label)
      await admin
        .from("list_items")
        .insert({ list_id: list.id, item_id: item.id, sort_order: position })
        .throwOnError()
      if (label !== "Lamp") await workspace.photo(item.id)
    }

    await page.goto(`/en/l/${list.slug}`)
    await expect(cards(page)).toHaveCount(3)
    const byPosition = await cards(page).evaluateAll((links) =>
      links
        .map((link) => ({ box: link.getBoundingClientRect(), href: link.getAttribute("href")! }))
        .sort((a, b) => a.box.top - b.box.top || a.box.left - b.box.left)
        .map(({ href }) => href.split("-").pop()),
    )
    expect(byPosition).toEqual(["lamp", "desk", "rug"])
  },
)

test("a card shows its whole name and price under the photo (CATALOG-4)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const item = await workspace.item("Lamp", { price: 25 }, list.id)
  await workspace.photo(item.id)

  await page.goto(`/en/l/${list.slug}`)
  const price = cards(page).getByText("$25")
  await expect(price).toBeVisible()
  // Text cut off by the card still counts as visible, so compare it with whatever would cut it.
  const cutOff = await price.evaluate((element) => {
    const { bottom } = element.getBoundingClientRect()
    for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
      const clips = getComputedStyle(box).overflowY === "hidden"
      if (clips && box.getBoundingClientRect().bottom < bottom) return true
    }
    return false
  })
  expect(cutOff).toBe(false)
})

test("a collection that hides sold items never shows or counts them (COLLECTIONS-6)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list({ show_sold_items: false })
  await workspace.item("Lamp", {}, list.id)
  await sell(workspace, "Chair", list.id)

  await page.goto(`/en/l/${list.slug}`)
  await expect(card(page, "Lamp")).toBeVisible()
  await expect(card(page, "Chair")).toHaveCount(0)
  await expect(page.getByText("1 item", { exact: true })).toBeVisible()

  await page.goto(`/en/l/${list.slug}?availability=sold`)
  await expect(page.getByText("No items match your filters.")).toBeVisible()
})

test("a collection that shows sold items includes them (COLLECTIONS-6)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list({ show_sold_items: true })
  await workspace.item("Lamp", {}, list.id)
  await sell(workspace, "Chair", list.id)

  await page.goto(`/en/l/${list.slug}`)
  await expect(card(page, "Lamp")).toBeVisible()
  await expect(card(page, "Chair")).toBeVisible()
  await expect(page.getByText("2 items", { exact: true })).toBeVisible()
})

test("a home page cover skips items without a photo (CATALOG-1, CATALOG-2)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  for (const [position, label] of ["Lamp", "Desk", "Rug", "Chair"].entries()) {
    const item = await workspace.item(label)
    await admin
      .from("list_items")
      .insert({ list_id: list.id, item_id: item.id, sort_order: position })
      .throwOnError()
    if (label === "Chair") await workspace.photo(item.id)
  }

  await page.goto("/en")
  const collection = page.getByRole("link", { name: list.name })
  await expect(collection.getByAltText(list.name)).toHaveCount(1)
  await expect(collection.getByText("4 items")).toBeVisible()
})

test("filtering doesn't change the cover photos at the top (CATALOG-2)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  await workspace.photo((await workspace.item("Lamp", { price: 20 }, list.id)).id)

  await page.goto(`/en/l/${list.slug}?minUsd=50`)
  await expect(page.getByText("No items match your filters.")).toBeVisible()
  await expect(page.getByAltText(list.name)).toHaveCount(1)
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

test("private items stay out of related items and the sitemap, even for a seller (CATALOG-13, CATALOG-15)", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list()
  const wooden = await tagId("wooden")
  const shown = await workspace.item("Lamp", {}, list.id)
  const hidden = await workspace.item("Desk")
  await admin
    .from("item_tags")
    .insert([shown, hidden].map((item) => ({ item_id: item.id, tag_id: wooden })))
    .throwOnError()

  await page.goto(`/en/i/${shown.slug}`)
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.locator(`a[href$="${hidden.slug}"]`)).toHaveCount(0)

  const sitemap = await (await page.request.get("/sitemap.xml")).text()
  expect(sitemap).toContain(`/en/i/${shown.slug}<`)
  expect(sitemap).toContain(`/es/l/${list.slug}<`)
  expect(sitemap).not.toContain(hidden.slug)
})

test("an unknown item or a private collection is not found (COLLECTIONS-3)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list({ is_public: false })
  await page.goto(`/en/l/${list.slug}`)
  await expect(page.getByText("Collection not found")).toBeVisible()
  await page.goto(`/en/i/${list.slug}-nothing`)
  await expect(page.getByText("Item not found")).toBeVisible()
})

async function sell(workspace: Workspace, label: string, listId: string) {
  const item = await workspace.item(label, {}, listId)
  const customer = await workspace.customer()
  await workspace.sale({ item_id: item.id, customer_id: customer.id, state: "sold" })
}
