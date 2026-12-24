"use client"

import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { useLocale, useTranslations } from "next-intl"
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
  const t = useTranslations("item.availability")
  const displayName = pickLocalized(item, locale as "en" | "es")
  const primaryImage = item.images.find((img) => img.is_primary) ?? item.images[0]

  const isSold = item.availability_status === "sold"
  const isRequested = item.availability_status === "requested"
  const isUnavailable = isSold || isRequested

  return (
    <Link href={`/i/${item.slug}`} locale={locale as "en" | "es"}>
      <div
        style={style}
        className={cn(
          "group relative overflow-hidden rounded-2xl bg-card",
          "shadow-card transition-all duration-300",
          "hover:shadow-lift hover:-translate-y-1 cursor-pointer",
          isUnavailable && "opacity-85",
          className,
        )}
      >
        {/* Image */}
        <div className="relative w-full overflow-hidden bg-muted">
          {primaryImage ? (
            <>
              <Image
                src={getImagePublicUrl(primaryImage.storage_path)}
                alt={primaryImage.alt_text ?? displayName}
                width={primaryImage.width}
                height={primaryImage.height}
                className={cn(
                  "w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.04]",
                  isSold && "grayscale",
                )}
                sizes="(max-width: 480px) 50vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, (max-width: 1440px) 25vw, 20vw"
              />

              {/* Sold diagonal ribbon */}
              {isSold && (
                <div className="absolute inset-0 flex items-start justify-end pointer-events-none">
                  <div className="absolute top-0 right-0 overflow-hidden w-20 h-20">
                    <div className="absolute top-3 right-[-18px] w-[90px] rotate-45 bg-stone-fg/80 text-center py-1 text-[9px] font-bold text-white uppercase tracking-wider">
                      {t("sold")}
                    </div>
                  </div>
                </div>
              )}

              {/* Status badge — bottom of image, always visible for unavailable */}
              {isUnavailable && (
                <div className="absolute bottom-2.5 left-2.5">
                  <ItemStatusBadge status={item.availability_status} />
                </div>
              )}

              {/* Condition badge — overlaid bottom-left on hover for available */}
              {!isUnavailable && (
                <div className="absolute bottom-2.5 left-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <ConditionBadge condition={item.condition} />
                </div>
              )}
            </>
          ) : (
            <div className="aspect-4/3 bg-muted flex items-center justify-center">
              <svg
                className="h-8 w-8 text-muted-foreground/30"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden
              >
                <rect x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.5" />
                <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="1.5" />
                <path
                  d="m21 15-5-5L5 21"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Info footer */}
        <div className="px-3.5 py-3 space-y-1">
          <h3 className="font-serif font-medium text-sm leading-snug line-clamp-2 text-foreground">
            {displayName}
          </h3>
          <div className="flex items-center justify-between gap-2">
            <Price
              amount={item.price}
              currency={item.currency}
              className="font-bold text-sm text-primary"
            />
            {/* Only show condition for items with no image (no overlay possible) */}
            {!primaryImage && <ConditionBadge condition={item.condition} />}
          </div>
        </div>
      </div>
    </Link>
  )
}
