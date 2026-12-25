import { describe, expect, test } from "vitest"
import { csvRowSchema, itemSchema } from "./schema"

describe("a row of a CSV file", () => {
  test("empty cells take the defaults (ITEMS-4)", () => {
    const row = {
      name: "Lamp",
      price: "",
      currency: "",
      quantity: "",
      condition: "",
      image_url: "",
    }
    expect(csvRowSchema.parse(row)).toEqual({
      name: "Lamp",
      price: 0,
      currency: "USD",
      quantity: 1,
      condition: "good",
      image_url: "",
    })
  })

  test("text becomes numbers", () => {
    expect(csvRowSchema.parse({ name: "Lamp", price: "12.50", quantity: "3" })).toMatchObject({
      price: 12.5,
      quantity: 3,
    })
  })

  test.each([
    [{ name: "" }, "nameRequired"],
    [{ name: "Lamp", price: "cheap" }, "priceInvalid"],
    [{ name: "Lamp", price: "-1" }, "priceInvalid"],
    [{ name: "Lamp", quantity: "1.5" }, "quantityInvalid"],
    [{ name: "Lamp", currency: "EUR" }, "currencyInvalid"],
    [{ name: "Lamp", condition: "broken" }, "conditionInvalid"],
    [{ name: "Lamp", comparison_url: "example" }, "urlInvalid"],
    [{ name: "Lamp", comparison_url: "javascript:alert(1)" }, "urlInvalid"],
    [{ name: "Lamp", comparison_url: "data:text/html,hi" }, "urlInvalid"],
  ])("%j is refused with %s (ITEMS-5)", (row, message) => {
    expect(csvRowSchema.safeParse(row).error?.issues.map((issue) => issue.message)).toEqual([
      message,
    ])
  })
})

test("the comparison in the item form can be left empty, but not wrong", () => {
  const { comparison_price, comparison_url } = itemSchema.shape
  expect(comparison_price.parse("")).toBe("")
  expect(comparison_price.parse("30")).toBe(30)
  expect(comparison_price.safeParse("-1").success).toBe(false)
  expect(comparison_url.parse("")).toBe("")
  expect(comparison_url.safeParse("example").success).toBe(false)
})

test.each(["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,hi", "ftp://example.com"])(
  "the item form refuses %s as a comparison link",
  (url) => {
    const result = itemSchema.shape.comparison_url.safeParse(url)
    expect(result.error?.issues.map((issue) => issue.message)).toEqual(["urlInvalid"])
  },
)

test.each(["http://example.com/lamp", "https://example.com/lamp?color=red"])(
  "the item form and the import accept %s as a comparison link",
  (url) => {
    expect(itemSchema.shape.comparison_url.parse(url)).toBe(url)
    expect(csvRowSchema.parse({ name: "Lamp", comparison_url: url }).comparison_url).toBe(url)
  },
)
