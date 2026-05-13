"use client";

import { useState } from "react";
import { ShoppingCart, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useCartStore } from "@/lib/cart/store";

interface AddToCartButtonProps {
  itemId: string;
  listSlug: string;
  disabled?: boolean;
  size?: "default" | "sm" | "lg";
  className?: string;
}

export function AddToCartButton({
  itemId,
  listSlug,
  disabled,
  size = "lg",
  className,
}: AddToCartButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const t = useTranslations("item");
  const tc = useTranslations("cart");

  const { add, remove, has, clear } = useCartStore();
  const inCart = has(itemId);

  function handleClick() {
    if (inCart) {
      remove(itemId);
      toast(tc("removed"));
      return;
    }
    const result = add(itemId, listSlug);
    if (result.ok) {
      toast.success(tc("added"));
      return;
    }
    if (result.reason === "different-list") {
      setShowConfirm(true);
    }
  }

  function handleClearAndAdd() {
    clear();
    add(itemId, listSlug);
    toast.success(tc("added"));
    setShowConfirm(false);
  }

  return (
    <>
      <Button
        size={size}
        variant={inCart ? "secondary" : "default"}
        className={className ?? "w-full"}
        disabled={disabled}
        onClick={handleClick}
      >
        {inCart ? (
          <>
            <Check className="mr-2 h-4 w-4" />
            {t("removeFromCart")}
          </>
        ) : (
          <>
            <ShoppingCart className="mr-2 h-4 w-4" />
            {t("addToCart")}
          </>
        )}
      </Button>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{tc("confirmDifferentListTitle")}</DialogTitle>
            <DialogDescription>
              {tc("confirmDifferentList")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              {tc("continueShopping")}
            </Button>
            <Button onClick={handleClearAndAdd}>{tc("clearAndAdd")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
