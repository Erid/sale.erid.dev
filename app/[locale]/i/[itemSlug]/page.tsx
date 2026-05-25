import { notFound } from "next/navigation"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { getItemBySlug } from "@/lib/catalog/queries"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { pickLocalized, pickDescription } from "@/lib/i18n/localized"
import { createClient } from "@/lib/supabase/server"
import { getActiveRecord, getItemHistory } from "@/lib/admin/requests"
import { ItemGallery } from "@/components/catalog/item-gallery"
import { RelatedItems } from "@/components/catalog/related-items"
import { ConditionBadge } from "@/components/catalog/condition-badge"
import { ItemStatusBadge } from "@/components/catalog/item-status-badge"
import { Price } from "@/components/catalog/price"
import { ItemActions } from "@/components/catalog/item-actions"
import { ComparisonCard } from "@/components/catalog/comparison-card"
import { AdminItemPanel } from "@/components/catalog/admin-item-panel"
import { AdminItemHistory } from "@/components/catalog/admin-item-history"
import { Badge } from "@/components/ui/badge"
import { MapPin, Tag, Package } from "lucide-react"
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

  // Check if current user is admin
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const isAdmin = !!user

  const activeRecord = isAdmin ? await getActiveRecord(item.id) : null
  const itemHistory = isAdmin ? await getItemHistory(item.id) : []

  return (
    <div className="container mx-auto px-4 py-8 lg:py-12 max-w-6xl">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Gallery */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ItemGallery images={item.images} itemName={displayName} />
        </div>

        {/* Details */}
        <div className="space-y-6">
          {/* Eyebrow chips: category + location */}
          <div className="flex flex-wrap gap-2 items-center">
            {item.category && (
              <Badge variant="sage" className="gap-1 h-auto px-2.5 py-1 text-xs">
                <Package className="h-3 w-3" />
                {pickLocalized(item.category, appLocale)}
              </Badge>
            )}
            {item.location_area && (
              <Badge variant="terracotta" className="gap-1 h-auto px-2.5 py-1 text-xs">
                <MapPin className="h-3 w-3" />
                {item.location_area}
              </Badge>
            )}
            <ConditionBadge condition={item.condition} className="h-auto px-2.5 py-1 text-xs" />
            {item.availability_status !== "available" && (
              <ItemStatusBadge status={item.availability_status} className="h-auto px-2.5 py-1 text-xs" />
            )}
          </div>

          {/* Title */}
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-tight tracking-tight text-foreground">
            {displayName}
          </h1>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <Price
              amount={item.price}
              currency={item.currency}
              className="font-serif text-4xl font-bold text-primary"
            />
            {item.comparison_price && item.comparison_price > item.price && (
              <Price
                amount={item.comparison_price}
                currency={item.currency}
                className="text-xl text-muted-foreground line-through"
              />
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {t("about")}
            </p>
            {displayDescription ? (
              <p className="text-base text-muted-foreground leading-relaxed">
                {displayDescription}
              </p>
            ) : (
              <p className="text-muted-foreground/60 text-sm italic">
                {t("noDescription")}
              </p>
            )}
          </div>

          {/* Quantity */}
          {item.quantity > 1 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground font-medium">{t("quantity")}</span>
              <span className="font-semibold">{item.quantity}</span>
            </div>
          )}

          {/* Tags */}
          {item.tags.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {t("tags")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <Badge
                    key={tag.id}
                    variant="outline"
                    className="rounded-full px-3 py-0.5 text-xs gap-1 h-auto"
                  >
                    <Tag className="h-3 w-3" />
                    {pickLocalized(tag, appLocale)}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Comparison card */}
          {item.comparison_url && (
            <ComparisonCard
              comparisonUrl={item.comparison_url}
              comparisonPrice={item.comparison_price}
              ourPrice={item.price}
              currency={item.currency}
            />
          )}

          {/* Separator */}
          <div className="border-t border-border/40" />

          {/* CTA buttons */}
          {item.primaryListSlug ? (
            <ItemActions
              itemId={item.id}
              listSlug={item.primaryListSlug}
              isSold={isSold}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("availability.sold")}
            </p>
          )}
        </div>
      </div>

      {/* Related items */}
      <RelatedItems item={item} />

      {/* Admin: history of all past requests */}
      {isAdmin && itemHistory.length > 0 && (
        <div className="mt-10 border-t border-border/40 pt-8">
          <AdminItemHistory records={itemHistory} locale={locale} />
        </div>
      )}

      {/* Admin floating panel */}
      {isAdmin && (
        <AdminItemPanel
          itemId={item.id}
          currentAvailability={item.availability_status}
          activeRecord={activeRecord}
        />
      )}
    </div>
  )
}
