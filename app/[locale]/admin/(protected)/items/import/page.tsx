import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { ItemsImport } from "@/features/items/items-import"

type Props = { params: Promise<{ locale: Locale }> }

export default async function AdminItemsImportPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations({ locale, namespace: "admin" })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/admin/items"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1.5")}
        >
          <ArrowLeft className="h-4 w-4" />
          {t("itemsPage.title")}
        </Link>
      </div>

      <PageHeader title={t("itemsImport.title")} />

      <ItemsImport />
    </div>
  )
}
