import { setRequestLocale, getTranslations } from "next-intl/server"
import { getSalesActivity, type SalesFilter } from "@/lib/admin/queries"
import { SalesTable } from "@/components/admin/sales-table"

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ filter?: string; page?: string }>
}

export default async function AdminSalesPage({ params, searchParams }: Props) {
  const { locale } = await params
  const { filter, page } = await searchParams
  setRequestLocale(locale)

  const currentFilter = (filter ?? "all") as SalesFilter
  const currentPage = Math.max(1, Number(page ?? "1") || 1)

  const [{ records, total }, t] = await Promise.all([
    getSalesActivity({ filter: currentFilter, page: currentPage }),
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
        records={records}
        total={total}
        locale={locale}
        currentFilter={currentFilter}
        currentPage={currentPage}
      />
    </div>
  )
}
