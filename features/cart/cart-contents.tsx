"use client"

import { useEffect, useEffectEvent, useState } from "react"
import { Loader2, MessageCircle, ShoppingBag } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Price } from "@/components/price"
import { Button } from "@/components/ui/button"
import { SheetFooter } from "@/components/ui/sheet"
import { pickLocalized } from "@/i18n/localized"
import { CartLine } from "./cart-line"
import { totalByCurrency } from "./message"
import type { CartItem, Checkout } from "./queries"
import { loadCartItems, openChat, requestCheckout } from "./requests"
import { useCart } from "./store"

interface CartContentsProps {
  /** Called once the chat has opened. */
  onDone: () => void
}

/** Shown only while the drawer is open, so opening it reads prices and availability afresh. */
export function CartContents({ onDone }: CartContentsProps) {
  const t = useTranslations("cart")
  const locale = useLocale()
  const { entries, remove, clear } = useCart()
  const [items, setItems] = useState<CartItem[] | "loading" | "failed">("loading")
  const [isSending, setIsSending] = useState(false)
  /** A checkout that had to leave items out, waiting for the buyer's answer. */
  const [review, setReview] = useState<Checkout | null>(null)

  const load = useEffectEvent(loadItems)
  useEffect(() => void load(), [])

  if (entries.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground">
        <div className="rounded-full bg-muted/60 p-5 ring-1 ring-border/50">
          <ShoppingBag className="size-8 text-muted-foreground/40" />
        </div>
        <p className="text-sm font-medium">{t("empty")}</p>
      </div>
    )
  }

  const selection = {
    listSlug: entries[0].listSlug,
    itemIds: entries.map(({ itemId }) => itemId),
  }
  const shown = Array.isArray(items)
    ? items.filter(({ id }) => selection.itemIds.includes(id))
    : null
  const available = shown?.flatMap(({ details }) =>
    details?.availability_status === "available" ? [details] : [],
  )

  async function loadItems() {
    if (entries.length === 0) return
    setItems((await loadCartItems(selection)) ?? "failed")
  }

  async function send() {
    setIsSending(true)
    const checkout = await requestCheckout("whatsapp", { ...selection, locale })
    setIsSending(false)

    if (!checkout) {
      toast.error(t("sendFailed", { app: "WhatsApp" }))
    } else if (checkout === "limited") {
      toast.error(t("tooManyRequests"))
    } else if (!checkout.url) {
      toast.error(t("noAvailableItems"))
      await loadItems()
    } else if (checkout.unavailable.length > 0) {
      setReview(checkout)
    } else {
      finish(checkout.url)
    }
  }

  function finish(url: string) {
    openChat(url)
    toast.success(t("requestSent", { app: "WhatsApp" }))
    onDone()
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        {items === "loading" && (
          <Loader2 className="mx-auto mt-12 size-5 animate-spin text-muted-foreground" />
        )}
        {items === "failed" && (
          <div className="mt-12 space-y-3 px-4 text-center">
            <p className="text-muted-foreground">{t("loadFailed")}</p>
            <Button
              variant="outline"
              onClick={() => {
                setItems("loading")
                void loadItems()
              }}
            >
              {t("tryAgain")}
            </Button>
          </div>
        )}
        <ul className="space-y-1 px-1">
          {shown?.map((item) => (
            <CartLine key={item.id} item={item} onRemove={() => remove(item.id)} />
          ))}
        </ul>
      </div>

      <SheetFooter className="border-t border-border gap-3">
        {shown && available && available.length < shown.length && (
          <p className="text-xs text-amber-warm-fg bg-amber-warm/30 rounded-xl px-3 py-2 text-center">
            {t("itemUnavailableWarning")}
          </p>
        )}
        {available && available.length > 0 && (
          <div className="flex justify-between items-center bg-muted/50 rounded-xl px-4 py-3">
            <span className="text-muted-foreground font-medium">{t("total")}</span>
            <div className="flex flex-col items-end">
              {totalByCurrency(available).map(([currency, amount]) => (
                <Price
                  key={currency}
                  amount={amount}
                  currency={currency}
                  className="font-bold text-foreground"
                />
              ))}
            </div>
          </div>
        )}
        <Button
          size="xl"
          className="w-full"
          disabled={isSending || available?.length === 0}
          onClick={send}
        >
          {isSending ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <MessageCircle className="mr-2 size-5 text-channel-wa" />
          )}
          {isSending ? t("sending") : t("checkout")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-muted-foreground hover:text-foreground"
          onClick={clear}
        >
          {t("clearCart")}
        </Button>
      </SheetFooter>

      <ConfirmDialog
        open={review !== null}
        title={t("itemUnavailableWarning")}
        description={t("itemsUnavailable")}
        confirmLabel={t("removeUnavailableAndContinue")}
        cancelLabel={t("continueShopping")}
        onConfirm={() => {
          if (!review?.url) return
          remove(...review.unavailable.map(({ id }) => id))
          finish(review.url)
        }}
        onClose={() => {
          setReview(null)
          void loadItems()
        }}
      >
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {review?.unavailable.map(({ id, details }) => (
            <li key={id}>
              {details
                ? `${pickLocalized(details, locale)} (${t(`state.${details.availability_status}`)})`
                : t("gone")}
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </>
  )
}
