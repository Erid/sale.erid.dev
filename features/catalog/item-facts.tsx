import { ExternalLink, MapPin } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { pickLocalized } from "@/i18n/localized"
import { formatPrice } from "@/lib/format-price"
import { cn } from "@/lib/utils"
import type { CatalogItem } from "./queries"

/** Where to pick the item up, and what doesn't need a sentence. */
export function ItemFacts({ item, className }: { item: CatalogItem; className?: string }) {
  const t = useTranslations("item")
  const locale = useLocale()
  const { location_area: area, comparison_url: shopUrl, comparison_price: newPrice } = item
  if (!area && !item.category && !shopUrl && item.quantity <= 1) return null

  return (
    <div
      className={cn(
        "divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card",
        className,
      )}
    >
      {area && <PickupArea area={area} />}
      {item.category && <Fact label={t("category")}>{pickLocalized(item.category, locale)}</Fact>}
      {item.quantity > 1 && <Fact label={t("quantity")}>{item.quantity}</Fact>}
      {shopUrl && (
        <Fact label={t("comparison.title")}>
          <a
            href={shopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            {newPrice ? `${formatPrice(newPrice, item.currency)} · ` : ""}
            {shopName(shopUrl)}
            <ExternalLink className="size-3 shrink-0" />
          </a>
        </Fact>
      )}
    </div>
  )
}

/** The area is as the seller typed it, so the map searches for it instead of showing a point. */
function PickupArea({ area }: { area: string }) {
  const t = useTranslations("item")
  return (
    <a
      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(area)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="flex gap-2.5 px-3.25 py-2.75 transition-colors hover:bg-muted focus-visible:-outline-offset-2"
    >
      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center justify-between gap-x-2.5">
          <span className="min-w-0">
            <span className="block text-[11px] font-semibold text-muted-foreground">
              {t("pickupArea")}
            </span>
            <span className="block text-[13.5px] font-bold wrap-break-word">{area}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11.5px] font-bold whitespace-nowrap text-primary">
            {t("viewOnMaps")}
            <ExternalLink className="size-3.5" />
          </span>
        </span>
        <span className="mt-1.5 block text-[11px] leading-snug text-muted-foreground">
          {t("exactAddressNote")}
        </span>
      </span>
    </a>
  )
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 px-3.25 py-2.25 text-[12.5px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 text-right font-bold wrap-break-word">{children}</span>
    </div>
  )
}

function shopName(url: string): string {
  return URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : url
}
