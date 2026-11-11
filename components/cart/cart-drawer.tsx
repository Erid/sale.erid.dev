"use client"

import { useState, useEffect, useCallback } from "react"
import { Trash2, MessageCircle, Loader2, ShoppingBag } from "lucide-react"
import Image from "next/image"
import { useTranslations, useLocale } from "next-intl"
import { toast } from "sonner"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useCartStore } from "@/lib/cart/store"
import { createClient } from "@/lib/supabase/client"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { Price } from "@/components/catalog/price"
import { requestWhatsAppCheckout } from "@/lib/cart/checkout"
import type { Currency } from "@/lib/catalog/types"
import type { WhatsAppUnavailableItem } from "@/app/api/whatsapp/route"

interface LiveItem {
  id: string
  name: string
  price: number
  currency: Currency
  availability_status: "available" | "requested" | "sold"
  slug: string
  primaryImage?: { storage_path: string; width: number; height: number }
}

interface CartDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  const t = useTranslations("cart")
  const locale = useLocale()
  const { entries, remove, clear } = useCartStore()

  const [liveItems, setLiveItems] = useState<Map<string, LiveItem>>(new Map())
  const [sending, setSending] = useState(false)
  const [reviewDialog, setReviewDialog] = useState<{
    url: string
    unavailable: WhatsAppUnavailableItem[]
  } | null>(null)

  const fetchLiveItems = useCallback(async () => {
    if (entries.length === 0) return
    const supabase = createClient()
    const itemIds = entries.map((e) => e.itemId)
    const { data: items } = await supabase
      .from("items")
      .select("id, name, price, currency, availability_status, slug")
      .in("id", itemIds)

    const itemMap = new Map<string, LiveItem>()
    for (const item of items ?? []) {
      itemMap.set(item.id, item as LiveItem)
    }

    const { data: images } = await supabase
      .from("item_images")
      .select("item_id, storage_path, width, height")
      .in("item_id", itemIds)
      .eq("is_primary", true)

    for (const img of images ?? []) {
      const existing = itemMap.get(img.item_id)
      if (existing) {
        existing.primaryImage = {
          storage_path: img.storage_path,
          width: img.width,
          height: img.height,
        }
      }
    }

    setLiveItems(itemMap)
  }, [entries])

  useEffect(() => {
    if (open) {
      // fetchLiveItems is async; every setState it makes happens after an
      // `await`, in a microtask — not synchronously within this effect body.
      // The lint rule can't see through the extracted callback, hence the
      // disable (see https://react.dev/learn/you-might-not-need-an-effect).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchLiveItems()
    }
  }, [open, fetchLiveItems])

  // Derived rather than tracked via its own state — avoids a synchronous
  // setState-before-await in the effect above (react-hooks/set-state-in-effect).
  const loadingItems = entries.length > 0 && liveItems.size === 0

  const unavailableCount = entries.filter((e) => {
    const live = liveItems.get(e.itemId)
    return live && live.availability_status !== "available"
  }).length

  const availableEntries = entries.filter((e) => {
    const live = liveItems.get(e.itemId)
    return !live || live.availability_status === "available"
  })

  const total = availableEntries.reduce((acc, e) => {
    const live = liveItems.get(e.itemId)
    if (!live) return acc
    const key = live.currency
    acc.set(key, (acc.get(key) ?? 0) + live.price)
    return acc
  }, new Map<string, number>())

  const listSlug = entries[0]?.listSlug ?? null

  async function handleCheckout() {
    if (!listSlug || entries.length === 0) return
    setSending(true)
    try {
      const result = await requestWhatsAppCheckout({
        listSlug,
        itemIds: entries.map((e) => e.itemId),
        locale,
      })

      if (result.status === "ready") {
        window.open(result.url, "_blank", "noopener,noreferrer")
        toast.success(t("requestSent"))
        onOpenChange(false)
      } else if (result.status === "review") {
        setReviewDialog({ url: result.url, unavailable: result.unavailable })
      } else if (result.status === "all_unavailable") {
        toast.error(t("noAvailableItems"))
      } else {
        toast.error(t("itemUnavailableWarning"))
      }
    } finally {
      setSending(false)
    }
  }

  function handleReviewConfirm() {
    if (!reviewDialog) return
    for (const item of reviewDialog.unavailable) {
      remove(item.id)
    }
    window.open(reviewDialog.url, "_blank", "noopener,noreferrer")
    toast.success(t("requestSent"))
    setReviewDialog(null)
    onOpenChange(false)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="flex flex-col w-full sm:max-w-md bg-card">
          {/* Drag handle — mobile affordance */}
          <div className="mx-auto mt-1 mb-2 h-1 w-10 rounded-full bg-muted-foreground/20 sm:hidden" />

          <SheetHeader className="border-b border-border/40 pb-4">
            <SheetTitle className="flex items-center gap-2 font-serif text-lg">
              <ShoppingBag className="size-5 text-primary" />
              {t("title")}
              {entries.length > 0 && (
                <Badge variant="terracotta" className="ml-auto h-auto px-2 py-0.5 text-xs font-semibold">
                  {entries.length}
                </Badge>
              )}
            </SheetTitle>
          </SheetHeader>

          {/* Items list */}
          <div className="flex-1 overflow-y-auto py-3">
            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 py-16 text-center text-muted-foreground">
                <div className="rounded-full bg-muted/60 p-5 ring-1 ring-border/50">
                  <ShoppingBag className="size-8 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-medium">{t("empty")}</p>
              </div>
            ) : loadingItems && liveItems.size === 0 ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <ul className="space-y-1 px-1">
                {entries.map((entry) => {
                  const live = liveItems.get(entry.itemId)
                  const isUnavailable =
                    live && live.availability_status !== "available"
                  return (
                    <li
                      key={entry.itemId}
                      className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors ${
                        isUnavailable
                          ? "opacity-50"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      {/* Thumbnail */}
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-muted ring-1 ring-border/40">
                        {live?.primaryImage ? (
                          <Image
                            src={getImagePublicUrl(live.primaryImage.storage_path)}
                            alt={live.name}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="size-full bg-muted flex items-center justify-center">
                            <ShoppingBag className="size-5 text-muted-foreground/30" />
                          </div>
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-serif font-medium text-foreground leading-snug">
                          {live?.name ?? entry.itemId}
                        </p>
                        {live && (
                          <div className="flex items-center gap-1.5 mt-1">
                            <Price
                              amount={live.price}
                              currency={live.currency as Currency}
                              className="text-sm font-semibold text-primary"
                            />
                            {isUnavailable && (
                              <Badge
                                variant={live.availability_status === "sold" ? "stone" : "amber"}
                                className="text-[10px] h-auto px-1.5 py-0.5"
                              >
                                {live.availability_status === "sold"
                                  ? t("soldSuffix")
                                  : t("requestedSuffix")}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Remove */}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/8 transition-colors"
                        onClick={() => remove(entry.itemId)}
                        aria-label="Remove"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          {entries.length > 0 && (
            <SheetFooter className="border-t border-border/40 pt-4 gap-3 flex-col">
              {/* Unavailability warning */}
              {unavailableCount > 0 && (
                <p className="text-xs text-amber-warm-fg bg-amber-warm/30 rounded-xl px-3 py-2 text-center">
                  {t("itemUnavailableWarning")}
                </p>
              )}

              {/* Totals card */}
              {total.size > 0 && (
                <div className="flex justify-between items-center bg-muted/50 rounded-xl px-4 py-3 text-sm">
                  <span className="text-muted-foreground font-medium">{t("total")}</span>
                  <div className="text-right space-y-0.5">
                    {[...total.entries()].map(([currency, amount]) => (
                      <Price
                        key={currency}
                        amount={amount}
                        currency={currency as Currency}
                        className="font-bold text-foreground"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Checkout CTA */}
              <Button
                variant="pill"
                size="xl"
                className="w-full"
                disabled={sending || availableEntries.length === 0}
                onClick={handleCheckout}
              >
                {sending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    {t("sending")}
                  </>
                ) : (
                  <>
                    <MessageCircle className="mr-2 size-5 text-[#25D366]" />
                    {t("checkout")}
                  </>
                )}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground hover:text-foreground"
                onClick={() => clear()}
              >
                {t("clearCart")}
              </Button>
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>

      {/* Unavailable items review dialog */}
      <Dialog
        open={reviewDialog !== null}
        onOpenChange={(open) => !open && setReviewDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">{t("itemUnavailableWarning")}</DialogTitle>
            <DialogDescription>
              {t("itemsUnavailable")}
              <ul className="mt-2 space-y-1">
                {reviewDialog?.unavailable.map((item) => (
                  <li key={item.id} className="text-sm">
                    • {item.name ?? item.id}{" "}
                    <span className="text-destructive">({item.reason})</span>
                  </li>
                ))}
              </ul>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialog(null)}>
              {t("continueShopping")}
            </Button>
            <Button onClick={handleReviewConfirm}>
              {t("removeUnavailableAndContinue")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
