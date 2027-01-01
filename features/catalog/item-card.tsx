"use client"

import Image from "next/image"
import { useLocale, useTranslations } from "next-intl"
import { ConditionBadge } from "@/components/condition-badge"
import { Price } from "@/components/price"
import { Link } from "@/i18n/navigation"
import { pickDescription, pickLocalized } from "@/i18n/localized"
import type { AvailabilityStatus } from "@/lib/domain"
import { getImagePublicUrl, mainPhoto } from "@/lib/photos"
import { cn } from "@/lib/utils"
import type { CatalogItem } from "./queries"

interface ItemCardProps {
  item: CatalogItem
  /** For cards on screen when the page opens. The others load their photo as they come near. */
  loadsNow?: boolean
  onOpen?: () => void
}

/** Status and category on top, then the photo, and below it the name, price and condition. */
export function ItemCard({ item, loadsNow = false, onOpen }: ItemCardProps) {
  const locale = useLocale()
  const name = pickLocalized(item, locale)
  const photo = mainPhoto(item.images)
  const isSold = item.availability_status === "sold"

  return (
    <Link
      href={`/i/${item.slug}`}
      onClick={onOpen}
      className="block overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-border-strong"
    >
      <StatusStrip item={item} />

      <div className="px-1.5 pt-1">
        {photo ? (
          <Image
            src={getImagePublicUrl(photo.storage_path)}
            alt={photo.alt_text ?? name}
            width={photo.width}
            height={photo.height}
            loading={loadsNow ? "eager" : "lazy"}
            fetchPriority={loadsNow ? "high" : undefined}
            className={cn(
              "h-auto w-full rounded-md bg-muted",
              isSold && "opacity-65 grayscale-[85%]",
            )}
            sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, (max-width: 1440px) 24vw, 320px"
          />
        ) : (
          <NoPhoto item={item} />
        )}
      </div>

      <div className="space-y-1.5 px-2.5 pt-2 pb-2.5">
        <h2 className="line-clamp-2 text-[13px] leading-[1.3] font-semibold tracking-normal">
          {name}
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <Price
            amount={item.price}
            currency={item.currency}
            className={cn(
              "text-[14.5px] leading-tight font-extrabold",
              isSold && "text-muted-foreground line-through",
            )}
          />
          <ConditionBadge condition={item.condition} />
        </div>
      </div>
    </Link>
  )
}

function StatusStrip({ item }: { item: CatalogItem }) {
  const t = useTranslations("item.availability")
  const locale = useLocale()
  const isAvailable = item.availability_status === "available"

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 px-2.5 pt-1.25 text-[10.5px] font-bold",
        isAvailable ? "pb-0.75" : "pb-1.25",
        STATUS_TONE[item.availability_status],
      )}
    >
      <span className="inline-flex items-center gap-1.25">
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
        {t(item.availability_status)}
      </span>
      {item.category && (
        <span
          className={cn(
            "truncate font-mono text-[9.5px]",
            isAvailable && "font-normal text-muted-foreground",
          )}
        >
          {pickLocalized(item.category, locale)}
        </span>
      )}
    </div>
  )
}

const STATUS_TONE: Record<AvailabilityStatus, string> = {
  available: "text-sage-fg",
  requested: "bg-amber-warm text-amber-warm-fg",
  sold: "bg-stone text-stone-fg",
}

/** Says something about the item instead of showing an empty frame. */
function NoPhoto({ item }: { item: CatalogItem }) {
  const t = useTranslations("catalog")
  const locale = useLocale()
  const text = pickDescription(item, locale) || item.location_area

  return (
    <div className="flex min-h-23.5 flex-col justify-between gap-1.5 rounded-md bg-muted p-2.5">
      <span className="label-mono text-[9.5px] font-normal">{t("noPhoto")}</span>
      {text && <p className="line-clamp-3 text-[11.5px] leading-[1.38]">{text}</p>}
    </div>
  )
}
