import { ExternalLink } from "lucide-react"
import { useTranslations } from "next-intl"
import { Price } from "@/components/price"
import { Badge } from "@/components/ui/badge"
import type { Item } from "@/lib/domain"

interface ComparisonCardProps {
  item: Pick<Item, "price" | "currency" | "comparison_price">
  /** A shop that sells the same thing new. */
  url: string
}

export function ComparisonCard({ item, url }: ComparisonCardProps) {
  const t = useTranslations("item.comparison")
  const newPrice = item.comparison_price
  const saving = newPrice ? Math.round(((newPrice - item.price) / newPrice) * 100) : 0

  return (
    <div className="rounded-2xl border border-border/60 bg-linen/50 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{t("title")}</p>
        {saving > 0 && (
          <Badge variant="sage" className="text-xs font-bold h-auto px-2 py-0.5">
            {t("save", { percent: saving })}
          </Badge>
        )}
      </div>

      {newPrice !== null && newPrice > 0 && (
        <div className="flex items-center gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">{t("ourPrice")}</p>
            <Price
              amount={item.price}
              currency={item.currency}
              className="font-bold text-primary text-base"
            />
          </div>
          <div className="h-8 w-px bg-border" />
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">{t("newPrice")}</p>
            <Price
              amount={newPrice}
              currency={item.currency}
              className="font-medium text-muted-foreground"
            />
          </div>
        </div>
      )}

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-2 rounded-xl border border-border/60 bg-card px-3 py-2.5 text-sm font-medium hover:bg-muted hover:border-border transition-all duration-150"
      >
        <span className="flex-1 text-muted-foreground group-hover:text-foreground transition-colors truncate">
          {t("cta", { host: shopName(url) })}
        </span>
        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
      </a>
    </div>
  )
}

function shopName(url: string): string {
  return URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : url
}
