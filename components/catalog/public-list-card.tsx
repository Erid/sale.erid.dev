import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { ArrowRight, Package } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { getImagePublicUrl } from "@/lib/catalog/image"
import type { ListWithCover } from "@/lib/catalog/types"
import { cn } from "@/lib/utils"

interface PublicListCardProps {
  list: ListWithCover
  locale: string
}

export async function PublicListCard({ list, locale }: PublicListCardProps) {
  const t = await getTranslations("home")

  const coverImages = list.cover_images.slice(0, 4)
  const hasImages = coverImages.length > 0

  return (
    <Link href={`/l/${list.slug}`} locale={locale as "en" | "es"}>
      <div className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card hover:shadow-2xl hover:shadow-primary/10 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer">
        {/* Cover mosaic */}
        <div className="relative h-56 bg-muted overflow-hidden">
          {hasImages ? (
            <div
              className={cn(
                "grid h-full gap-0.5",
                coverImages.length === 1 && "grid-cols-1",
                coverImages.length === 2 && "grid-cols-2",
                coverImages.length === 3 && "grid-cols-3",
                coverImages.length >= 4 && "grid-cols-2 grid-rows-2"
              )}
            >
              {coverImages.map((img) => (
                <div key={img.id} className="relative overflow-hidden">
                  <Image
                    src={getImagePublicUrl(img.storage_path)}
                    alt={img.alt_text ?? list.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              <Package className="h-16 w-16 text-muted-foreground/30" />
            </div>
          )}

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

          {/* Item count chip — overlaid bottom-left */}
          <div className="absolute bottom-3 left-3">
            <span className="inline-flex items-center rounded-full bg-black/50 backdrop-blur-sm px-3 py-1 text-xs font-medium text-white">
              {t("itemCount", { count: list.item_count })}
            </span>
          </div>
        </div>

        {/* Info */}
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-bold text-lg leading-tight">
                {list.name}
              </h3>
              {list.description && (
                <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                  {list.description}
                </p>
              )}
            </div>
            <div className="mt-0.5 shrink-0 h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <ArrowRight className="h-4 w-4 text-primary group-hover:text-primary-foreground transition-colors" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
