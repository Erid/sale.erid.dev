import type { Page } from "@playwright/test"
import { admin, expect, test } from "./support"

test("a collection that hides sold items never shows or counts them", async ({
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

test("a collection that shows sold items includes them", async ({ page, workspace }) => {
  const list = await workspace.list({ show_sold_items: true })
  await workspace.item("Lamp", {}, list.id)
  await sell(workspace, "Chair", list.id)

  await page.goto(`/en/l/${list.slug}`)
  await expect(card(page, "Lamp")).toBeVisible()
  await expect(card(page, "Chair")).toBeVisible()
  await expect(page.getByText("2 items", { exact: true })).toBeVisible()
})

test("switching category shows only that category", async ({ page, workspace }) => {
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

test("tags, price and search combine, and typing keeps the cursor in the box", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const both = await workspace.item("Blocks", { price: 20 }, list.id)
  const one = await workspace.item("Train", { price: 20 }, list.id)
  const dear = await workspace.item("Castle", { price: 90 }, list.id)
  await tagItem(both.id, "wooden", "montessori")
  await tagItem(one.id, "wooden")
  await tagItem(dear.id, "wooden", "montessori")

  await page.goto(`/en/l/${list.slug}?tags=wooden&tags=montessori`)
  await expect(card(page, "Blocks")).toBeVisible()
  await expect(card(page, "Castle")).toBeVisible()
  await expect(card(page, "Train")).toHaveCount(0)

  await page.goto(`/en/l/${list.slug}?tags=wooden&maxUsd=50`)
  await expect(card(page, "Train")).toBeVisible()
  await expect(card(page, "Castle")).toHaveCount(0)

  const search = page.getByPlaceholder("Search items...")
  // Slower than the search delay, so results arrive while the buyer is still typing.
  await search.pressSequentially("blocks", { delay: 350 })
  await expect(card(page, "Train")).toHaveCount(0)
  await expect(card(page, "Blocks")).toBeVisible()
  await expect(page).toHaveURL(/q=blocks/)
  await expect(search).toHaveValue("blocks")
  await expect(search).toBeFocused()

  await search.fill("nothing-like-this")
  await expect(page.getByText("No items match your filters.")).toBeVisible()
  await page.getByRole("button", { name: "Clear filters" }).last().click()
  await expect(card(page, "Castle")).toBeVisible()
  await expect(search).toHaveValue("")
})

test("related items include ones that only share a tag", async ({ page, workspace }) => {
  const list = await workspace.list()
  const item = await workspace.item("Blocks", {}, list.id)
  const related = await workspace.item("Puzzle", {}, list.id)
  await workspace.item("Drill", {}, list.id)
  await tagItem(item.id, "wooden", "montessori")
  await tagItem(related.id, "wooden", "montessori")

  await page.goto(`/en/i/${item.slug}`)
  await expect(card(page, "Puzzle")).toBeVisible()
  await expect(card(page, "Drill")).toHaveCount(0)
})

type Workspace = Parameters<Parameters<typeof test>[2]>[0]["workspace"]

function card(page: Page, label: string) {
  return page.locator(`a[href*="/e2e-"][href$="-${label.toLowerCase()}"]`)
}

async function sell(workspace: Workspace, label: string, listId: string) {
  const item = await workspace.item(label, {}, listId)
  const customer = await workspace.customer()
  await workspace.sale({ item_id: item.id, customer_id: customer.id, state: "sold" })
}

async function categoryId(slug: string) {
  const { data } = await admin.from("categories").select("id").eq("slug", slug).single()
  return data!.id
}

async function tagItem(itemId: string, ...slugs: string[]) {
  const { data } = await admin.from("tags").select("id").in("slug", slugs).throwOnError()
  const rows = data.map((tag) => ({ item_id: itemId, tag_id: tag.id }))
  await admin.from("item_tags").insert(rows).throwOnError()
}
