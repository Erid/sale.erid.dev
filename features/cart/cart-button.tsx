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
        onClick={() => setOpen(true)}
        className="ml-1 h-9.5 min-w-11 px-3.5"
        aria-label={t("open", { count })}
      >
        <ShoppingBag />
        <span className="hidden md:inline">{t("button")}</span>
        {count > 0 && (
          <span className="rounded-full bg-black/18 px-1.5 font-mono text-[11px] leading-normal tabular-nums">
            {count}
          </span>
        )}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full data-[side=right]:w-full sm:max-w-md bg-card">
          <SheetHeader className="border-b border-border">
            <SheetTitle className="flex items-center gap-2 text-lg">
              <ShoppingBag className="size-5 text-primary" />
              {t("title")}
              {count > 0 && (
                <Badge variant="primary" className="font-mono">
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
