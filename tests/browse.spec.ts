import { readFileSync } from "node:fs"
import type { Locator, Page } from "@playwright/test"
import { admin, expect, test } from "./support"

test("a collection keeps the seller's order, with or without photos", async ({
  page,
  workspace,
}) => {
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
    if (label !== "Lamp") await addPhoto(item.id)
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
})

test("a card shows its whole name and price under the photo", async ({ page, workspace }) => {
  const list = await workspace.list()
  const item = await workspace.item("Lamp", { price: 25 }, list.id)
  await addPhoto(item.id)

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

test("search finds the start of a word and ignores accents", async ({ page, workspace }) => {
  const list = await workspace.list()
  await workspace.item("Lamp", { name: "Lámpara de pie" }, list.id)
  await workspace.item("Desk", { name: "Escritorio" }, list.id)

  for (const query of ["lamp", "LAMPARA", "lámp pie"]) {
    await page.goto(`/en/l/${list.slug}?q=${encodeURIComponent(query)}`)
    await expect(cards(page)).toHaveCount(1)
    await expect(cards(page)).toHaveAttribute("href", /-lamp$/)
  }
  await page.goto(`/en/l/${list.slug}?q=${encodeURIComponent("' & ( \\ :* !")}`)
  await expect(page.getByText("No items match your filters.")).toBeVisible()
})

test("a filter that makes no sense is ignored and the rest still apply", async ({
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

test("every filter is reachable on a desktop and on a phone", async ({ page, workspace }) => {
  const list = await workspace.list()
  const lamp = await workspace.item("Lamp", { price: 20 }, list.id)
  await workspace.item("Desk", { price: 90, availability_status: "requested" }, list.id)
  await admin
    .from("item_tags")
    .insert({ item_id: lamp.id, tag_id: await tagId("wooden") })
    .throwOnError()

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(`/en/l/${list.slug}`)
    await expect(cards(page)).toHaveCount(2)
    await page.getByRole("button", { name: "Filters", exact: true }).click()
    const panel = page.getByRole("dialog", { name: "Filters" })
    await panel.getByRole("button", { name: "Wooden", exact: true }).click()
    await expect(page).toHaveURL(/tags=wooden/)
    await expect(cards(page)).toHaveCount(1)
    await panel.getByRole("button", { name: "Clear filters" }).click()
    await expect(cards(page)).toHaveCount(2)

    await panel.getByRole("button", { name: "Available", exact: true }).click()
    await expect(cards(page)).toHaveCount(1)
    await panel.getByRole("button", { name: "Clear filters" }).click()

    const loads: string[] = []
    page.on("request", (request) => {
      if (request.url().includes("minUsd=")) loads.push(request.url())
    })
    await panel.getByLabel("USD price: Min").pressSequentially("50.5", { delay: 60 })
    await expect(cards(page)).toHaveCount(1)
    await expect(cards(page)).toHaveAttribute("href", /-desk$/)
    await expect(page).toHaveURL(/minUsd=50.5/)
    expect(loads.filter((url) => !url.includes("minUsd=50.5"))).toEqual([])
    page.removeAllListeners("request")
  }
})

test("a price typed just before closing the panel still applies", async ({ page, workspace }) => {
  const list = await workspace.list()
  await workspace.item("Lamp", { price: 20 }, list.id)
  await workspace.item("Desk", { price: 90 }, list.id)

  await page.goto(`/en/l/${list.slug}`)
  await page.getByRole("button", { name: "Filters", exact: true }).click()
  await page.getByLabel("USD price: Max").fill("50")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(cards(page)).toHaveCount(1)
  await page.getByRole("button", { name: "Remove Price range filter" }).click()
  await expect(cards(page)).toHaveCount(2)
})

test("filtering doesn't change the cover photos at the top", async ({ page, workspace }) => {
  const list = await workspace.list()
  await addPhoto((await workspace.item("Lamp", { price: 20 }, list.id)).id)

  await page.goto(`/en/l/${list.slug}?minUsd=50`)
  await expect(page.getByText("No items match your filters.")).toBeVisible()
  await expect(page.getByAltText(list.name)).toHaveCount(1)
})

test("a home page cover skips items without a photo", async ({ page, workspace }) => {
  const list = await workspace.list()
  for (const [position, label] of ["Lamp", "Desk", "Rug", "Chair"].entries()) {
    const item = await workspace.item(label)
    await admin
      .from("list_items")
      .insert({ list_id: list.id, item_id: item.id, sort_order: position })
      .throwOnError()
    if (label === "Chair") await addPhoto(item.id)
  }

  await page.goto("/en")
  const collection = page.getByRole("link", { name: list.name })
  await expect(collection.getByAltText(list.name)).toHaveCount(1)
  await expect(collection.getByText("4 items")).toBeVisible()
})

test("photos open in a dialog that works from the keyboard", async ({ page, workspace }) => {
  const list = await workspace.list()
  const item = await workspace.item("Lamp", {}, list.id)
  await addPhoto(item.id, 0)
  await addPhoto(item.id, 1)

  await page.goto(`/en/i/${item.slug}`)
  const open = page.getByRole("button", { name: "Enlarge photo" })
  await open.focus()
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByText("Image 1 of 2")).toBeVisible()
  await page.keyboard.press("ArrowRight")
  await expect(dialog.getByText("Image 2 of 2")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(open).toBeFocused()
})

test("swiping sideways changes the photo and scrolling doesn't", async ({ page, workspace }) => {
  const list = await workspace.list()
  const item = await workspace.item("Lamp", {}, list.id)
  await addPhoto(item.id, 0)
  await addPhoto(item.id, 1)

  await page.goto(`/en/i/${item.slug}`)
  const photo = page.getByRole("button", { name: "Enlarge photo" })
  await photo.click()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  await drag(photo, { x: -20, y: -120 })
  await expect(page.getByText("Image 1 of 2")).toBeVisible()
  await drag(photo, { x: -120, y: -20 })
  await expect(page.getByText("Image 2 of 2")).toBeVisible()
  await drag(photo, { x: 120, y: 20 })
  await expect(page.getByText("Image 1 of 2")).toBeVisible()
})

test("a seller sees why an item outside public collections can't be requested", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list({ is_public: false })
  const item = await workspace.item("Lamp", {}, list.id)

  await page.goto(`/en/i/${item.slug}`)
  await expect(page.getByText("Buyers can't see this item")).toBeVisible()
  await expect(page.getByRole("button", { name: "Add to Cart" })).toHaveCount(0)
})

test("private items stay out of related items and the sitemap, even for a seller", async ({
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

test("an unknown item or a private collection is not found", async ({ page, workspace }) => {
  const list = await workspace.list({ is_public: false })
  await page.goto(`/en/l/${list.slug}`)
  await expect(page.getByText("Collection not found")).toBeVisible()
  await page.goto(`/en/i/${list.slug}-nothing`)
  await expect(page.getByText("Item not found")).toBeVisible()
})

/** Every item card in the results; the header and related items hold no others in these tests. */
function cards(page: Page) {
  return page.locator('main a[href*="/i/e2e-"]')
}

/** A finger moving across the element by this many pixels. */
async function drag(target: Locator, by: { x: number; y: number }) {
  await target.evaluate((element, { x, y }) => {
    const send = (type: string, clientX: number, clientY: number) => {
      const touch = new Touch({ identifier: 1, target: element, clientX, clientY })
      const touches = type === "touchend" ? [] : [touch]
      const event = { touches, changedTouches: [touch], bubbles: true, cancelable: true }
      element.dispatchEvent(new TouchEvent(type, event))
    }
    send("touchstart", 300, 300)
    send("touchmove", 300 + x, 300 + y)
    send("touchend", 300 + x, 300 + y)
  }, by)
}

/** The real size of the file matters: a card's height comes from it. The test's cleanup removes the row. */
async function addPhoto(itemId: string, position = 0) {
  const path = "e2e/photo.png"
  await admin.storage
    .from("item-images")
    .upload(path, readFileSync("app/icon.png"), { contentType: "image/png", upsert: true })
  await admin
    .from("item_images")
    .insert({
      item_id: itemId,
      storage_path: path,
      width: 373,
      height: 373,
      sort_order: position,
      is_primary: position === 0,
    })
    .throwOnError()
}

async function tagId(slug: string) {
  const { data } = await admin.from("tags").select("id").eq("slug", slug).single().throwOnError()
  return data.id
}
