"use client"

import { useEffect, useState } from "react"
import { ShoppingBag } from "lucide-react"
import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { CartContents } from "./cart-contents"
import { keepCartInSync, useCart } from "./store"

/** The header's cart: a button with the number of items, and the drawer it opens. */
export function CartButton() {
  const t = useTranslations("cart")
  const [open, setOpen] = useState(false)
  const count = useCart(({ entries }) => entries.length)

  useEffect(keepCartInSync, [])

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        className="relative h-8 w-8 rounded-full"
        aria-label={t("open", { count })}
      >
        <ShoppingBag className="size-4" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground leading-none shadow-soft">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full data-[side=right]:w-full sm:max-w-md bg-card">
          <SheetHeader className="border-b border-border/40">
            <SheetTitle className="flex items-center gap-2 font-serif text-lg">
              <ShoppingBag className="size-5 text-primary" />
              {t("title")}
              {count > 0 && (
                <Badge variant="terracotta" className="h-auto px-2 py-0.5 text-xs font-semibold">
                  {count}
                </Badge>
              )}
            </SheetTitle>
          </SheetHeader>
          <CartContents onDone={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  )
}
