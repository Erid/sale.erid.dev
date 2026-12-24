import { admin, expect, test } from "./support"

test("a seller deletes an item from the table", async ({ sellerPage: page, workspace }) => {
  const item = await workspace.item("Lamp")

  await page.goto(`/en/admin/items?q=${workspace.tag}`)
  await page.getByRole("row", { name: item.name }).getByRole("button", { name: "Actions" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  await expect(page.getByText("Item deleted.")).toBeVisible()
  const { count } = await admin
    .from("items")
    .select("*", { count: "exact", head: true })
    .eq("id", item.id)
  expect(count).toBe(0)
})
