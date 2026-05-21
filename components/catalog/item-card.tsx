"use client"

import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { useLocale } from "next-intl"
import { cn } from "@/lib/utils"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { pickLocalized } from "@/lib/i18n/localized"
import { Price } from "./price"
import { ConditionBadge } from "./condition-badge"
import { ItemStatusBadge } from "./item-status-badge"
import type { ItemWithDetails } from "@/lib/catalog/types"

interface ItemCardProps {
  item: ItemWithDetails
  className?: string
  style?: React.CSSProperties
}

export function ItemCard({ item, className, style }: ItemCardProps) {
  const locale = useLocale()
  const displayName = pickLocalized(item, locale as "en" | "es")
  const primaryImage =
    item.images.find((img) => img.is_primary) ?? item.images[0]

  const isSold = item.availability_status === "sold"
  const isRequested = item.availability_status === "requested"

  return (
    <Link href={`/i/${item.slug}`} locale={locale as "en" | "es"}>
      <div
        style={style}
        className={cn(
          "group relative overflow-hidden rounded-2xl bg-card border border-border/50",
          "transition-all duration-300 hover:shadow-xl hover:shadow-black/8 hover:-translate-y-1 cursor-pointer",
          (isSold || isRequested) && "opacity-80",
          className
        )}
      >
        {/* Image */}
        <div className="relative w-full overflow-hidden bg-muted">
          {primaryImage ? (
            <Image
              src={getImagePublicUrl(primaryImage.storage_path)}
              alt={primaryImage.alt_text ?? displayName}
              width={primaryImage.width}
              height={primaryImage.height}
              className={cn(
                "w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.03]",
                isSold && "grayscale"
              )}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="aspect-[4/3] bg-muted flex items-center justify-center">
              <span className="text-muted-foreground text-sm">No image</span>
            </div>
          )}

          {/* Status overlay badge */}
          {(isSold || isRequested) && (
            <div className="absolute top-2.5 left-2.5">
              <ItemStatusBadge status={item.availability_status} />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3.5 space-y-2">
          <h3 className="font-semibold text-base leading-tight line-clamp-2 text-foreground">
            {displayName}
          </h3>
          <div className="flex items-center justify-between gap-2">
            <Price
              amount={item.price}
              currency={item.currency}
              className="font-bold text-base text-primary"
            />
            <ConditionBadge condition={item.condition} />
          </div>
        </div>
      </div>
    </Link>
  )
}
