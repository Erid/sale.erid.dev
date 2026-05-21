import { notFound } from "next/navigation"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { getItemBySlug } from "@/lib/catalog/queries"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { pickLocalized, pickDescription } from "@/lib/i18n/localized"
import { createClient } from "@/lib/supabase/server"
import { getLatestRequest } from "@/lib/admin/requests"
import { ItemGallery } from "@/components/catalog/item-gallery"
import { RelatedItems } from "@/components/catalog/related-items"
import { ConditionBadge } from "@/components/catalog/condition-badge"
import { ItemStatusBadge } from "@/components/catalog/item-status-badge"
import { Price } from "@/components/catalog/price"
import { ItemActions } from "@/components/catalog/item-actions"
import { ComparisonCard } from "@/components/catalog/comparison-card"
import { AdminItemPanel } from "@/components/catalog/admin-item-panel"
import { Badge } from "@/components/ui/badge"
import { MapPinned, Tag } from "lucide-react"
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

  const latestRequest = isAdmin ? await getLatestRequest(item.id) : null

  return (
    <div className="container mx-auto px-4 py-8 lg:py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Gallery */}
        <div>
          <ItemGallery images={item.images} itemName={displayName} />
        </div>

        {/* Details */}
        <div className="space-y-6">
          {/* Badges row */}
          <div className="flex flex-wrap gap-2 items-center">
            <ConditionBadge condition={item.condition} />
            {item.availability_status !== "available" && (
              <ItemStatusBadge status={item.availability_status} />
            )}
          </div>

          {/* Name */}
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-foreground">
            {displayName}
          </h1>

          {/* Price — large, accent colored */}
          <div className="flex items-baseline gap-3">
            <Price
              amount={item.price}
              currency={item.currency}
              className="text-4xl font-extrabold text-primary"
            />
          </div>

          {/* Description */}
          {displayDescription ? (
            <p className="text-base text-muted-foreground leading-relaxed">
              {displayDescription}
            </p>
          ) : (
            <p className="text-muted-foreground text-sm italic">
              {t("noDescription")}
            </p>
          )}

          {/* Metadata rows */}
          <div className="space-y-2.5 text-sm">
            {item.quantity > 1 && (
              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-muted-foreground font-medium">
                  {t("quantity")}
                </span>
                <span className="font-semibold">{item.quantity}</span>
              </div>
            )}
            {item.category && (
              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-muted-foreground font-medium">
                  {t("category")}
                </span>
                <span className="font-semibold">
                  {pickLocalized(item.category, appLocale)}
                </span>
              </div>
            )}
            {item.location_area && (
              <div className="flex items-start gap-3">
                <span className="w-28 shrink-0 text-muted-foreground font-medium pt-0.5">
                  {t("area")}
                </span>
                <div className="flex items-start gap-1.5 font-semibold">
                  <MapPinned className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <span className="leading-snug">{item.location_area}</span>
                </div>
              </div>
            )}
          </div>

          {/* Tags */}
          {item.tags.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                {t("tags")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <Badge
                    key={tag.id}
                    variant="secondary"
                    className="rounded-full px-3 py-0.5 text-xs gap-1"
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

          {/* CTA buttons */}
          {item.primaryListSlug ? (
            <div className="pt-2">
              <ItemActions
                itemId={item.id}
                listSlug={item.primaryListSlug}
                isSold={isSold}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground pt-2">
              {t("availability.sold")}
            </p>
          )}
        </div>
      </div>

      {/* Related items */}
      <RelatedItems item={item} />

      {/* Admin floating panel */}
      {isAdmin && (
        <AdminItemPanel
          itemId={item.id}
          currentAvailability={item.availability_status}
          currentPayment={item.payment_status}
          currentFulfillment={item.fulfillment_status}
          latestRequest={latestRequest}
        />
      )}
    </div>
  )
}
