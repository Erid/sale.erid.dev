import Image from "next/image"
import { ArrowRight, Package } from "lucide-react"
import { useTranslations } from "next-intl"
import { Link } from "@/i18n/navigation"
import { getImagePublicUrl } from "@/lib/photos"
import { cn } from "@/lib/utils"
import type { Collection } from "./queries"

interface CollectionCardProps {
  collection: Collection
  /** The newest collection gets a wider card and a label. */
  featured: boolean
}

export function CollectionCard({ collection, featured }: CollectionCardProps) {
  const t = useTranslations("home")
  const photos = collection.cover_photos

  return (
    <Link
      href={`/l/${collection.slug}`}
      className={cn(
        "group block self-start overflow-hidden rounded-3xl bg-card border border-border/50",
        "shadow-card hover:shadow-lift transition-all duration-300 hover:-translate-y-1.5",
        featured && "sm:col-span-2",
      )}
    >
      <div className={cn("relative overflow-hidden bg-muted", featured ? "h-64 sm:h-72" : "h-52")}>
        {photos.length > 0 ? (
          <div className="grid h-full auto-cols-fr grid-flow-col gap-0.5">
            {photos.map((photo) => (
              <div key={photo.id} className="relative overflow-hidden">
                <Image
                  src={getImagePublicUrl(photo.storage_path)}
                  alt={photo.alt_text ?? collection.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  sizes={
                    featured
                      ? "(max-width: 640px) 100vw, 66vw"
                      : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <Package className="h-16 w-16 text-muted-foreground/20" />
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-transparent" />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/45 backdrop-blur-sm px-3 py-1 text-xs font-medium text-white">
          {t("itemCount", { count: collection.item_count })}
        </span>
        {featured && (
          <span className="absolute top-3 left-3 rounded-full bg-primary/85 backdrop-blur-sm px-3 py-1 text-xs font-semibold text-primary-foreground">
            {t("featured")}
          </span>
        )}
      </div>

      <div className="p-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            className={cn(
              "font-serif font-semibold leading-snug text-foreground",
              featured ? "text-xl" : "text-lg",
            )}
          >
            {collection.name}
          </h2>
          {collection.description && (
            <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
              {collection.description}
            </p>
          )}
        </div>
        <div className="mt-0.5 shrink-0 h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors duration-200">
          <ArrowRight className="h-4 w-4 text-primary group-hover:text-primary-foreground transition-colors duration-200" />
        </div>
      </div>
    </Link>
  )
}
