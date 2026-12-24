import { expect, test } from "vitest"
import { buildChatUrl, totalByCurrency } from "./message"

const lamp = { name: "Lamp & shade", price: 20, currency: "USD" as const }
const desk = { name: "Desk", price: 45000, currency: "CRC" as const }
const rug = { name: "Rug", price: 12.5, currency: "USD" as const }

test("the link opens a chat with the seller and a draft in the buyer's language (CART-7)", () => {
  const url = new URL(buildChatUrl({ phone: "+506 8888-0000", locale: "en", items: [lamp, desk] }))
  expect(url.origin + url.pathname).toBe("https://wa.me/50688880000")
  const text = url.searchParams.get("text")!
  expect(text).toMatch(/^Hi! I'm interested/)
  expect(text).toContain("• Lamp & shade — $20\n• Desk — ₡45")
  expect(text).toContain("Total: $20\nTotal: ₡45")

  const spanish = buildChatUrl({ phone: "+50688880000", locale: "es", items: [lamp] })
  expect(new URL(spanish).searchParams.get("text")).toMatch(/^¡Hola!/)
})

test("one item needs no total (CART-7)", () => {
  const url = buildChatUrl({ phone: "+50688880000", locale: "en", items: [lamp] })
  expect(new URL(url).searchParams.get("text")).not.toContain("Total")
})

test("each currency has its own total (CART-6)", () => {
  expect(totalByCurrency([lamp, desk, rug])).toEqual([
    ["USD", 32.5],
    ["CRC", 45000],
  ])
})
