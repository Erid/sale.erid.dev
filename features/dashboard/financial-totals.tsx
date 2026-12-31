import { useTranslations } from "next-intl"
import { Price } from "@/components/price"
import type { Currency } from "@/lib/domain"
import { cn } from "@/lib/utils"
import type { DashboardTotals } from "./queries"

/** One column per currency, because amounts are never converted or added up, and the stock. */
export function FinancialTotals({ totals }: { totals: DashboardTotals }) {
  const t = useTranslations("admin.stats")
  const td = useTranslations("admin.dashboard")

  return (
    <section className="rounded-2xl border border-border bg-card p-3.5 shadow-soft">
      <h2 id="financial-totals" className="label-mono">
        {td("financial")}
      </h2>
      <table aria-labelledby="financial-totals" className="mt-2.5 w-full text-[13px]">
        <thead>
          <tr className="border-b border-border font-mono text-[10.5px] text-muted-foreground">
            <th scope="col" className="pb-1.5 text-left">
              {td("status")}
            </th>
            {COLUMNS.map((currency) => (
              <th key={currency} scope="col" className="pb-1.5 text-right">
                {currency}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {AMOUNTS.map(({ key, tone }) => (
            <tr key={key}>
              <th scope="row" className={cn("py-2 text-left font-bold", tone)}>
                {t(key)}
              </th>
              {COLUMNS.map((currency) => (
                <td key={currency} className="py-2 text-right font-mono font-bold">
                  <Price
                    amount={totals[key][currency]}
                    currency={currency}
                    className={cn(totals[key][currency] === 0 && "text-muted-foreground")}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-1 grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-center">
        {STOCK.map(({ key, tone }) => (
          <div key={key} className={cn("flex flex-col-reverse rounded-md p-1.5", tone)}>
            <dt className="text-[10px] font-bold">{t(key)}</dt>
            <dd className="font-mono text-[15px] font-extrabold">{totals[key]}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-center text-[11.5px] text-muted-foreground">
        {t("summary", {
          items: totals.items,
          usd: totals.itemsByCurrency.USD,
          crc: totals.itemsByCurrency.CRC,
          customers: totals.customers,
        })}
      </p>
    </section>
  )
}

const COLUMNS: Currency[] = ["USD", "CRC"]

const AMOUNTS = [
  { key: "collected", tone: "text-sage-fg" },
  { key: "toCollect", tone: "text-urgent-fg" },
  { key: "toDeliver", tone: "text-amber-warm-fg" },
] as const

const STOCK = [
  { key: "available", tone: "bg-sage text-sage-fg" },
  { key: "requested", tone: "bg-amber-warm text-amber-warm-fg" },
  { key: "sold", tone: "bg-stone text-stone-fg" },
] as const
