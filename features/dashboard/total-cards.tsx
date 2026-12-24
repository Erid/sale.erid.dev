import type { LucideIcon } from "lucide-react"
import { Price } from "@/components/catalog/price"
import type { Currency } from "@/lib/catalog/types"
import { cn } from "@/lib/utils"

const TONES = {
  terracotta: "bg-terracotta/10 text-terracotta",
  sage: "bg-sage text-sage-fg",
  amber: "bg-amber-warm text-amber-warm-fg",
  stone: "bg-stone text-stone-fg",
  ink: "bg-muted text-muted-foreground",
}

interface CardProps {
  title: string
  icon: LucideIcon
  tone?: keyof typeof TONES
}

export function CountCard({ count, ...card }: CardProps & { count: number }) {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-4 shadow-soft space-y-2">
      <CardHeader {...card} />
      <p className="font-serif text-3xl font-semibold text-foreground">{count}</p>
    </div>
  )
}

interface AmountCardProps extends CardProps {
  amounts: Record<Currency, number>
  description: string
}

/** One amount per currency, because they are never converted or added up. */
export function AmountCard({ amounts, description, ...card }: AmountCardProps) {
  const currencies = (["USD", "CRC"] as const).filter((currency) => amounts[currency] > 0)

  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5 shadow-soft space-y-3">
      <CardHeader {...card} />
      <div className="space-y-1">
        {currencies.length === 0 && (
          <p className="font-serif text-2xl font-bold text-muted-foreground/50">—</p>
        )}
        {currencies.map((currency, index) => (
          <Price
            key={currency}
            amount={amounts[currency]}
            currency={currency}
            className={cn(
              "block",
              index === 0
                ? "font-serif text-2xl font-bold text-foreground"
                : "text-sm text-muted-foreground",
            )}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground border-t border-border/40 pt-3">{description}</p>
    </div>
  )
}

function CardHeader({ title, icon: Icon, tone = "ink" }: CardProps) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <div className={cn("rounded-lg p-1.5", TONES[tone])}>
        <Icon className="h-4 w-4" />
      </div>
    </div>
  )
}
