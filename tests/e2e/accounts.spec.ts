import type { Page } from "@playwright/test"
import { expect, test } from "./support"

test("seller screens send a visitor to sign in (ACCOUNTS-3)", async ({ page, request }) => {
  for (const path of ["", "/items", "/customers/new", "/lists"]) {
    await page.goto("/es/admin" + path)
    await expect(page).toHaveURL(/\/es\/admin\/login$/)
  }
  const html = await (await request.get("/en/admin/login")).text()
  expect(html).toContain('content="noindex"')
})

test("a wrong password and a lost connection are different problems (ACCOUNTS-2)", async ({
  page,
  context,
}) => {
  await page.goto("/en/admin/login")
  await signIn(page, "nobody@example.com", "wrong-password")
  await expect(page.getByText("Invalid email or password.")).toBeVisible()

  await context.route("**/auth/v1/**", (route) => route.abort())
  await page.getByRole("button", { name: "Sign In" }).click()
  await expect(page.getByText("Couldn't reach the server. Please try again.")).toBeVisible()
})

test("a password never ends up in the address, even before the page is ready", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto("/en/admin/login")
  await signIn(page, "nobody@example.com", "secret-password")
  await page.waitForLoadState()
  expect(page.url()).not.toContain("secret")
  await context.close()
})

test(
  "signing out ends the session (ACCOUNTS-5)",
  { tag: "@smoke" },
  async ({ sellerPage: page }) => {
    await page.getByRole("button", { name: "Sign Out" }).click()
    await expect(page).toHaveURL(/\/en\/admin\/login$/)
    await page.goto("/en/admin/customers")
    await expect(page).toHaveURL(/\/en\/admin\/login$/)
  },
)

test("a sign-out that fails says so and stays signed in (ACCOUNTS-5)", async ({
  sellerPage: page,
}) => {
  await page.route("**/auth/v1/logout*", (route) => route.abort())
  await page.getByRole("button", { name: "Sign Out" }).click()
  await expect(page.getByText("Couldn't sign out. Please try again.")).toBeVisible()
  await expect(page.getByText("Signed out.")).toHaveCount(0)
  await expect(page).toHaveURL(/\/en\/admin$/)
})

test("signing out on one device leaves another signed in (ACCOUNTS-1, ACCOUNTS-5)", async ({
  sellerPage: page,
  seller,
  browser,
  baseURL,
}) => {
  const phone = await browser.newContext({ baseURL })
  const other = await phone.newPage()
  await other.goto("/en/admin/login")
  await signIn(other, seller.email, seller.password)
  await expect(other).toHaveURL(/\/en\/admin$/)

  await page.getByRole("button", { name: "Sign Out" }).click()
  await expect(page).toHaveURL(/login$/)
  await expireSession(other)
  await other.goto("/en/admin/customers")
  await expect(other.getByRole("heading", { name: "Customers" })).toBeVisible()
  await phone.close()
})

test("moving between screens after the session ended goes to sign-in (ACCOUNTS-3)", async ({
  sellerPage: page,
}) => {
  await expect(page.getByRole("link", { name: "Customers" }).first()).toBeVisible()
  await page.context().clearCookies()
  await page.getByRole("link", { name: "Customers" }).first().click()
  await expect(page).toHaveURL(/\/en\/admin\/login$/)
})

test("a session older than an hour is renewed without signing in (ACCOUNTS-4)", async ({
  sellerPage: page,
}) => {
  const before = await expireSession(page)
  await page.goto("/en/admin/customers")
  await expect(page.getByRole("heading", { name: "Customers" })).toBeVisible()
  const after = (await readSession(page)).session
  expect(after.expires_at).toBeGreaterThan(Date.now() / 1000)
  expect(after.refresh_token).not.toBe(before.refresh_token)
})

test("on a phone, every seller screen is reachable and marked (ACCOUNTS-7)", async ({
  sellerPage: page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/en/admin/items")
  await expect(page.getByRole("link", { name: "Items", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  )
  await expect(page.getByRole("link", { name: "Categories" })).toHaveCount(0)
  await page.getByRole("button", { name: "More" }).click()
  const menu = page.getByRole("dialog", { name: "Admin" })
  await menu.getByRole("link", { name: "Categories" }).click()
  await expect(page).toHaveURL(/\/admin\/categories$/)
  await expect(menu).toHaveCount(0)
})

test("seller pages don't show the shop's header, even before scripts run (ACCOUNTS-8)", async ({
  sellerPage,
  browser,
  baseURL,
}) => {
  const storageState = await sellerPage.context().storageState()
  const seller = await browser.newContext({ baseURL, storageState, javaScriptEnabled: false })
  const visitor = await browser.newContext({ baseURL, javaScriptEnabled: false })
  const [sellerScreen, visitorPage] = [await seller.newPage(), await visitor.newPage()]

  // Finding the cart here shows that its absence below means something.
  await visitorPage.goto("/en")
  await expect(cartButton(visitorPage)).toBeVisible()

  await visitorPage.goto("/en/admin/login")
  await expect(visitorPage.getByLabel("Password")).toBeVisible()
  await expect(cartButton(visitorPage)).toHaveCount(0)

  await sellerScreen.goto("/en/admin/items")
  await expect(sellerScreen.getByRole("link", { name: "Customers" }).first()).toBeVisible()
  await expect(cartButton(sellerScreen)).toHaveCount(0)

  await seller.close()
  await visitor.close()
})

test("unknown addresses under /admin are not found, without the shop's header (ACCOUNTS-8)", async ({
  sellerPage: page,
}) => {
  const response = await page.goto("/es/admin/no-existe")
  expect(response!.status()).toBe(404)
  await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible()
  await expect(page.getByRole("banner")).toHaveCount(0)
})

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Sign In" }).click()
}

/** Only the shop's header has one. */
function cartButton(page: Page) {
  return page.getByRole("button", { name: /^Cart/ })
}

/** Makes the saved session look an hour old, so the next request has to renew it. */
async function expireSession(page: Page) {
  const { session, name, cookie } = await readSession(page)
  const value =
    "base64-" + Buffer.from(JSON.stringify({ ...session, expires_at: 1 })).toString("base64url")
  await page.context().clearCookies({ name: new RegExp(`^${name}`) })
  const parts = value.match(/.{1,3180}/g)!
  await page.context().addCookies(
    parts.map((part, index) => ({
      ...cookie,
      name: parts.length > 1 ? `${name}.${index}` : name,
      value: part,
    })),
  )
  return session
}

/** Supabase splits a long session over numbered cookies. */
async function readSession(page: Page) {
  const cookies = (await page.context().cookies())
    .filter(({ name }) => name.includes("-auth-token"))
    .sort((a, b) => a.name.localeCompare(b.name))
  const value = cookies.map((cookie) => cookie.value).join("")
  const session = JSON.parse(Buffer.from(value.replace("base64-", ""), "base64url").toString())
  return { session, name: cookies[0].name.replace(/\.\d+$/, ""), cookie: cookies[0] }
}
