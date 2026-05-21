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

  const coverImages = list.cover_images.slice(0, 3)
  const hasImages = coverImages.length > 0

  return (
    <Link href={`/l/${list.slug}`} locale={locale as "en" | "es"}>
      <div className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer">
        {/* Cover collage */}
        <div className="relative h-52 bg-muted overflow-hidden">
          {hasImages ? (
            <div
              className={cn(
                "grid h-full",
                coverImages.length === 1 && "grid-cols-1",
                coverImages.length === 2 && "grid-cols-2",
                coverImages.length >= 3 && "grid-cols-2"
              )}
            >
              {coverImages.map((img, i) => (
                <div
                  key={img.id}
                  className={cn(
                    "relative overflow-hidden",
                    coverImages.length >= 3 && i === 0 && "row-span-2",
                    coverImages.length >= 3 && i > 0 && "h-[50%]"
                  )}
                >
                  <Image
                    src={getImagePublicUrl(img.storage_path)}
                    alt={img.alt_text ?? list.name}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              <Package className="h-16 w-16 text-muted-foreground/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        </div>

        {/* Info */}
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-base leading-tight">
                {list.name}
              </h3>
              {list.description && (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                  {list.description}
                </p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                {t("itemCount", { count: list.item_count })}
              </p>
            </div>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
          </div>
        </div>
      </div>
    </Link>
  )
}
