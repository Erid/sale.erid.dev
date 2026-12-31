import { expect, test } from "vitest"
import { draftText, totalByCurrency } from "./message"

const from = { name_en: null, collection_name: "Casa en Escazú" }
const lamp = {
  ...from,
  name: "Lámpara",
  name_en: "Lamp & shade",
  price: 20,
  currency: "USD" as const,
}
const desk = { ...from, name: "Escritorio", price: 45000, currency: "CRC" as const }
const rug = { ...from, name: "Alfombra", price: 12.5, currency: "USD" as const }

test("the draft names the collection and asks in the buyer's language (CART-7)", () => {
  expect(plain(draftText([lamp, desk], "en"))).toBe(
    `Hi! I'm interested in these items from Casa en Escazú:

• Lamp & shade — $20
• Escritorio — ₡45 000

Total: $20
Total: ₡45 000

Are these still available?`,
  )
  expect(plain(draftText([desk, lamp], "es"))).toMatch(
    /^¡Hola! Me interesan estos artículos de Casa en Escazú:\n\n• Escritorio .*\n• Lámpara /,
  )
})

test("one item is asked about in the singular and needs no total (CART-7, CART-10)", () => {
  expect(draftText([lamp], "en")).toBe(
    "Hi! I'm interested in this item from Casa en Escazú:\n\n• Lamp & shade — $20\n\nIs it still available?",
  )
  expect(draftText([lamp], "es")).toBe(
    "¡Hola! Me interesa este artículo de Casa en Escazú:\n\n• Lámpara — $20\n\n¿Todavía está disponible?",
  )
})

test("each currency has its own total (CART-6)", () => {
  expect(totalByCurrency([lamp, desk, rug])).toEqual([
    ["USD", 32.5],
    ["CRC", 45000],
  ])
})

/** Prices separate thousands with a space that doesn't break. */
function plain(text: string) {
  return text.replace(/[\u00a0\u202f]/g, " ")
}
