import Image from "next/image"
import { ShoppingBag, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { ItemStatusBadge } from "@/components/item-status-badge"
import { Price } from "@/components/price"
import { Button } from "@/components/ui/button"
import { pickLocalized } from "@/i18n/localized"
import { getImagePublicUrl } from "@/lib/photos"
import { cn } from "@/lib/utils"
import type { CartItem } from "./queries"

interface CartLineProps {
  item: CartItem
  onRemove: () => void
}

export function CartLine({ item: { details }, onRemove }: CartLineProps) {
  const t = useTranslations("cart")
  const locale = useLocale()
  const isAvailable = details?.availability_status === "available"

  return (
    <li
      className={cn(
        "flex items-center gap-2.5 rounded-xl border border-border p-2.5",
        isAvailable ? "bg-background" : "bg-muted",
      )}
    >
      <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
        {details?.photo ? (
          <Image
            src={getImagePublicUrl(details.photo.storage_path)}
            alt=""
            fill
            sizes="48px"
            className={cn("object-cover", !isAvailable && "grayscale-85 opacity-75")}
          />
        ) : (
          <ShoppingBag className="size-4.5 text-muted-foreground/40" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        {details ? (
          <>
            <p
              className={cn(
                "line-clamp-2 text-[13px] leading-snug font-bold",
                !isAvailable && "text-muted-foreground",
              )}
            >
              {pickLocalized(details, locale)}
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <Price
                amount={details.price}
                currency={details.currency}
                className={cn(
                  "text-xs font-bold",
                  !isAvailable && "text-muted-foreground line-through",
                )}
              />
              {!isAvailable && <ItemStatusBadge status={details.availability_status} />}
            </div>
          </>
        ) : (
          <p className="text-[13px] text-muted-foreground">{t("gone")}</p>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0 text-muted-foreground hover:text-destructive"
        onClick={onRemove}
        aria-label={t("remove")}
      >
        <Trash2 />
      </Button>
    </li>
  )
}
