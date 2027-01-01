import type { Page } from "@playwright/test"
import { admin, expect, importCsv, test } from "./support"

test("each language sets the page language, and switching updates it (LOCALE-1, LOCALE-3, LOCALE-6)", async ({
  page,
}) => {
  await page.goto("/es")
  await expect(page.locator("html")).toHaveAttribute("lang", "es")
  await expect(page).toHaveTitle("Érid Sale — Venta Personal de Hogar")
  await expect(page.getByRole("heading", { name: "Venta personal de hogar" })).toBeVisible()

  await page.getByRole("button", { name: "Cambiar a modo oscuro" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)

  await page.getByRole("button", { name: "English" }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByRole("heading", { name: "Personal home sale" })).toBeVisible()
  await expect(page.locator("html")).toHaveClass(/dark/)
})

test(
  "switching language keeps the filters (LOCALE-3)",
  { tag: "@smoke" },
  async ({ page, workspace }) => {
    const list = await workspace.list()
    await workspace.item("Lamp", { price: 20 }, list.id)
    await workspace.item("Desk", { price: 90 }, list.id)

    await page.goto(`/en/l/${list.slug}?maxUsd=50&condition=good`)
    await page.getByRole("button", { name: "Español" }).click()
    await expect(page).toHaveURL(`/es/l/${list.slug}?maxUsd=50&condition=good`)
    await expect(page.locator('main a[href*="/i/e2e-"]')).toHaveCount(1)
  },
)

test("the first visit follows the browser's language, and later ones the last choice (LOCALE-2)", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL, locale: "es-CR" })
  const page = await context.newPage()
  await page.goto("/")
  await expect(page).toHaveURL(/\/es$/)
  await page.getByRole("button", { name: "English" }).click()
  await expect(page).toHaveURL(/\/en$/)
  await page.goto("/")
  await expect(page).toHaveURL(/\/en$/)
  await context.close()
})

test("a seller switches language without leaving the screen (LOCALE-3)", async ({
  sellerPage: page,
}) => {
  await page.goto("/en/admin/items?q=lamp")
  await page.getByRole("button", { name: "Español" }).click()
  await expect(page).toHaveURL("/es/admin/items?q=lamp")
  await expect(page.getByRole("heading", { name: "Artículos" })).toBeVisible()
})

test("unknown addresses are not found, in the visitor's language (LOCALE-4, LOCALE-6)", async ({
  page,
}) => {
  for (const [path, text] of [
    ["/es/no-existe/nada", "Página no encontrada"],
    ["/es/l/no-existe", "Colección no encontrada"],
    ["/en/i/missing", "Item not found"],
  ]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { name: text })).toBeVisible()
    await expect(page.locator("html")).toHaveAttribute("lang", path.slice(1, 3))
    await expect(page.getByRole("banner")).toBeVisible()
  }
  expect((await page.request.get("/es/no-existe/nada")).status()).toBe(404)
  expect((await page.request.get("/missing.png")).status()).toBe(404)
})

test("seller screens and their errors are in Spanish (LOCALE-4)", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list()
  const item = await workspace.item("Mesa", {}, list.id)
  const customer = await workspace.customer()
  await workspace.sale({ item_id: item.id, customer_id: customer.id, state: "refunded" })

  for (const path of [
    "",
    `/items?q=${workspace.tag}`,
    "/items/new",
    "/lists",
    `/lists/${list.id}`,
    "/customers",
    "/categories",
    "/tags",
  ]) {
    await page.goto("/es/admin" + path)
    await expectNoEnglish(page, workspace.tag)
  }
  await page.goto("/es/admin/sales")
  await expect(page.getByRole("row", { name: item.name })).toContainText("Reembolsado")
  await expectNoEnglish(page, workspace.tag)

  await page.goto("/es/admin/customers/new")
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(page.getByText("El nombre es obligatorio.")).toBeVisible()

  await importCsv(page, "es", ["name,price,currency", "Silla,5,EUR"])
  await expect(page.getByText("La moneda debe ser USD o CRC.")).toBeVisible()
})

test("a failed sale update explains itself in Spanish (LOCALE-4, SALES-10)", async ({
  sellerPage: page,
  workspace,
}) => {
  const item = await workspace.item("Mesa")
  const customer = await workspace.customer()
  const sale = await workspace.sale({ item_id: item.id, customer_id: customer.id, state: "sold" })

  await page.goto("/es/admin")
  const row = page.getByRole("listitem").filter({ hasText: item.name })
  await expect(row).toBeVisible()
  await admin.from("customer_items").delete().eq("id", sale.id).throwOnError()
  await row.getByRole("button", { name: "Marcar pagado" }).click()
  await expect(page.getByText(/Este registro cambió/)).toBeVisible()
})

/** Words from the English interface that no Spanish screen should show. */
async function expectNoEnglish(page: Page, tag: string) {
  await expect(page.locator("main h1, main form").first()).toBeVisible()
  // Demo data and other tests' rows are written in English.
  const text = await page.evaluate((tag) => {
    const rows = document.querySelectorAll<HTMLElement>("tbody tr, main li, main .divide-y > *")
    return Array.from(rows)
      .map((row) => row.innerText)
      .filter((row) => row && !row.includes(tag))
      .reduce((rest, row) => rest.replace(row, ""), document.body.innerText)
  }, tag)
  expect(text).not.toMatch(
    /\b(Requested|Sold|Cancelled|Delete|Cancel|Showing|Previous|Next|Item|items|records|Public|Private|Search|Details|Visibility|View|More|Price|all|good)\b/,
  )
}

test("on a narrow phone, long Spanish names don't make a page scroll sideways", async ({
  sellerPage: page,
  workspace,
}) => {
  const list = await workspace.list()
  const item = await workspace.item(
    "Lamp",
    {
      name: `Cafetera espresso de acero inoxidable con molinillo integrado ${workspace.tag}`,
      condition: "needs_repair",
      price: 1_185_000,
      currency: "CRC",
    },
    list.id,
  )
  const customer = await workspace.customer()
  await workspace.sale({ item_id: item.id, customer_id: customer.id })
  // A paid sale puts the collection's name on the dashboard too.
  const sold = await workspace.item("Desk", { price: 1_185_000, currency: "CRC" }, list.id)
  await workspace.sale({ item_id: sold.id, state: "sold", payment_status: "paid" })

  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of [
    "",
    `/l/${list.slug}`,
    `/i/${item.slug}`,
    "/admin",
    "/admin/items",
    "/admin/sales",
    "/admin/customers",
    "/admin/lists",
    "/admin/items/new",
  ]) {
    await page.goto(`/es${path}`)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
