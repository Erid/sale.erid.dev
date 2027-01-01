"use client"

import { useState } from "react"
import { Check, ShoppingBag } from "lucide-react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { MAX_ITEMS } from "./schema"
import { useCart } from "./store"

interface AddToCartButtonProps {
  itemId: string
  /** The public collections the item is in. */
  listSlugs: string[]
  isAvailable: boolean
  className?: string
}

export function AddToCartButton({
  itemId,
  listSlugs,
  isAvailable,
  className,
}: AddToCartButtonProps) {
  const t = useTranslations("cart")
  const [isAsking, setIsAsking] = useState(false)
  const { entries, add, remove, clear } = useCart()
  const inCart = entries.some((entry) => entry.itemId === itemId)

  function addItem() {
    const result = add(itemId, listSlugs)
    if (result === "added") toast.success(t("added"))
    if (result === "full") toast.error(t("full", { max: MAX_ITEMS }))
    if (result === "different-collection") setIsAsking(true)
  }

  function removeItem() {
    remove(itemId)
    toast(t("removed"))
  }

  return (
    <>
      <Button
        size="xl"
        variant={inCart ? "outline" : "default"}
        className={className}
        disabled={!isAvailable && !inCart}
        onClick={inCart ? removeItem : addItem}
      >
        {inCart ? <Check /> : <ShoppingBag />}
        <span className="truncate">
          {inCart ? t("inCart") : isAvailable ? t("add") : t("unavailable")}
        </span>
      </Button>

      <ConfirmDialog
        open={isAsking}
        title={t("confirmDifferentListTitle")}
        description={t("confirmDifferentList")}
        confirmLabel={t("clearAndAdd")}
        cancelLabel={t("continueShopping")}
        onConfirm={() => {
          clear()
          addItem()
        }}
        onClose={() => setIsAsking(false)}
      />
    </>
  )
}
