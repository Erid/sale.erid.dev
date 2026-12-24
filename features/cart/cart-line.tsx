import Image from "next/image"
import { ShoppingBag, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { ItemStatusBadge } from "@/components/item-status-badge"
import { Price } from "@/components/price"
import { Button } from "@/components/ui/button"
import { pickLocalized, type AppLocale } from "@/lib/i18n/localized"
import { getImagePublicUrl } from "@/lib/photos"
import { cn } from "@/lib/utils"
import type { CartItem } from "./queries"

interface CartLineProps {
  item: CartItem
  onRemove: () => void
}

export function CartLine({ item: { details }, onRemove }: CartLineProps) {
  const t = useTranslations("cart")
  const locale = useLocale() as AppLocale
  const isAvailable = details?.availability_status === "available"

  return (
    <li className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-muted/50 transition-colors">
      <div
        className={cn(
          "relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted ring-1 ring-border/40",
          !isAvailable && "opacity-50",
        )}
      >
        {details?.photo ? (
          <Image
            src={getImagePublicUrl(details.photo.storage_path)}
            alt=""
            fill
            sizes="64px"
            className="object-cover"
          />
        ) : (
          <ShoppingBag className="size-5 text-muted-foreground/30" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        {details ? (
          <>
            <p className="truncate font-serif font-medium text-foreground leading-snug">
              {pickLocalized(details, locale)}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <Price
                amount={details.price}
                currency={details.currency}
                className="font-semibold text-primary"
              />
              {!isAvailable && <ItemStatusBadge status={details.availability_status} />}
            </div>
          </>
        ) : (
          <p className="text-muted-foreground">{t("gone")}</p>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon-sm"
        className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/8"
        onClick={onRemove}
        aria-label={t("remove")}
      >
        <Trash2 className="size-3.5" />
      </Button>
    </li>
  )
}
