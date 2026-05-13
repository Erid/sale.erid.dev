"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartEntry, AddResult } from "./types";

interface CartState {
  entries: CartEntry[];
  add: (itemId: string, listSlug: string) => AddResult;
  remove: (itemId: string) => void;
  clear: () => void;
  has: (itemId: string) => boolean;
  count: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      entries: [],

      add: (itemId, listSlug) => {
        const { entries } = get();

        if (entries.some((e) => e.itemId === itemId)) {
          return { ok: false, reason: "already-in-cart" };
        }

        const hasOtherList =
          entries.length > 0 && entries[0].listSlug !== listSlug;
        if (hasOtherList) {
          return { ok: false, reason: "different-list" };
        }

        set({
          entries: [...entries, { itemId, listSlug, addedAt: Date.now() }],
        });
        return { ok: true };
      },

      remove: (itemId) =>
        set((s) => ({ entries: s.entries.filter((e) => e.itemId !== itemId) })),

      clear: () => set({ entries: [] }),

      has: (itemId) => get().entries.some((e) => e.itemId === itemId),

      count: () => get().entries.length,
    }),
    {
      name: "sell-erid-cart-v1",
      skipHydration: true,
    },
  ),
);
