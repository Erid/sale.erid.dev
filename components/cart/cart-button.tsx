"use client"

import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useCartStore } from "@/lib/cart/store"
import { useTranslations } from "next-intl"

interface CartButtonProps {
  onClick: () => void
}

export function CartButton({ onClick }: CartButtonProps) {
  const count = useCartStore((s) => s.entries.length)
  const t = useTranslations("nav")

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      className="relative h-8 w-8 rounded-full"
      aria-label={t("cart")}
    >
      <ShoppingBag className="size-4" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground leading-none shadow-soft">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Button>
  )
}
