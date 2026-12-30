import { admin, expect, test } from "./support"

const COMPLETED = {
  state: "sold",
  payment_status: "paid",
  fulfillment_status: "delivered",
} as const

test("needs follow-up finds an old request behind a page of completed sales (SALES-8)", async ({
  sellerPage: page,
  workspace,
}) => {
  const customer = await workspace.customer()
  const done = await workspace.item("Done")
  const waiting = await workspace.item("Waiting")
  const completed = { item_id: done.id, customer_id: customer.id, ...COMPLETED }
  await admin
    .from("customer_items")
    .insert(Array.from({ length: 51 }, () => completed))
    .throwOnError()
  await workspace.sale({
    item_id: waiting.id,
    customer_id: customer.id,
    requested_at: "2020-01-01T00:00:00Z",
  })

  await page.goto("/en/admin/sales?filter=needs_follow_up")
  await expect(page.getByRole("link", { name: waiting.name })).toBeVisible()
  await expect(page.getByRole("link", { name: done.name })).toHaveCount(0)
  // Other tests add sales too, so count again on each try.
  await expect(async () => {
    const { count } = await admin
      .from("customer_items")
      .select("*", { count: "exact", head: true })
      .or(
        "state.eq.open,and(state.eq.sold,or(payment_status.eq.unpaid,fulfillment_status.eq.pending_pickup))",
      )
      .throwOnError()
    await page.reload()
    const total = page.getByText(new RegExp(`^${count} records?$`))
    await expect(total).toBeVisible({ timeout: 1000 })
  }).toPass()

  // A page that no longer exists, for example after its last record was completed.
  await page.goto("/en/admin/sales?filter=needs_follow_up&page=40")
  await expect(page.getByRole("link", { name: waiting.name })).toBeVisible()
})

test("a refunded sale is labelled and can be filtered (SALES-8)", async ({
  sellerPage: page,
  workspace,
}) => {
  const customer = await workspace.customer()
  const item = await workspace.item("Returned")
  await workspace.sale({
    item_id: item.id,
    customer_id: customer.id,
    ...COMPLETED,
    state: "refunded",
  })

  await page.goto("/en/admin/sales")
  await expect(page.getByRole("row", { name: item.name })).toContainText("Refunded")
  await page.getByRole("combobox").click()
  await page.getByRole("option", { name: "Refunded" }).click()
  await expect(page).toHaveURL(/filter=refunded/)
  await expect(page.getByRole("link", { name: item.name })).toBeVisible()
})

test("the dashboard completes a sale without changing when it was sold (DASHBOARD-4, SALES-4)", async ({
  sellerPage: page,
  workspace,
}) => {
  const customer = await workspace.customer()
  const unpaid = await workspace.item("Unpaid")
  const requested = await workspace.item("Requested")
  const sale = await workspace.sale({
    item_id: unpaid.id,
    customer_id: customer.id,
    state: "sold",
    sold_at: "2020-01-01T00:00:00+00:00",
    fulfillment_status: "delivered",
  })
  const request = await workspace.sale({
    item_id: requested.id,
    customer_id: customer.id,
    fulfillment_status: "delivered",
  })

  await page.goto("/en/admin")
  for (const item of [unpaid, requested]) {
    const row = page.getByRole("listitem").filter({ hasText: item.name })
    await row.getByRole("button", { name: "Mark Paid" }).click()
    await expect(page.getByRole("link", { name: item.name })).toHaveCount(0)
  }

  const { data: paid } = await admin
    .from("customer_items")
    .select("state, payment_status, sold_at")
    .eq("id", sale.id)
    .single()
  expect(paid).toEqual({ state: "sold", payment_status: "paid", sold_at: sale.sold_at })
  const { data: completed } = await admin
    .from("customer_items")
    .select("state, payment_status, sold_at")
    .eq("id", request.id)
    .single()
  expect(completed).toMatchObject({ state: "sold", payment_status: "paid" })
  expect(completed!.sold_at).not.toBeNull()
})
