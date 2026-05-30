import { getTranslations, setRequestLocale } from "next-intl/server"
import Link from "next/link"
import { getAdminLists, getListRevenue } from "@/lib/admin/queries"
import { buttonVariants } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { AdminListsTable } from "@/components/admin/lists-table"
import { cn } from "@/lib/utils"

type Props = {
  params: Promise<{ locale: string }>
}

export default async function AdminListsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [lists, listRevenue, t] = await Promise.all([
    getAdminLists(),
    getListRevenue(),
    getTranslations({ locale, namespace: "admin" }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("listsPage.title")}
        </h1>
        <Link
          href={`/${locale}/admin/lists/new`}
          className={cn(buttonVariants(), "gap-1.5")}
        >
          <Plus className="h-4 w-4" />
          {t("listsPage.new")}
        </Link>
      </div>

      <AdminListsTable lists={lists} listRevenue={listRevenue} locale={locale} />
    </div>
  )
}
