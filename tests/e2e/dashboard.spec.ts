import { expect, test } from "./support"

test(
  "the dashboard groups what needs follow-up by what is missing (DASHBOARD-2, DASHBOARD-3, DASHBOARD-4)",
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
    for (const [title, items] of [
      ["Awaiting payment", awaitingPayment],
      ["Paid, awaiting delivery", awaitingDelivery],
      ["Requested, pending action", requested],
    ] as const) {
      const section = page
        .locator("section > div > div")
        .filter({ has: page.getByRole("button", { name: title }) })
      const rows = section.getByRole("listitem").filter({ hasText: workspace.tag })
      await expect(rows).toHaveCount(items.length)
      for (const item of items) await expect(rows.filter({ hasText: item.name })).toHaveCount(1)
    }
    // A paid request only needs its delivery.
    const paidRequest = page.getByRole("listitem").filter({ hasText: awaitingDelivery[1].name })
    await expect(paidRequest.getByRole("button")).toHaveText(["Mark Delivered"])

    // Collected: SoldPaid and Done. To collect: two items. To deliver: three.
    for (const [title, millions] of [
      ["Collected", 180],
      ["To Collect", 180],
      ["To Deliver", 270],
    ] as const) {
      const card = page
        .locator("div.rounded-2xl")
        .filter({ has: page.getByRole("heading", { name: title, exact: true }) })
      await expect(card).toContainText(new RegExp(`₡${millions}\\s\\d{3}\\s\\d{3}`))
    }
  },
)
