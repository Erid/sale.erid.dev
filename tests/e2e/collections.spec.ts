import type { Page } from "@playwright/test"
import { admin, expect, test } from "./support"

test(
  "a seller creates a collection, then edits its phone, items and order (COLLECTIONS-1, COLLECTIONS-3)",
  { tag: "@smoke" },
  async ({ sellerPage: page, workspace }) => {
    const lamp = await workspace.item("Lamp")
    const chair = await workspace.item("Chair")

    await page.goto("/en/admin/lists/new")
    await page.locator("[name=name]").fill(workspace.tag)
    await page.locator("input[type=tel]").fill("88887777")
    await pickItem(page, lamp.name)
    await pickItem(page, chair.name)
    await page.getByRole("button", { name: "Save Collection" }).click()
    await expect(page).toHaveURL(/\/admin\/lists\/[\da-f-]{36}$/)
    const id = page.url().split("/").pop()!
    expect(await savedList(id)).toMatchObject({
      name: workspace.tag,
      is_public: false,
      whatsapp_phone: "+50688887777",
      items: [lamp.id, chair.id],
    })

    // The saved number is shown again, and a new order and number are stored.
    await expect(page.locator("input[type=tel]")).toHaveValue(/8888.?7777/)
    await page.getByRole("button", { name: `Remove ${lamp.name}` }).click()
    await pickItem(page, lamp.name)
    await page.locator("input[type=tel]").fill("88886666")
    await page.getByRole("button", { name: "Save Collection" }).click()
    await expect(page.getByText("Collection updated.")).toBeVisible()
    expect(await savedList(id)).toMatchObject({
      whatsapp_phone: "+50688886666",
      items: [chair.id, lamp.id],
    })
  },
)

test("a save that fails changes nothing (COLLECTIONS-5)", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  const chair = await workspace.item("Chair")

  await page.goto(`/en/admin/lists/${list.id}`)
  await pickItem(page, chair.name)
  await page.locator("textarea[name=description]").fill("Changed")
  await admin.from("items").delete().eq("id", chair.id).throwOnError()
  await page.getByRole("button", { name: "Save Collection" }).click()

  await expect(page.getByText("Failed to save collection.")).toBeVisible()
  expect(await savedList(list.id)).toMatchObject({ description: null, items: [lamp.id] })
})

test("an address already in use is reported next to the field (COLLECTIONS-7)", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list()

  await page.goto("/en/admin/lists/new")
  await page.locator("[name=name]").fill("Another name")
  await page.locator("[name=slug]").fill(list.slug)
  await page.locator("input[type=tel]").fill("88887777")
  await page.getByRole("button", { name: "Save Collection" }).click()
  await expect(page.getByText("This slug is already in use.")).toBeVisible()
  await expect(page).toHaveURL(/\/lists\/new$/)
})

test("the address follows the name only until the collection exists (COLLECTIONS-2)", async ({
  sellerPage: page,
  workspace,
}) => {
  await page.goto("/en/admin/lists/new")
  await page.locator("[name=name]").fill("Muebles del salón")
  await expect(page.locator("[name=slug]")).toHaveValue("muebles-del-salon")

  const list = await workspace.list()
  await page.goto(`/en/admin/lists/${list.id}`)
  await page.locator("[name=name]").fill("Another name")
  await page.getByRole("button", { name: "Save Collection" }).click()
  await expect(page.getByText("Collection updated.")).toBeVisible()
  expect(await savedList(list.id)).toMatchObject({ name: "Another name", slug: list.slug })
})

test("a seller copies a collection's link, then deletes it and keeps its items (COLLECTIONS-8, COLLECTIONS-9)", async ({
  sellerPage: page,
  context,
  workspace,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  const list = await workspace.list()
  const item = await workspace.item("Lamp", {}, list.id)
  const row = page.getByRole("row", { name: list.name })

  await page.goto("/en/admin/lists")
  await row.getByRole("button", { name: "Actions" }).click()
  await page.getByRole("menuitem", { name: "Copy public link" }).click()
  await expect(page.getByText("Link copied!")).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(new URL(link).pathname).toBe(`/en/l/${list.slug}`)

  await row.getByRole("button", { name: "Actions" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  await expect(page.getByText("Collection deleted.")).toBeVisible()
  await expect(row).toHaveCount(0)
  const { count } = await admin
    .from("items")
    .select("*", { count: "exact", head: true })
    .eq("id", item.id)
  expect(count).toBe(1)
})

test("dragging an item changes the order that is saved (COLLECTIONS-4)", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", {}, list.id)
  const chair = await workspace.item("Chair")
  await admin
    .from("list_items")
    .insert({ list_id: list.id, item_id: chair.id, sort_order: 1 })
    .throwOnError()

  await page.goto(`/en/admin/lists/${list.id}`)
  const handles = page.getByRole("button", { name: "Drag to reorder" })
  await handles.first().scrollIntoViewIfNeeded()
  const from = (await handles.nth(0).boundingBox())!
  const to = (await handles.nth(1).boundingBox())!
  await page.mouse.move(from.x + 5, from.y + 5)
  await page.mouse.down()
  await page.mouse.move(to.x + 5, to.y + to.height, { steps: 10 })
  await page.mouse.up()
  await page.getByRole("button", { name: "Save Collection" }).click()
  await expect(page.getByText("Collection updated.")).toBeVisible()
  expect((await savedList(list.id)).items).toEqual([chair.id, lamp.id])
})

test("a shared collection link has a preview image (COLLECTIONS-9)", async ({
  request,
  workspace,
}) => {
  const list = await workspace.list()
  const html = await (await request.get(`/en/l/${list.slug}`)).text()
  expect(html).toMatch(/property="og:image" content="https?:\/\/[^"]+\/share-image\.png/)
})

async function pickItem(page: Page, name: string) {
  await page.getByRole("button", { name: "Add items..." }).click()
  await page.getByRole("option", { name }).click()
  await page.keyboard.press("Escape")
}

async function savedList(id: string) {
  const { data } = await admin
    .from("lists")
    .select("*, list_items(item_id, sort_order)")
    .eq("id", id)
    .order("sort_order", { referencedTable: "list_items" })
    .single()
    .throwOnError()
  const { list_items, ...list } = data
  return { ...list, items: list_items.map((row) => row.item_id) }
}
