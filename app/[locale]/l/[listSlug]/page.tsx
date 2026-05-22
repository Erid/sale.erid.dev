import { notFound } from "next/navigation"
import { setRequestLocale, getTranslations } from "next-intl/server"
import Image from "next/image"
import {
  getPublicListBySlug,
  searchItems,
  getCategories,
  getTags,
} from "@/lib/catalog/queries"
import { parseFilters } from "@/lib/catalog/filters"
import { CatalogShell } from "@/components/catalog/catalog-shell"
import { getImagePublicUrl } from "@/lib/catalog/image"
import type { Metadata } from "next"

type Props = {
  params: Promise<{ locale: string; listSlug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { listSlug, locale } = await params
  const list = await getPublicListBySlug(listSlug)
  if (!list) return {}

  const t = await getTranslations({ locale, namespace: "home" })

  return {
    title: list.name,
    description: list.description ?? t("subtitle"),
    openGraph: {
      title: list.name,
      description: list.description ?? undefined,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: list.name,
      description: list.description ?? undefined,
    },
  }
}

export default async function ListPage({ params, searchParams }: Props) {
  const { locale, listSlug } = await params
  setRequestLocale(locale)

  const sp = await searchParams
  const list = await getPublicListBySlug(listSlug)
  if (!list) notFound()

  const filters = parseFilters(sp)

  // Apply show_sold_items list setting: if list hides sold, force showSold off
  const effectiveFilters = {
    ...filters,
    showSold: list.show_sold_items ? filters.showSold : false,
  }

  const [initialItems, categories, tags, t] = await Promise.all([
    searchItems({ listSlug, filters: effectiveFilters }),
    getCategories(),
    getTags(),
    getTranslations("home"),
  ])

  // Derive cover images from the first few items already fetched
  const coverImages = initialItems
    .slice(0, 4)
    .flatMap((item) => {
      const img = item.images.find((i) => i.is_primary) ?? item.images[0]
      return img ? [img] : []
    })
    .slice(0, 3)

  return (
    <div>
      {/* List hero header */}
      <div className="relative overflow-hidden bg-linear-to-b from-linen to-background border-b border-border/40">
        <div className="container mx-auto px-4 py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
            {/* Text */}
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                {t("itemCount", { count: list.item_count })}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-foreground">
                {list.name}
              </h1>
              {list.description && (
                <p className="text-base text-muted-foreground leading-relaxed">
                  {list.description}
                </p>
              )}
            </div>

            {/* Cover image strip */}
            {coverImages.length > 0 && (
              <div className="flex gap-1.5 shrink-0">
                {coverImages.slice(0, 3).map((img, i) => (
                  <div
                    key={img.id}
                    className="relative w-16 h-16 sm:w-20 sm:h-20 overflow-hidden rounded-xl shadow-soft"
                    style={{ opacity: 1 - i * 0.15 }}
                  >
                    <Image
                      src={getImagePublicUrl(img.storage_path)}
                      alt={img.alt_text ?? list.name}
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

      <CatalogShell
        listSlug={listSlug}
        listShowSoldItems={list.show_sold_items}
        initialItems={initialItems}
        initialFilters={effectiveFilters}
        categories={categories}
        tags={tags}
      />
    </div>
  )
}
