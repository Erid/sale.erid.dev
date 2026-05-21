import { getTranslations, setRequestLocale } from "next-intl/server"
import Link from "next/link"
import { getAdminItems } from "@/lib/admin/queries"
import { getCategories } from "@/lib/catalog/queries"
import { buttonVariants } from "@/components/ui/button"
import { Plus, Upload } from "lucide-react"
import { AdminItemsTable } from "@/components/admin/items-table"
import { cn } from "@/lib/utils"

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{
    q?: string
    category?: string
    availability?: string
    payment?: string
    page?: string
  }>
}

export default async function AdminItemsPage({ params, searchParams }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const sp = await searchParams
  const q = sp.q ?? ""
  const categoryId = sp.category ?? ""
  const availability = sp.availability ?? "all"
  const payment = sp.payment ?? "all"
  const page = Math.max(1, Number(sp.page ?? 1))

  const [{ items, total }, categories, t] = await Promise.all([
    getAdminItems({
      q,
      categoryId: categoryId || undefined,
      availability,
      payment,
      page,
      pageSize: 50,
    }),
    getCategories(),
    getTranslations({ locale, namespace: "admin" }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("itemsPage.title")}
        </h1>
        <div className="flex items-center gap-2">
          <Link
            href={`/${locale}/admin/items/import`}
            className={cn(buttonVariants({ variant: "outline" }), "gap-1.5")}
          >
            <Upload className="h-4 w-4" />
            {t("itemsImport.title")}
          </Link>
          <Link
            href={`/${locale}/admin/items/new`}
            className={cn(buttonVariants(), "gap-1.5")}
          >
            <Plus className="h-4 w-4" />
            {t("itemsPage.new")}
          </Link>
        </div>
      </div>

      <AdminItemsTable
        items={items}
        total={total}
        categories={categories}
        locale={locale}
        currentQ={q}
        currentCategory={categoryId}
        currentAvailability={availability}
        currentPayment={payment}
        currentPage={page}
      />
    </div>
  )
}
