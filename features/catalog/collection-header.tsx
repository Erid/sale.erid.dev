import Image from "next/image"
import { useTranslations } from "next-intl"
import { getImagePublicUrl } from "@/lib/photos"
import type { Collection } from "./queries"

export function CollectionHeader({ collection }: { collection: Collection }) {
  const t = useTranslations("home")

  return (
    <div className="relative overflow-hidden bg-linear-to-b from-linen to-background border-b border-border/40">
      <div className="container mx-auto px-4 py-8 sm:py-10">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              {t("itemCount", { count: collection.item_count })}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-foreground">
              {collection.name}
            </h1>
            {collection.description && (
              <p className="text-base text-muted-foreground leading-relaxed">
                {collection.description}
              </p>
            )}
          </div>

          {collection.cover_photos.length > 0 && (
            <div className="flex gap-1.5 shrink-0">
              {collection.cover_photos.map((photo, i) => (
                <div
                  key={photo.id}
                  className="relative w-16 h-16 sm:w-20 sm:h-20 overflow-hidden rounded-xl shadow-soft"
                  style={{ opacity: 1 - i * 0.15 }}
                >
                  <Image
                    src={getImagePublicUrl(photo.storage_path)}
                    alt={photo.alt_text ?? collection.name}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
