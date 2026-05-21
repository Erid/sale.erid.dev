import { getTranslations, setRequestLocale } from "next-intl/server"
import { getCategories, getTags } from "@/lib/catalog/queries"
import { getAdminLists } from "@/lib/admin/queries"
import { ItemForm } from "@/components/admin/item-form"

type Props = {
  params: Promise<{ locale: string }>
}

export default async function NewItemPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [categories, tags, lists, t] = await Promise.all([
    getCategories(),
    getTags(),
    getAdminLists(),
    getTranslations({ locale, namespace: "admin.itemForm" }),
  ])

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t("createTitle")}
      </h1>
      <ItemForm
        mode="create"
        categories={categories}
        tags={tags}
        lists={lists}
        locale={locale}
      />
    </div>
  )
}
