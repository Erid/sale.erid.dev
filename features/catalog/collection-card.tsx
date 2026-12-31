import Image from "next/image"
import { ArrowRight } from "lucide-react"
import { useFormatter, useNow, useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { Link } from "@/i18n/navigation"
import { getImagePublicUrl } from "@/lib/photos"
import { cn } from "@/lib/utils"
import type { Collection } from "./queries"

interface CollectionCardProps {
  collection: Collection
  /** With no other collection beside it, the card takes the whole width of a desktop. */
  isOnly: boolean
  /** The first card is on screen when the page opens, so its photos load before the others. */
  isFirst: boolean
}

export function CollectionCard({ collection, isOnly, isFirst }: CollectionCardProps) {
  const t = useTranslations("home")
  const format = useFormatter()
  const now = useNow()

  return (
    <Link
      href={`/l/${collection.slug}`}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-border-strong",
        isOnly && "lg:grid lg:grid-cols-[1.35fr_1fr]",
      )}
    >
      <div className={cn("px-2 pt-2", isOnly && "lg:pb-2")}>
        <Cover collection={collection} isOnly={isOnly} isFirst={isFirst} />
      </div>

      <div
        className={cn(
          "flex flex-1 flex-col justify-between gap-3 px-3.5 pt-3.5 pb-4",
          isOnly && "lg:p-7",
        )}
      >
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Badge variant="primary" className="font-mono text-[11px]">
              {t("itemCount", { count: collection.item_count })}
            </Badge>
            <span className="text-[11.5px] text-muted-foreground">
              {t("updated", {
                when: format.relativeTime(new Date(collection.changed_at), now),
              })}
            </span>
          </div>
          <h2
            className={cn(
              "text-lg leading-tight font-extrabold wrap-break-word",
              isOnly && "text-[22px]",
            )}
          >
            {collection.name}
          </h2>
          {collection.description && (
            <p className="mt-1 line-clamp-3 text-[13px] text-muted-foreground">
              {collection.description}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border pt-2.5">
          <span className="text-[13px] font-bold text-primary">{t("openCollection")}</span>
          <span className="flex size-7.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <ArrowRight className="size-4" />
          </span>
        </div>
      </div>
    </Link>
  )
}

/** A large photo with up to two smaller ones stacked beside it. */
function Cover({ collection, isOnly, isFirst }: CollectionCardProps) {
  const t = useTranslations("catalog")
  const photos = collection.cover_photos

  return (
    <div
      className={cn(
        "grid gap-1.25 overflow-hidden rounded-md bg-muted",
        isOnly ? "h-57.5 lg:h-87.5" : "h-46.25 lg:h-52.5",
        photos.length > 1 && "grid-cols-[1.4fr_1fr] bg-card",
        photos.length > 2 && "grid-rows-2",
      )}
    >
      {photos.length === 0 && (
        <span className="place-self-center font-mono text-[11px] text-muted-foreground">
          {t("noPhoto")}
        </span>
      )}
      {photos.map((photo, index) => (
        <div
          key={photo.id}
          className={cn("relative bg-muted", index === 0 && photos.length > 2 && "row-span-2")}
        >
          <Image
            src={getImagePublicUrl(photo.storage_path)}
            alt={photo.alt_text ?? collection.name}
            fill
            className="object-cover"
            loading={isFirst ? "eager" : "lazy"}
            fetchPriority={isFirst && index === 0 ? "high" : undefined}
            sizes={coverSizes(isOnly, index === 0)}
          />
        </div>
      ))}
    </div>
  )
}

/** The width of a photo on phones, tablets and desktops, so none downloads more than it shows. */
function coverSizes(isOnly: boolean, isLarge: boolean) {
  if (isOnly) {
    return isLarge ? "(max-width: 1023px) 58vw, 420px" : "(max-width: 1023px) 42vw, 300px"
  }
  return isLarge
    ? "(max-width: 639px) 58vw, (max-width: 1023px) 29vw, 240px"
    : "(max-width: 639px) 42vw, (max-width: 1023px) 21vw, 170px"
}
