"use client";

import { useState } from "react";
import { CartButton } from "@/components/cart/cart-button";
import { CartDrawer } from "@/components/cart/cart-drawer";

export function CartHeaderControls() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <CartButton onClick={() => setDrawerOpen(true)} />
      <CartDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </>
  );
}
