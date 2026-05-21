import { notFound } from "next/navigation"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { getItemBySlug } from "@/lib/catalog/queries"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { pickLocalized, pickDescription } from "@/lib/i18n/localized"
import { ItemGallery } from "@/components/catalog/item-gallery"
import { RelatedItems } from "@/components/catalog/related-items"
import { ConditionBadge } from "@/components/catalog/condition-badge"
import { ItemStatusBadge } from "@/components/catalog/item-status-badge"
import { Price } from "@/components/catalog/price"
import { ItemActions } from "@/components/catalog/item-actions"
import { Badge } from "@/components/ui/badge"
import { ExternalLink, MapPin, Tag } from "lucide-react"
import type { Metadata } from "next"

type Props = {
  params: Promise<{ locale: string; itemSlug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, itemSlug } = await params
  const item = await getItemBySlug(itemSlug)
  if (!item) return {}

  const appLocale = locale as "en" | "es"
  const title = pickLocalized(item, appLocale)
  const description = pickDescription(item, appLocale)
  const primaryImage =
    item.images.find((img) => img.is_primary) ?? item.images[0]
  const ogImage = primaryImage
    ? getImagePublicUrl(primaryImage.storage_path)
    : undefined

  return {
    title,
    description: description ?? undefined,
    openGraph: {
      title,
      description: description ?? undefined,
      type: "website",
      images: ogImage
        ? [
            {
              url: ogImage,
              width: primaryImage!.width,
              height: primaryImage!.height,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description ?? undefined,
      images: ogImage ? [ogImage] : [],
    },
  }
}

export default async function ItemPage({ params }: Props) {
  const { locale, itemSlug } = await params
  setRequestLocale(locale)

  const [item, t] = await Promise.all([
    getItemBySlug(itemSlug),
    getTranslations("item"),
  ])

  if (!item) notFound()

  const appLocale = locale as "en" | "es"
  const displayName = pickLocalized(item, appLocale)
  const displayDescription = pickDescription(item, appLocale)
  const isSold = item.availability_status === "sold"

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Gallery */}
        <div>
          <ItemGallery images={item.images} itemName={displayName} />
        </div>

        {/* Details */}
        <div className="space-y-5">
          {/* Name + status */}
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2 items-center">
              <ConditionBadge condition={item.condition} />
              {item.availability_status !== "available" && (
                <ItemStatusBadge status={item.availability_status} />
              )}
            </div>
            <h1 className="text-2xl font-bold leading-tight">{displayName}</h1>
            <Price
              amount={item.price}
              currency={item.currency}
              className="text-3xl font-bold"
            />
          </div>

          {/* Description */}
          {displayDescription ? (
            <p className="text-muted-foreground leading-relaxed">
              {displayDescription}
            </p>
          ) : (
            <p className="text-muted-foreground text-sm italic">
              {t("noDescription")}
            </p>
          )}

          {/* Metadata grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {item.quantity > 1 && (
              <div>
                <p className="text-muted-foreground">{t("quantity")}</p>
                <p className="font-medium">{item.quantity}</p>
              </div>
            )}
            {item.category && (
              <div>
                <p className="text-muted-foreground">{t("category")}</p>
                <p className="font-medium">
                  {pickLocalized(item.category, appLocale)}
                </p>
              </div>
            )}
            {item.location_area && (
              <div className="flex flex-col">
                <p className="text-muted-foreground">{t("location")}</p>
                <div className="flex items-center gap-1 font-medium">
                  <MapPin className="h-3.5 w-3.5" />
                  {item.location_area}
                </div>
              </div>
            )}
          </div>

          {/* Tags */}
          {item.tags.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">{t("tags")}</p>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <Badge key={tag.id} variant="secondary" className="text-xs">
                    <Tag className="mr-1 h-3 w-3" />
                    {pickLocalized(tag, appLocale)}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Comparison link */}
          {item.comparison_url && (
            <a
              href={item.comparison_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t("viewComparison")}
            </a>
          )}

          {/* CTA buttons */}
          {item.primaryListSlug ? (
            <ItemActions
              itemId={item.id}
              listSlug={item.primaryListSlug}
              isSold={isSold}
            />
          ) : (
            <p className="text-sm text-muted-foreground pt-2">
              {t("availability.sold")}
            </p>
          )}
        </div>
      </div>

      {/* Related items */}
      <RelatedItems item={item} />
    </div>
  )
}
