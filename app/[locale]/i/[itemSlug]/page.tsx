import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { setRequestLocale } from "next-intl/server"
import { ItemDetails } from "@/features/catalog/item-details"
import { getItemPage, getRelatedItems } from "@/features/catalog/queries"
import { RelatedItems } from "@/features/catalog/related-items"
import { ItemHistory } from "@/features/sales/item-history"
import { ItemPanel } from "@/features/sales/item-panel"
import { currentSale } from "@/features/sales/progress"
import { getItemSales } from "@/features/sales/queries"
import { pickDescription, pickLocalized, type AppLocale } from "@/lib/i18n/localized"
import { getImagePublicUrl, mainPhoto } from "@/lib/photos"
import { createClient } from "@/lib/supabase/server"

type Props = {
  params: Promise<{ locale: AppLocale; itemSlug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, itemSlug } = await params
  const item = await getItemPage(itemSlug)
  if (!item) return {}

  const title = pickLocalized(item, locale)
  const description = pickDescription(item, locale) ?? undefined
  const photo = mainPhoto(item.images)
  const images = photo
    ? [{ url: getImagePublicUrl(photo.storage_path), width: photo.width, height: photo.height }]
    : []

  return {
    title,
    description,
    openGraph: { title, description, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  }
}

export default async function ItemPage({ params }: Props) {
  const { locale, itemSlug } = await params
  setRequestLocale(locale)

  const item = await getItemPage(itemSlug)
  if (!item) notFound()

  const supabase = await createClient()
  const [related, isSeller] = await Promise.all([
    getRelatedItems(item),
    supabase.auth.getUser().then(({ data }) => data.user !== null),
  ])
  const sales = isSeller ? await getItemSales(item.id) : []

  return (
    <div className="container mx-auto px-4 py-8 lg:py-12 max-w-6xl">
      <ItemDetails item={item} />
      <RelatedItems items={related} />
      {sales.length > 0 && (
        <div className="mt-10 border-t border-border/40 pt-8">
          <ItemHistory sales={sales} />
        </div>
      )}
      {isSeller && (
        <ItemPanel
          itemId={item.id}
          availability={item.availability_status}
          sale={currentSale(sales)}
        />
      )}
    </div>
  )
}
