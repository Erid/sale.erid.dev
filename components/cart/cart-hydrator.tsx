"use client";

import { useEffect } from "react";
import { useCartStore } from "@/lib/cart/store";

export function CartHydrator() {
  useEffect(() => {
    useCartStore.persist.rehydrate();
  }, []);
  return null;
}
