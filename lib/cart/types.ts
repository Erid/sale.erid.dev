export interface CartEntry {
  itemId: string;
  listSlug: string;
  addedAt: number;
}

export type AddResult =
  | { ok: true }
  | { ok: false; reason: "already-in-cart" | "different-list" };
