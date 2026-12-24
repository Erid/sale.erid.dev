import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { getItems, ITEMS_PAGE_SIZE, type ItemFilters } from "@/features/items/queries"
import { getCategories } from "@/features/taxonomy/queries"
import { buttonVariants } from "@/components/ui/button"
import { Plus, Upload } from "lucide-react"
import { ItemsTable } from "@/features/items/items-table"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

const AVAILABILITY = ["available", "requested", "sold"] as const

type Props = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{
    q?: string
    category?: string
    availability?: string
    page?: string
  }>
}

export default async function AdminItemsPage({ params, searchParams }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const { q = "", category = "", availability, page } = await searchParams
  const filters: ItemFilters = {
    q,
    category,
    availability: AVAILABILITY.find((status) => status === availability) ?? "all",
  }

  const [result, categories, t] = await Promise.all([
    getItems(filters, Math.max(1, Math.trunc(Number(page)) || 1)),
    getCategories(),
    getTranslations({ locale, namespace: "admin" }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t("itemsPage.title")}</h1>
        <div className="flex items-center gap-2">
          <Link
            href={"/admin/items/import"}
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <Upload className="h-4 w-4" />
            {t("itemsImport.title")}
          </Link>
          <Link href="/admin/items/new" className={cn(buttonVariants(), "gap-1.5")}>
            <Plus className="h-4 w-4" />
            {t("itemsPage.new")}
          </Link>
        </div>
      </div>

      <ItemsTable
        items={result.items}
        total={result.total}
        page={result.page}
        pageSize={ITEMS_PAGE_SIZE}
        filters={filters}
        categories={categories}
      />
    </div>
  )
}
