import { randomUUID } from "node:crypto"
import { admin, buyer, expect, test } from "./support"

test("public registration is closed (ACCOUNTS-6)", { tag: "@smoke" }, async () => {
  const result = await buyer.auth.signUp({
    email: randomUUID() + "@example.com",
    password: randomUUID(),
  })
  expect(result.error?.code).toBe("signup_disabled")
})

test("the health check reaches the database and reveals nothing else", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
})

test("public and seller pages send the security headers", async ({ request, sellerPage }) => {
  // `request` isn't signed in, unlike the seller's page.
  const responses = [await request.get("/en"), await sellerPage.goto("/en/admin/items")]
  expect(responses.map((response) => new URL(response!.url()).pathname)).toEqual([
    "/en",
    "/en/admin/items",
  ])
  for (const response of responses) {
    const headers = response!.headers()
    expect(headers).toMatchObject({
      "strict-transport-security": "max-age=63072000",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "content-security-policy": "frame-ancestors 'none'",
    })
    expect(headers).not.toHaveProperty("x-powered-by")
  }
})

test(
  "anonymous buyers cannot read customers, read list phones, or save items or lists",
  { tag: "@smoke" },
  async () => {
    for (const result of [
      await buyer.from("customers").select("id"),
      await buyer.from("lists").select("whatsapp_phone"),
      await buyer.rpc("save_item", { item_data: {}, list_ids: [], tag_ids: [] }),
      await buyer.rpc("save_list", { list_data: {}, item_ids: [] }),
      await buyer.rpc("dashboard_totals"),
    ])
      expect(result.error?.code).toBe("42501")
  },
)

test("visitors cannot list photos, only open one whose address they have", async ({
  request,
  workspace,
}) => {
  const privateItem = await workspace.item("Lamp")
  await workspace.photo(privateItem.id)
  const bucket = buyer.storage.from("item-images")

  // Someone allowed to list finds the photo, so an empty answer means it was hidden.
  const visible = await admin.storage.from("item-images").list(privateItem.id)
  expect(visible.data).toHaveLength(1)
  for (const folder of ["", privateItem.id])
    expect(await bucket.list(folder)).toEqual({ data: [], error: null })

  const { data } = bucket.getPublicUrl(`${privateItem.id}/0.png`)
  expect((await request.get(data.publicUrl)).status()).toBe(200)
})
