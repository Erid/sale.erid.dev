"use client"

import Image from "next/image"
import { ImageIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { ConditionBadge } from "@/components/condition-badge"
import { ItemStatusBadge } from "@/components/item-status-badge"
import { Price } from "@/components/price"
import { Link } from "@/i18n/navigation"
import { pickLocalized, type AppLocale } from "@/lib/i18n/localized"
import { getImagePublicUrl, mainPhoto } from "@/lib/photos"
import { cn } from "@/lib/utils"
import type { CatalogItem } from "./queries"

export function ItemCard({ item }: { item: CatalogItem }) {
  const locale = useLocale() as AppLocale
  const name = pickLocalized(item, locale)
  const photo = mainPhoto(item.images)
  const isSold = item.availability_status === "sold"
  const isAvailable = item.availability_status === "available"

  return (
    <Link
      href={`/i/${item.slug}`}
      className={cn(
        "group block overflow-hidden rounded-2xl bg-card",
        "shadow-card transition-all duration-300 hover:shadow-lift hover:-translate-y-1",
        !isAvailable && "opacity-85",
      )}
    >
      <div className="relative w-full overflow-hidden bg-muted">
        {photo ? (
          <Image
            src={getImagePublicUrl(photo.storage_path)}
            alt={photo.alt_text ?? name}
            width={photo.width}
            height={photo.height}
            className={cn(
              "w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.04]",
              isSold && "grayscale",
            )}
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, (max-width: 1440px) 25vw, 20vw"
          />
        ) : (
          <div className="aspect-4/3 flex items-center justify-center">
            <ImageIcon className="h-8 w-8 text-muted-foreground/30" aria-hidden />
          </div>
        )}
        {isSold && <SoldRibbon />}
        {!isAvailable && (
          <div className="absolute bottom-2.5 left-2.5">
            <ItemStatusBadge status={item.availability_status} />
          </div>
        )}
        {isAvailable && photo && (
          <div className="absolute bottom-2.5 left-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <ConditionBadge condition={item.condition} />
          </div>
        )}
      </div>

      <div className="px-3.5 py-3 space-y-1">
        <h3 className="font-serif font-medium text-sm leading-snug line-clamp-2 text-foreground">
          {name}
        </h3>
        <div className="flex items-center justify-between gap-2">
          <Price
            amount={item.price}
            currency={item.currency}
            className="font-bold text-sm text-primary"
          />
          {!photo && <ConditionBadge condition={item.condition} />}
        </div>
      </div>
    </Link>
  )
}

/** Decoration; the status badge says the same to screen readers. */
function SoldRibbon() {
  const t = useTranslations("item.availability")
  return (
    <div
      aria-hidden
      className="absolute top-0 right-0 overflow-hidden w-20 h-20 pointer-events-none"
    >
      <div className="absolute top-3 right-[-18px] w-[90px] rotate-45 bg-stone-fg/80 text-center py-1 text-[9px] font-bold text-white uppercase tracking-wider">
        {t("sold")}
      </div>
    </div>
  )
}
