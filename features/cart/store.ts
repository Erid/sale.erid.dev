"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import { MAX_ITEMS } from "./schema"

interface CartEntry {
  itemId: string
  /** The collection the request goes to. Every entry in a cart has the same one. */
  listSlug: string
}

interface CartState {
  entries: CartEntry[]
  /** `listSlugs` are the public collections the item is in. */
  add: (itemId: string, listSlugs: string[]) => "added" | "different-collection" | "full"
  remove: (...itemIds: string[]) => void
  clear: () => void
}

const STORAGE_KEY = "sell-erid-cart-v1"

/** The cart lives in the buyer's browser. It holds only ids; the rest is read when it opens. */
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      entries: [],

      add: (itemId, listSlugs) => {
        const { entries } = get()
        if (entries.some((entry) => entry.itemId === itemId)) return "added"
        // One request goes to one seller's number, and that belongs to the collection.
        const listSlug = entries[0]?.listSlug ?? listSlugs[0]
        if (!listSlugs.includes(listSlug)) return "different-collection"
        if (entries.length >= MAX_ITEMS) return "full"
        set({ entries: [...entries, { itemId, listSlug }] })
        return "added"
      },

      remove: (...itemIds) =>
        set(({ entries }) => ({
          entries: entries.filter((entry) => !itemIds.includes(entry.itemId)),
        })),

      clear: () => set({ entries: [] }),
    }),
    {
      name: STORAGE_KEY,
      // The server can't know the cart, so the page starts with an empty one. See keepCartInSync.
      skipHydration: true,
    },
  ),
)

/** Loads the saved cart, and again when another tab changes it. Returns a function that stops. */
export function keepCartInSync() {
  const load = () => void useCart.persist.rehydrate()
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) load()
  }
  load()
  window.addEventListener("storage", onStorage)
  return () => window.removeEventListener("storage", onStorage)
}
