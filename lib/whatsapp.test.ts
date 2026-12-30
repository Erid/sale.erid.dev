import { expect, test } from "vitest"
import { whatsappUrl } from "./whatsapp"

test("the link has only the digits of the number", () => {
  expect(whatsappUrl("+506 8888-0000")).toBe("https://wa.me/50688880000")
})

test("a draft keeps its line breaks and symbols", () => {
  const url = new URL(whatsappUrl("+50688880000", "Hi!\nLamp & shade: ₡45?"))
  expect(url.pathname).toBe("/50688880000")
  expect(url.searchParams.get("text")).toBe("Hi!\nLamp & shade: ₡45?")
})
