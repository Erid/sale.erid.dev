import { MapPin, Package, Tag } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { ConditionBadge } from "@/components/condition-badge"
import { ItemStatusBadge } from "@/components/item-status-badge"
import { Price } from "@/components/price"
import { Badge } from "@/components/ui/badge"
import { AddToCartButton } from "@/features/cart/add-to-cart-button"
import { AskButton } from "@/features/cart/ask-button"
import { pickDescription, pickLocalized, type AppLocale } from "@/lib/i18n/localized"
import { ComparisonCard } from "./comparison-card"
import { ItemGallery } from "./item-gallery"
import type { ItemPage } from "./queries"

/** Everything a buyer needs to decide on one item, with its photos beside it. */
export function ItemDetails({ item }: { item: ItemPage }) {
  const t = useTranslations("item")
  const locale = useLocale() as AppLocale
  const name = pickLocalized(item, locale)
  const description = pickDescription(item, locale)
  const isAvailable = item.availability_status === "available"
  const chip = "gap-1 h-auto px-2.5 py-1 text-xs"
  const label = "text-xs font-semibold uppercase tracking-widest text-muted-foreground"

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <ItemGallery images={item.images} itemName={name} />
      </div>

      <div className="space-y-6">
        <div className="flex flex-wrap gap-2 items-center">
          {item.category && (
            <Badge variant="sage" className={chip}>
              <Package className="h-3 w-3" />
              {pickLocalized(item.category, locale)}
            </Badge>
          )}
          {item.location_area && (
            <Badge variant="terracotta" className={chip}>
              <MapPin className="h-3 w-3" />
              {item.location_area}
            </Badge>
          )}
          <ConditionBadge condition={item.condition} className={chip} />
          {!isAvailable && <ItemStatusBadge status={item.availability_status} className={chip} />}
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-tight tracking-tight text-foreground">
          {name}
        </h1>

        <div className="flex items-baseline gap-3">
          <Price
            amount={item.price}
            currency={item.currency}
            className="font-serif text-4xl font-bold text-primary"
          />
          {item.comparison_price !== null && item.comparison_price > item.price && (
            <Price
              amount={item.comparison_price}
              currency={item.currency}
              className="text-xl text-muted-foreground line-through"
            />
          )}
        </div>

        <div className="space-y-2">
          <p className={label}>{t("about")}</p>
          {description ? (
            <p className="text-base text-muted-foreground leading-relaxed whitespace-pre-line">
              {description}
            </p>
          ) : (
            <p className="text-muted-foreground/60 text-sm italic">{t("noDescription")}</p>
          )}
        </div>

        {item.quantity > 1 && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground font-medium">{t("quantity")}</span>
            <span className="font-semibold">{item.quantity}</span>
          </div>
        )}

        {item.tags.length > 0 && (
          <div className="space-y-2">
            <p className={label}>{t("tags")}</p>
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant="outline"
                  className="rounded-full px-3 py-0.5 text-xs gap-1 h-auto"
                >
                  <Tag className="h-3 w-3" />
                  {pickLocalized(tag, locale)}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {item.comparison_url && <ComparisonCard item={item} url={item.comparison_url} />}

        <div className="border-t border-border/40" />

        {item.listSlugs.length > 0 ? (
          <div className="flex flex-col gap-3">
            <AddToCartButton
              itemId={item.id}
              listSlugs={item.listSlugs}
              isAvailable={isAvailable}
            />
            <AskButton itemId={item.id} listSlug={item.listSlugs[0]} isAvailable={isAvailable} />
          </div>
        ) : (
          // Only a signed-in seller can open such an item.
          <p className="text-sm text-muted-foreground">{t("notPublic")}</p>
        )}
      </div>
    </div>
  )
}
