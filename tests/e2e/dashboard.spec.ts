import { expect, test } from "./support"

test(
  "the dashboard sorts what needs follow-up by what is missing (DASHBOARD-2, DASHBOARD-3, DASHBOARD-4, DASHBOARD-6)",
  { tag: "@smoke" },
  async ({ sellerPage: page, workspace }) => {
    const customer = await workspace.customer()
    const paid = { payment_status: "paid" }
    const delivered = { fulfillment_status: "delivered" }
    // Far above any other test's price, so the totals can be recognised while other tests run.
    const add = async (label: string, values: object) => {
      const item = await workspace.item(label, { price: 90_000_000, currency: "CRC" })
      await workspace.sale({ item_id: item.id, customer_id: customer.id, ...values })
      return item
    }
    const awaitingPayment = [
      await add("SoldUnpaid", { state: "sold" }),
      await add("DeliveredRequest", delivered),
    ]
    const awaitingDelivery = [
      await add("SoldPaid", { state: "sold", ...paid }),
      await add("PaidRequest", paid),
      await add("PaidRequest2", paid),
    ]
    const requested = [await add("Request", {})]
    await add("Done", { state: "sold", ...paid, ...delivered })
    await add("Dropped", { state: "cancelled", ...paid })

    await page.goto("/en/admin")
    const rows = page.getByRole("listitem").filter({ hasText: workspace.tag })
    for (const [tab, step, items] of [
      ["Unpaid", "Awaiting payment", awaitingPayment],
      ["To deliver", "Paid · Deliver", awaitingDelivery],
      ["New", "New request", requested],
    ] as const) {
      await page.getByRole("button", { name: new RegExp(`^${tab} \\(\\d+\\)$`) }).click()
      await expect(rows).toHaveCount(items.length)
      for (const item of items)
        await expect(rows.filter({ hasText: item.name })).toContainText(step)
    }
    await page.getByRole("button", { name: /^All \(/ }).click()
    await expect(rows).toHaveCount(6)

    // A paid request only needs its delivery.
    const paidRequest = page.getByRole("listitem").filter({ hasText: awaitingDelivery[1].name })
    await expect(paidRequest.getByRole("button")).toHaveText(["Mark Delivered"])

    // Collected: SoldPaid and Done. To collect: two items. To deliver: three.
    for (const [title, millions] of [
      ["Collected", 180],
      ["To collect", 180],
      ["To deliver", 270],
    ] as const) {
      const row = page.getByRole("row", { name: title })
      await expect(row).toContainText(new RegExp(`₡${millions}\\s\\d{3}\\s\\d{3}`))
    }
  },
)

test("the longest wait comes first, counted from the last step (DASHBOARD-3, DASHBOARD-6)", async ({
  sellerPage: page,
  workspace,
}) => {
  const customer = await workspace.customer()
  const add = async (label: string, values: object) => {
    const item = await workspace.item(label, {})
    await workspace.sale({ item_id: item.id, customer_id: customer.id, ...values })
  }
  // Requested first, but the seller has only been waiting since the delivery.
  await add("Delivered", {
    requested_at: daysAgo(9),
    delivered_at: daysAgo(2),
    fulfillment_status: "delivered",
  })
  await add("Requested", { requested_at: daysAgo(4) })
  await add("Paid", { requested_at: daysAgo(6), paid_at: daysAgo(1), payment_status: "paid" })

  await page.goto("/en/admin")
  const rows = page.getByRole("listitem").filter({ hasText: workspace.tag })
  await expect(rows).toContainText([
    /Waiting 4 days.*Requested/,
    /Waiting 2 days.*Delivered/,
    /Waiting 1 day.*Paid/,
  ])
  await page.goto("/es/admin")
  await expect(rows.first()).toContainText("Esperando 4 días")
})

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000 - 60_000).toISOString()
}
