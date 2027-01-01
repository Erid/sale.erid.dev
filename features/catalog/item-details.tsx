import { useLocale, useTranslations } from "next-intl"
import { ConditionBadge } from "@/components/condition-badge"
import { ItemStatusBadge } from "@/components/item-status-badge"
import { Price } from "@/components/price"
import { Badge } from "@/components/ui/badge"
import { pickDescription, pickLocalized } from "@/i18n/localized"
import { cn } from "@/lib/utils"
import { CollectionReturn } from "./collection-return"
import { ItemActionBar, ItemActions } from "./item-actions"
import { ItemFacts } from "./item-facts"
import { ItemGallery } from "./item-gallery"
import type { ItemPage } from "./queries"

/** Everything a buyer needs to decide on one item, with its photos beside it. */
export function ItemDetails({ item }: { item: ItemPage }) {
  const t = useTranslations("item")
  const locale = useLocale()
  const name = pickLocalized(item, locale)
  const description = pickDescription(item, locale)
  const isSold = item.availability_status === "sold"
  const isPublic = item.lists.length > 0

  return (
    <>
      <div className="mb-3 flex">
        <CollectionReturn itemSlug={item.slug} lists={item.lists} />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-[1.18fr_1fr] lg:items-start lg:gap-10">
        {item.images.length > 0 ? (
          <ItemGallery images={item.images} itemName={name} isSold={isSold} />
        ) : (
          <NoPhoto description={description} />
        )}

        <div className="flex min-w-0 flex-col gap-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <ItemStatusBadge
              status={item.availability_status}
              className="h-6 px-2.5 text-[11.5px]"
            />
            <ConditionBadge
              condition={item.condition}
              showLabel
              className="text-[12.5px] text-foreground"
            />
          </div>

          <div>
            <h1 className="text-[22px] leading-[1.18] font-extrabold tracking-[-0.025em] wrap-break-word lg:text-[32px]">
              {name}
            </h1>
            <ItemPrice item={item} />
          </div>

          {/* On a phone the area comes first, because the bar below already has the buttons. */}
          <ItemFacts item={item} className="lg:order-1" />
          {isPublic ? (
            <ItemActions item={item} />
          ) : (
            // Only a signed-in seller can open such an item.
            <p className="text-sm text-muted-foreground">{t("notPublic")}</p>
          )}

          {description && item.images.length > 0 && (
            <div className="lg:order-2">
              <p className="mb-1 label-mono">{t("about")}</p>
              <p className="text-[13.5px] whitespace-pre-line text-muted-foreground">
                {description}
              </p>
            </div>
          )}

          {item.tags.length > 0 && (
            <div className="lg:order-3">
              <p className="mb-1.5 label-mono">{t("tags")}</p>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <Badge key={tag.id} variant="outline">
                    {pickLocalized(tag, locale)}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {isPublic && <ItemActionBar item={item} />}
    </>
  )
}

/** With the price of the same thing new, when the seller gave one and it is higher. */
function ItemPrice({ item }: { item: ItemPage }) {
  const t = useTranslations("item.comparison")
  const isSold = item.availability_status === "sold"
  const newPrice = item.comparison_price
  const saves = newPrice !== null && newPrice > item.price

  return (
    <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
      <Price
        amount={item.price}
        currency={item.currency}
        className={cn(
          "text-[26px] leading-[1.1] font-extrabold lg:text-[30px]",
          isSold && "text-muted-foreground line-through",
        )}
      />
      {saves && (
        <>
          <span className="sr-only">{t("newPrice")}</span>
          <Price
            amount={newPrice}
            currency={item.currency}
            className="text-[14.5px] text-muted-foreground line-through"
          />
          <Badge variant="sage" className="text-[11.5px] font-bold">
            {t("save", { percent: Math.round(((newPrice - item.price) / newPrice) * 100) })}
          </Badge>
        </>
      )}
    </div>
  )
}

/** The description takes the place of the photo, so it isn't repeated below. */
function NoPhoto({ description }: { description: string | null }) {
  const t = useTranslations("catalog")
  return (
    <div className="space-y-2 rounded-2xl border border-border bg-muted px-5 py-8 text-center">
      <p className="label-mono text-[11px]">{t("noPhoto")}</p>
      {description && (
        <p className="mx-auto max-w-[340px] text-[13.5px] whitespace-pre-line">{description}</p>
      )}
    </div>
  )
}
