import { admin, buyer, connect, expect, fillName, test } from "./support"

test(
  "a seller publishes an item with a photo, and a buyer asks for it (ITEMS-8, ITEMS-11, CATALOG-10, CART-9, CART-12, LOCALE-5)",
  { tag: "@smoke" },
  async ({ sellerPage: page, browser, workspace }) => {
    const list = await workspace.list()
    const { tag } = workspace
    await page.goto("/en/admin/items/new")
    await fillName(page, tag)
    await page.locator("[name=price]").fill("12")
    await page.getByLabel("Images").setInputFiles("app/icon.png")
    await page.getByRole("button", { name: "Select collections" }).click()
    await page.getByRole("option", { name: tag }).click()
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Save Item" }).click()
    await expect(page).toHaveURL(/\/admin\/items\/[\da-f-]{36}$/)
    const id = page.url().split("/").pop()!

    await admin.from("list_items").update({ sort_order: 7 }).eq("item_id", id).throwOnError()
    await page.getByRole("button", { name: "Show more details" }).click()
    await page.getByText("English translation (optional)").click()
    await page.getByLabel("Name (English)").fill(`English ${tag}`)
    await page.locator("[name=price]").fill("18")
    await page.getByRole("button", { name: "Save Item" }).click()
    await expect(page.getByText("Item updated.")).toBeVisible()
    const { data: entry } = await buyer
      .from("list_items")
      .select("sort_order, items(price, item_images(id))")
      .eq("list_id", list.id)
      .single()
      .throwOnError()
    expect(entry).toMatchObject({ sort_order: 7, items: { price: 18 } })
    expect(entry.items.item_images).toHaveLength(1)

    // A separate browser, which isn't signed in.
    const guest = await browser.newContext()
    const visitor = await guest.newPage()
    await visitor.goto(`/en/i/${tag}`)
    await expect(visitor.getByRole("heading", { name: `English ${tag}` })).toBeVisible()
    await visitor.getByRole("button", { name: "Add to Cart" }).click()
    await visitor.getByRole("button", { name: /^Cart/ }).click()
    await expect(
      visitor.getByRole("dialog").getByText(`English ${tag}`, { exact: true }),
    ).toBeVisible()

    await guest.route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }))
    const chat = guest.waitForEvent("page")
    await visitor.getByRole("button", { name: "Open WhatsApp Draft" }).click()
    await (await chat).waitForURL(/wa\.me\/12025550100/)
    const message = new URL((await chat).url()).searchParams.get("text")
    expect(message).toContain(`English ${tag} — ₡18`)

    // The cart keeps its items, because the buyer may not have sent the message.
    await (await chat).close()
    await visitor.getByRole("button", { name: /^Cart/ }).click()
    await expect(
      visitor.getByRole("dialog").getByText(`English ${tag}`, { exact: true }),
    ).toBeVisible()
    const customer = await workspace.customer()
    await workspace.sale({ item_id: id, customer_id: customer.id, state: "sold" })
    await visitor.getByRole("button", { name: "Open WhatsApp Draft" }).click()
    await expect(visitor.getByText(/All items in your cart are unavailable/)).toBeVisible()
    await guest.close()
  },
)

test("an item that can't be saved completely isn't changed at all (ITEMS-11)", async ({
  seller,
  workspace,
}) => {
  const item = await workspace.item("Lamp", { price: 18 })
  const session = connect()
  const { error } = await session.auth.signInWithPassword(seller)
  expect(error).toBeNull()

  const rejected = await session.rpc("save_item", {
    item_data: { ...item, price: 100 },
    existing_id: item.id,
    list_ids: [crypto.randomUUID()],
    tag_ids: [],
  })
  expect(rejected.error?.code).toBe("23503")
  const { data } = await admin
    .from("items")
    .select("price")
    .eq("id", item.id)
    .single()
    .throwOnError()
  expect(data.price).toBe(18)
})
