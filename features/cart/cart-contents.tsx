"use client"

import { useEffect, useEffectEvent, useState } from "react"
import { CircleAlert, Loader2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Price } from "@/components/price"
import { Button } from "@/components/ui/button"
import { SheetFooter } from "@/components/ui/sheet"
import { CartCheckout } from "./cart-checkout"
import { CartLine } from "./cart-line"
import type { Channel } from "./channels"
import { draftText, totalByCurrency } from "./message"
import type { CartItem } from "./queries"
import { loadCartItems } from "./requests"
import { useCart } from "./store"

interface CartContentsProps {
  channels?: Channel[]
  /** Called once the chat has opened. */
  onDone: () => void
}

/** Shown only while the drawer is open, so opening it reads prices and availability afresh. */
export function CartContents({ channels, onDone }: CartContentsProps) {
  const t = useTranslations("cart")
  const locale = useLocale()
  const { entries, remove, clear } = useCart()
  const [items, setItems] = useState<CartItem[] | "loading" | "failed">("loading")
  const [isClearing, setIsClearing] = useState(false)

  const load = useEffectEvent(loadItems)
  useEffect(() => void load(), [])

  if (entries.length === 0) {
    return (
      <div className="m-auto max-w-72 p-6 text-center">
        <p className="text-[15px] font-bold">{t("empty")}</p>
        <p className="mt-1 text-[13px] text-muted-foreground">{t("emptyHint")}</p>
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

  return (
    <>
      <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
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
        {shown && available && available.length < shown.length && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-warm px-3 py-2.5 text-xs font-semibold text-amber-warm-fg">
            <CircleAlert className="mt-px size-4 shrink-0" />
            {t("itemUnavailableWarning")}
          </p>
        )}
        {shown && (
          <ul className="space-y-2.5">
            {shown.map((item) => (
              <CartLine key={item.id} item={item} onRemove={() => remove(item.id)} />
            ))}
          </ul>
        )}
        {available && available.length > 0 && (
          <section className="rounded-lg border border-dashed border-border-strong bg-background px-3 py-2.5">
            <h3 className="label-mono text-[10px]">{t("preview")}</h3>
            <p className="mt-1.5 text-xs leading-normal break-words whitespace-pre-wrap">
              {draftText(available, locale)}
            </p>
          </section>
        )}
      </div>

      <SheetFooter className="border-t border-border px-3.5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {available && available.length > 0 && (
          <div className="flex items-baseline justify-between rounded-lg bg-background px-3 py-2.5">
            <span className="text-[13px] font-bold text-muted-foreground">{t("total")}</span>
            <div className="flex flex-col items-end">
              {totalByCurrency(available).map(([currency, amount]) => (
                <Price
                  key={currency}
                  amount={amount}
                  currency={currency}
                  className="text-sm font-extrabold"
                />
              ))}
            </div>
          </div>
        )}
        <CartCheckout
          selection={selection}
          disabled={available?.length === 0}
          channels={channels}
          onOutdated={() => void loadItems()}
          onDone={onDone}
        />
        <p className="text-center text-[11px] text-balance text-muted-foreground">
          {t("draftNote")}
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => setIsClearing(true)}
        >
          {t("clearCart")}
        </Button>
      </SheetFooter>

      <ConfirmDialog
        open={isClearing}
        title={t("clear.title")}
        description={t("clear.description")}
        confirmLabel={t("clear.confirm")}
        cancelLabel={t("clear.cancel")}
        onConfirm={clear}
        onClose={() => setIsClearing(false)}
      />
    </>
  )
}
