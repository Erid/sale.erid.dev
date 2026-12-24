import { expect, test } from "vitest"
import { mainPhoto } from "./photos"

test("the main photo is the seller's choice, or else the first one (ITEMS-14)", () => {
  const [first, second] = [
    { id: 1, is_primary: false },
    { id: 2, is_primary: true },
  ]
  expect(mainPhoto([first, second])).toBe(second)
  expect(mainPhoto([first])).toBe(first)
  expect(mainPhoto([])).toBeUndefined()
})
