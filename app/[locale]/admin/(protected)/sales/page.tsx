import type { Locale } from "next-intl"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { getSales, SALES_FILTERS, SALES_PAGE_SIZE } from "@/features/sales/queries"
import { SalesTable } from "@/features/sales/sales-table"

type Props = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{ filter?: string; page?: string }>
}

export default async function AdminSalesPage({ params, searchParams }: Props) {
  const { locale } = await params
  const { filter, page } = await searchParams
  setRequestLocale(locale)

  const currentFilter = SALES_FILTERS.find((known) => known === filter) ?? "all"
  const requestedPage = Math.max(1, Math.floor(Number(page)) || 1)

  const [{ sales, total, page: currentPage }, t] = await Promise.all([
    getSales(currentFilter, requestedPage),
    getTranslations({ locale, namespace: "admin.salesPage" }),
  ])

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t("description")}</p>
      </div>

      <SalesTable
        sales={sales}
        total={total}
        filter={currentFilter}
        page={currentPage}
        pageSize={SALES_PAGE_SIZE}
      />
    </div>
  )
}
