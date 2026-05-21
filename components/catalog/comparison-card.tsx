import { ExternalLink, Tag } from "lucide-react"
import { getTranslations } from "next-intl/server"

interface ComparisonCardProps {
  comparisonUrl: string
  comparisonPrice?: number | null
  ourPrice: number
  currency: string
}

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace("www.", "")
  } catch {
    return url
  }
}

export async function ComparisonCard({
  comparisonUrl,
  comparisonPrice,
  ourPrice,
  currency,
}: ComparisonCardProps) {
  const t = await getTranslations("item.comparison")

  const host = extractHost(comparisonUrl)
  const faviconUrl = `https://www.google.com/s2/favicons?sz=32&domain=${host}`

  const savingsPercent =
    comparisonPrice && comparisonPrice > ourPrice
      ? Math.round(((comparisonPrice - ourPrice) / comparisonPrice) * 100)
      : null

  const formatPrice = (amount: number) => {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
      }).format(amount)
    } catch {
      return `${currency} ${amount.toFixed(2)}`
    }
  }

  return (
    <div className="rounded-2xl border border-border/60 bg-muted/30 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4 text-primary" />
        <p className="text-sm font-semibold text-foreground">{t("title")}</p>
        {savingsPercent && savingsPercent > 0 && (
          <span className="ml-auto inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 px-2.5 py-0.5 text-xs font-bold">
            {t("save", { percent: savingsPercent })}
          </span>
        )}
      </div>

      {comparisonPrice && (
        <div className="flex items-center gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">{t("ourPrice")}</p>
            <p className="font-bold text-primary text-base">
              {formatPrice(ourPrice)}
            </p>
          </div>
          <div className="h-8 w-px bg-border" />
          <div>
            <p className="text-xs text-muted-foreground">{t("newPrice")}</p>
            <p className="font-medium text-muted-foreground line-through">
              {formatPrice(comparisonPrice)}
            </p>
          </div>
        </div>
      )}

      <a
        href={comparisonUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-medium hover:bg-muted transition-colors group"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={faviconUrl}
          alt={host}
          width={16}
          height={16}
          className="rounded-sm shrink-0"
        />
        <span className="flex-1 text-foreground">
          {t("cta", { host })}
        </span>
        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
      </a>
    </div>
  )
}
