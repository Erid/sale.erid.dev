import { randomUUID } from "node:crypto"
import { buyer, expect, test } from "./support"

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
