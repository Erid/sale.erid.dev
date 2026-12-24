import { expect, test } from "vitest"
import { pickDescription, pickLocalized } from "./localized"

test("English pages use the English text when there is some (LOCALE-5)", () => {
  const item = { name: "Lámpara", name_en: "Lamp", description: "Alta", description_en: "Tall" }
  expect([pickLocalized(item, "en"), pickDescription(item, "en")]).toEqual(["Lamp", "Tall"])
  expect([pickLocalized(item, "es"), pickDescription(item, "es")]).toEqual(["Lámpara", "Alta"])
})

test("a missing or empty English text falls back to Spanish (CATALOG-10, LOCALE-5, TAXONOMY-6)", () => {
  expect(pickLocalized({ name: "Lámpara", name_en: "" }, "en")).toBe("Lámpara")
  expect(pickDescription({ description: "Alta", description_en: null }, "en")).toBe("Alta")
  expect(pickDescription({ description: null, description_en: null }, "en")).toBeNull()
})
