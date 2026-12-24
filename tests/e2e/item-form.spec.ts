import { readFileSync } from "node:fs"
import type { Page } from "@playwright/test"
import { admin, expect, test } from "./support"

const bucket = admin.storage.from("item-images")
const picture = readFileSync("public/logo.png")

test("an address already in use is reported where the seller can see it (ITEMS-9, ITEMS-10)", async ({
  sellerPage: page,
  workspace,
}) => {
  await workspace.item("Lamp", { slug: workspace.tag })
  await page.goto("/en/admin/items/new")
  await fillName(page, workspace.tag)
  await page.getByRole("button", { name: "Save Item" }).click()
  await expect(page.getByText("This slug is already in use.")).toBeVisible()
  await expect(page.getByLabel("Slug")).toBeFocused()
})

test("a name without letters or numbers asks for an address (ITEMS-10)", async ({
  sellerPage: page,
}) => {
  await page.goto("/en/admin/items/new")
  await fillName(page, "!!!")
  await page.getByRole("button", { name: "Save Item" }).click()
  await expect(page.getByText("Slug is required.")).toBeVisible()
})

test(
  "every field is saved, and emptied optional fields are cleared (ITEMS-8)",
  { tag: "@smoke" },
  async ({ sellerPage: page, workspace }) => {
    const { data: tag } = await admin
      .from("tags")
      .insert({ name: workspace.tag, name_en: "", slug: workspace.tag })
      .select()
      .single()
      .throwOnError()
    await page.goto("/en/admin/items/new")
    await fillName(page, workspace.tag)
    await page.getByLabel("Price *").fill("12.50")
    await page.getByRole("button", { name: "Show more details" }).click()
    await page.getByLabel("Quantity").fill("3")
    await page.getByLabel("Description", { exact: true }).fill("Roble")
    await page.getByText("English translation (optional)").click()
    await page.getByLabel("Name (English)").fill("Oak table")
    await page.getByLabel("Comparison Price").fill("40")
    await page.getByLabel("Comparison URL").fill("https://example.com/a")
    await page.getByRole("button", { name: "Select tags" }).click()
    await page.getByPlaceholder("Search tags...").fill(workspace.tag)
    await page.getByRole("option", { name: workspace.tag }).click()
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Save Item" }).click()
    await expect(page).toHaveURL(/\/admin\/items\/[\da-f-]{36}$/)

    const read = async () => {
      const { data } = await admin
        .from("items")
        .select("*, item_tags(tag_id)")
        .eq("slug", workspace.tag)
        .single()
        .throwOnError()
      return data
    }
    expect(await read()).toMatchObject({
      price: 12.5,
      quantity: 3,
      description: "Roble",
      name_en: "Oak table",
      comparison_price: 40,
      comparison_url: "https://example.com/a",
      item_tags: [{ tag_id: tag.id }],
    })

    for (const label of ["Name (English)", "Comparison Price", "Comparison URL"])
      await page.getByLabel(label).fill("")
    await page.getByRole("button", { name: `Remove ${workspace.tag}` }).click()
    await page.getByRole("button", { name: "Save Item" }).click()
    await expect(page.getByText("Item updated.")).toBeVisible()
    expect(await read()).toMatchObject({
      name_en: null,
      comparison_price: null,
      comparison_url: null,
      item_tags: [],
    })
  },
)

test("a photo that fails is named, and the item keeps the others (ITEMS-12, ITEMS-14)", async ({
  sellerPage: page,
  workspace,
}) => {
  await page.goto("/en/admin/items/new")
  await fillName(page, workspace.tag)
  await page.getByLabel("Images").setInputFiles([
    { name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not a picture") },
    { name: "good.png", mimeType: "image/png", buffer: picture },
  ])
  await page.getByRole("button", { name: "Save Item" }).click()
  await expect(page.getByText("broken.png: Upload failed.")).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/items\/[\da-f-]{36}$/)
  const id = page.url().split("/").pop()!
  expect(await photosOf(id)).toMatchObject([{ is_primary: true }])
  await removeFiles(id)
})

test("a seller orders, describes and deletes photos (ITEMS-13, ITEMS-14)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  await page.goto(`/en/admin/items/${item.id}`)
  const upload = page.locator("input[type=file]")
  await expect(async () => {
    await upload.setInputFiles(
      ["a", "b", "c"].map((name) => ({
        name: `${name}.png`,
        mimeType: "image/png",
        buffer: picture,
      })),
    )
    await expect(page.getByPlaceholder("Alt text")).toHaveCount(3)
  }).toPass()
  const [first, second, third] = await photosOf(item.id)
  expect([first.is_primary, second.is_primary, third.is_primary]).toEqual([true, false, false])

  const alt = page.getByPlaceholder("Alt text").nth(1)
  await alt.fill("Side view")
  await alt.press("Enter")
  await expect.poll(async () => (await photosOf(item.id))[1].alt_text).toBe("Side view")

  // Keyboard sorting: pick up the third photo, move it one place back, drop it.
  const handle = page.getByRole("button", { name: "Drag to reorder" }).nth(2)
  await handle.focus()
  await page.keyboard.press("Space")
  await expect(handle).toHaveAttribute("aria-pressed", "true")
  // The library ignores arrows until it has measured the photos, and announces each move.
  await expect(async () => {
    await page.keyboard.press("ArrowLeft")
    await expect(page.getByText(`was moved over droppable area ${second.id}`)).toBeAttached({
      timeout: 1000,
    })
  }).toPass()
  await page.keyboard.press("Space")
  await expect
    .poll(async () => (await photosOf(item.id)).map((photo) => photo.id))
    .toEqual([first.id, third.id, second.id])

  await page.getByRole("button", { name: "Set as primary" }).last().click()
  await expect
    .poll(async () => (await photosOf(item.id)).filter((photo) => photo.is_primary))
    .toMatchObject([{ id: second.id }])

  // Deleting the main photo makes the first of the rest the main one.
  await page.getByRole("button", { name: "Delete image" }).last().click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  await expect(page.getByPlaceholder("Alt text")).toHaveCount(2)
  await expect
    .poll(async () => await photosOf(item.id))
    .toMatchObject([{ id: first.id, is_primary: true }, { id: third.id }])
  await expect.poll(async () => (await bucket.list(item.id)).data?.length).toBe(2)
  await removeFiles(item.id)
})

test("a photo or item that can't be saved says so (ITEMS-15)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Lamp")
  await admin
    .from("item_images")
    .insert({ item_id: item.id, storage_path: `${item.id}/a.png`, width: 1, height: 1 })
    .throwOnError()
  await page.goto(`/en/admin/items/${item.id}`)
  await expect(page.getByRole("button", { name: "Delete image" })).toBeVisible()
  await page.route("**/*", (route) =>
    ["GET", "OPTIONS"].includes(route.request().method()) ? route.fallback() : route.abort(),
  )
  await page.getByRole("button", { name: "Save Item" }).click()
  await expect(page.getByText("Failed to save item.")).toBeVisible()
  await page.getByRole("button", { name: "Delete image" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  await expect(page.getByText("Failed to save the photos.")).toBeVisible()
  await expect(page.getByPlaceholder("Alt text")).toHaveCount(1)
})

test("on a phone, every photo action fits its card", async ({ sellerPage: page, workspace }) => {
  const item = await workspace.item("Lamp")
  await admin
    .from("item_images")
    .insert(
      [0, 1].map((sort_order) => ({
        item_id: item.id,
        storage_path: `${item.id}/${sort_order}.png`,
        width: 1,
        height: 1,
        sort_order,
        is_primary: sort_order === 0,
      })),
    )
    .throwOnError()
  const problems: string[] = []
  page.on("console", (message) => {
    if (/hydrat/i.test(message.text())) problems.push(message.text())
  })
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto(`/es/admin/items/${item.id}`)
  // Ids that the server counts up only differ from the browser's on a later visit.
  await page.reload()
  const remove = page.getByRole("button", { name: "Eliminar imagen" }).last()
  // Clicking only proves it can be scrolled to, so check that nothing cuts it off.
  await remove.scrollIntoViewIfNeeded()
  await expect(remove).toBeInViewport({ ratio: 1 })
  await remove.click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  expect(problems).toEqual([])
})

/** Fills the name once the page reacts, which shows when the details open. Leaves them closed. */
async function fillName(page: Page, name: string) {
  await expect(async () => {
    await page.getByRole("button", { name: "Show more details" }).click()
    await expect(page.getByLabel("Slug")).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.getByLabel("Name *").fill(name)
  await page.getByRole("button", { name: "Hide details" }).click()
}

async function photosOf(itemId: string) {
  const { data } = await admin
    .from("item_images")
    .select("id, alt_text, is_primary")
    .eq("item_id", itemId)
    .order("sort_order")
    .throwOnError()
  return data
}

async function removeFiles(itemId: string) {
  const { data } = await bucket.list(itemId)
  if (data?.length) await bucket.remove(data.map((file) => `${itemId}/${file.name}`))
}
