import type { Locator } from "@playwright/test"
import { card, expect, test } from "./support"

test("photos open in a dialog that works from the keyboard (CATALOG-11)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const item = await workspace.item("Lamp", {}, list.id)
  await workspace.photo(item.id, 0)
  await workspace.photo(item.id, 1)

  await page.goto(`/en/i/${item.slug}`)
  const open = page.getByRole("button", { name: "Enlarge photo" })
  await open.focus()
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByText("Image 1 of 2")).toBeVisible()
  // The dialog appears a moment before it takes the focus, and the arrows need the focus.
  await expect
    .poll(() => dialog.evaluate((element) => element.contains(document.activeElement)))
    .toBe(true)
  await page.keyboard.press("ArrowRight")
  await expect(dialog.getByText("Image 2 of 2")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(open).toBeFocused()
})

test("swiping sideways changes the photo and scrolling doesn't (CATALOG-11)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const item = await workspace.item("Lamp", {}, list.id)
  await workspace.photo(item.id, 0)
  await workspace.photo(item.id, 1)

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

test("related items include ones that only share a tag (CATALOG-13)", async ({
  page,
  workspace,
}) => {
  const list = await workspace.list()
  const item = await workspace.item("Blocks", {}, list.id)
  const related = await workspace.item("Puzzle", {}, list.id)
  await workspace.item("Drill", {}, list.id)
  await workspace.tagItem(item.id, "wooden", "montessori")
  await workspace.tagItem(related.id, "wooden", "montessori")

  await page.goto(`/en/i/${item.slug}`)
  await expect(card(page, "Puzzle")).toBeVisible()
  await expect(card(page, "Drill")).toHaveCount(0)
})

test("a seller sees why an item outside public collections can't be requested (CATALOG-14)", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list({ is_public: false })
  const item = await workspace.item("Lamp", {}, list.id)

  await page.goto(`/en/i/${item.slug}`)
  await expect(page.getByText("Buyers can't see this item")).toBeVisible()
  await expect(page.getByRole("button", { name: "Add to Cart" })).toHaveCount(0)
})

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
