import { beforeEach, expect, test, vi } from "vitest"

// The cart is saved in the browser, and Node has nowhere to save it.
vi.hoisted(() => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} })
})

import { MAX_ITEMS } from "./schema"
import { useCart } from "./store"

const cart = () => useCart.getState()

beforeEach(() => cart().clear())

test("the first item decides the collection, and others have to be in it (CART-3)", () => {
  expect(cart().add("lamp", ["house", "garage"])).toBe("added")
  expect(cart().add("desk", ["garage"])).toBe("different-collection")
  expect(cart().add("rug", ["garage", "house"])).toBe("added")
  expect(cart().entries).toEqual([
    { itemId: "lamp", listSlug: "house" },
    { itemId: "rug", listSlug: "house" },
  ])
})

test("adding an item twice keeps one", () => {
  cart().add("lamp", ["house"])
  expect(cart().add("lamp", ["house"])).toBe("added")
  expect(cart().entries).toHaveLength(1)
})

test("a full cart refuses more until something is removed", () => {
  for (let n = 0; n < MAX_ITEMS; n++) cart().add(`item-${n}`, ["house"])
  expect(cart().add("one-more", ["house"])).toBe("full")
  expect(cart().add("item-0", ["house"])).toBe("added")
  cart().remove("item-0", "item-1")
  expect(cart().add("one-more", ["house"])).toBe("added")
  expect(cart().entries).toHaveLength(MAX_ITEMS - 1)
})
