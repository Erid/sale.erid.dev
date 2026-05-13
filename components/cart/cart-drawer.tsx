"use client";

import { useState, useEffect, useCallback } from "react";
import { Trash2, MessageCircle, Loader2, ShoppingCart } from "lucide-react";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/cart/store";
import { createClient } from "@/lib/supabase/client";
import { getImagePublicUrl } from "@/lib/catalog/image";
import { Price } from "@/components/catalog/price";
import { requestWhatsAppCheckout } from "@/lib/cart/checkout";
import type { Currency } from "@/lib/catalog/types";
import type { WhatsAppUnavailableItem } from "@/app/api/whatsapp/route";

interface LiveItem {
  id: string;
  name: string;
  price: number;
  currency: Currency;
  availability_status: "available" | "requested" | "sold";
  slug: string;
  primaryImage?: { storage_path: string; width: number; height: number };
}

interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const { entries, remove, clear } = useCartStore();

  const [liveItems, setLiveItems] = useState<Map<string, LiveItem>>(new Map());
  const [loadingItems, setLoadingItems] = useState(false);
  const [sending, setSending] = useState(false);
  const [reviewDialog, setReviewDialog] = useState<{
    url: string;
    unavailable: WhatsAppUnavailableItem[];
  } | null>(null);

  const fetchLiveItems = useCallback(async () => {
    if (entries.length === 0) return;
    setLoadingItems(true);
    try {
      const supabase = createClient();
      const itemIds = entries.map((e) => e.itemId);
      const { data: items } = await supabase
        .from("items")
        .select("id, name, price, currency, availability_status, slug")
        .in("id", itemIds);

      const itemMap = new Map<string, LiveItem>();
      for (const item of items ?? []) {
        itemMap.set(item.id, item as LiveItem);
      }

      // Fetch primary images
      const { data: images } = await supabase
        .from("item_images")
        .select("item_id, storage_path, width, height")
        .in("item_id", itemIds)
        .eq("is_primary", true);

      for (const img of images ?? []) {
        const existing = itemMap.get(img.item_id);
        if (existing) {
          existing.primaryImage = {
            storage_path: img.storage_path,
            width: img.width,
            height: img.height,
          };
        }
      }

      setLiveItems(itemMap);
    } finally {
      setLoadingItems(false);
    }
  }, [entries]);

  useEffect(() => {
    if (open) {
      fetchLiveItems();
    }
  }, [open, fetchLiveItems]);

  const unavailableCount = entries.filter((e) => {
    const live = liveItems.get(e.itemId);
    return live && live.availability_status !== "available";
  }).length;

  const availableEntries = entries.filter((e) => {
    const live = liveItems.get(e.itemId);
    return !live || live.availability_status === "available";
  });

  const total = availableEntries.reduce((acc, e) => {
    const live = liveItems.get(e.itemId);
    if (!live) return acc;
    const key = live.currency;
    acc.set(key, (acc.get(key) ?? 0) + live.price);
    return acc;
  }, new Map<string, number>());

  const listSlug = entries[0]?.listSlug ?? null;

  async function handleCheckout() {
    if (!listSlug || entries.length === 0) return;
    setSending(true);
    try {
      const result = await requestWhatsAppCheckout({
        listSlug,
        itemIds: entries.map((e) => e.itemId),
        locale,
      });

      if (result.status === "ready") {
        window.open(result.url, "_blank", "noopener,noreferrer");
        toast.success(t("requestSent"));
        onOpenChange(false);
      } else if (result.status === "review") {
        setReviewDialog({ url: result.url, unavailable: result.unavailable });
      } else if (result.status === "all_unavailable") {
        toast.error(t("noAvailableItems"));
      } else {
        toast.error(t("itemUnavailableWarning"));
      }
    } finally {
      setSending(false);
    }
  }

  function handleReviewConfirm() {
    if (!reviewDialog) return;
    for (const item of reviewDialog.unavailable) {
      remove(item.id);
    }
    window.open(reviewDialog.url, "_blank", "noopener,noreferrer");
    toast.success(t("requestSent"));
    setReviewDialog(null);
    onOpenChange(false);
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="flex flex-col w-full sm:max-w-md">
          {/* Drag handle — visual affordance on mobile */}
          <div className="mx-auto mt-1 mb-2 h-1 w-10 rounded-full bg-muted-foreground/20 sm:hidden" />
          <SheetHeader className="border-b pb-3">
            <SheetTitle className="flex items-center gap-2">
              <ShoppingCart className="size-4" />
              {t("title")}
              {entries.length > 0 && (
                <span className="ml-auto text-xs text-muted-foreground font-normal">
                  {entries.length} {entries.length === 1 ? "item" : "items"}
                </span>
              )}
            </SheetTitle>
          </SheetHeader>

          {/* Items list */}
          <div className="flex-1 overflow-y-auto py-2">
            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 py-12 text-center text-muted-foreground">
                <ShoppingCart className="size-10 opacity-30" />
                <p className="text-sm">{t("empty")}</p>
              </div>
            ) : loadingItems && liveItems.size === 0 ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <ul className="space-y-1 px-1">
                {entries.map((entry) => {
                  const live = liveItems.get(entry.itemId);
                  const isUnavailable =
                    live && live.availability_status !== "available";
                  return (
                    <li
                      key={entry.itemId}
                      className={`flex items-center gap-3 rounded-lg p-2 ${isUnavailable ? "opacity-50" : "hover:bg-muted/50"}`}
                    >
                      {/* Thumbnail */}
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-muted">
                        {live?.primaryImage ? (
                          <Image
                            src={getImagePublicUrl(
                              live.primaryImage.storage_path,
                            )}
                            alt={live.name}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="size-full bg-muted" />
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium">
                          {live?.name ?? entry.itemId}
                        </p>
                        {live && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Price
                              amount={live.price}
                              currency={live.currency as Currency}
                              className="text-sm"
                            />
                            {isUnavailable && (
                              <span className="text-xs text-destructive">
                                {live.availability_status === "sold"
                                  ? t("soldSuffix")
                                  : t("requestedSuffix")}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Remove */}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 sm:h-8 sm:w-8 shrink-0"
                        onClick={() => remove(entry.itemId)}
                        aria-label="Remove"
                      >
                        <Trash2 className="size-4 text-muted-foreground" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          {entries.length > 0 && (
            <SheetFooter className="border-t pt-3 gap-2">
              {unavailableCount > 0 && (
                <p className="text-xs text-destructive text-center px-1">
                  {t("itemUnavailableWarning")}
                </p>
              )}

              {/* Totals */}
              {total.size > 0 && (
                <div className="flex justify-between items-center text-sm px-1">
                  <span className="text-muted-foreground">{t("total")}</span>
                  <div className="text-right space-y-0.5">
                    {[...total.entries()].map(([currency, amount]) => (
                      <Price
                        key={currency}
                        amount={amount}
                        currency={currency as Currency}
                        className="font-semibold"
                      />
                    ))}
                  </div>
                </div>
              )}

              <Button
                className="w-full"
                size="lg"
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
                    <MessageCircle className="mr-2 size-4" />
                    {t("checkout")}
                  </>
                )}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground"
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
            <DialogTitle>{t("itemUnavailableWarning")}</DialogTitle>
            <DialogDescription>
              {t("itemsUnavailable")}
              <ul className="mt-2 space-y-1">
                {reviewDialog?.unavailable.map((item) => (
                  <li key={item.id} className="text-sm">
                    • {item.name ?? item.id}{" "}
                    <span className="text-destructive">
                      ({item.reason})
                    </span>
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
  );
}
