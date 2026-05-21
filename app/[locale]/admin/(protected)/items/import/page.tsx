import { getTranslations, setRequestLocale } from "next-intl/server"
import { buttonVariants } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { ItemsImport } from "@/components/admin/items-import"

type Props = { params: Promise<{ locale: string }> }

export default async function AdminItemsImportPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations({ locale, namespace: "admin" })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href={`/${locale}/admin/items`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "gap-1.5"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          {t("itemsPage.title")}
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("itemsImport.title")}
        </h1>
      </div>

      <ItemsImport />
    </div>
  )
}
