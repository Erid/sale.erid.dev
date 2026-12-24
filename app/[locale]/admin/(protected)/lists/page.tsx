import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { getCollectionRevenue, getCollections } from "@/features/collections/queries"
import { Link } from "@/i18n/navigation"
import { buttonVariants } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { CollectionsTable } from "@/features/collections/collections-table"
import { cn } from "@/lib/utils"

type Props = {
  params: Promise<{ locale: Locale }>
}

export default async function AdminListsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [collections, revenue, t] = await Promise.all([
    getCollections(),
    getCollectionRevenue(),
    getTranslations({ locale, namespace: "admin" }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t("listsPage.title")}</h1>
        <Link href="/admin/lists/new" className={cn(buttonVariants(), "gap-1.5")}>
          <Plus className="h-4 w-4" />
          {t("listsPage.new")}
        </Link>
      </div>

      <CollectionsTable collections={collections} revenue={revenue} locale={locale} />
    </div>
  )
}
