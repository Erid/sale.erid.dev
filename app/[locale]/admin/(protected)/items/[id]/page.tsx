import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { getAdminItem } from "@/lib/admin/queries"
import { getCategories, getTags } from "@/features/taxonomy/queries"
import { getCollections } from "@/features/collections/queries"
import { ItemForm } from "@/components/admin/item-form"

type Props = {
  params: Promise<{ locale: string; id: string }>
}

export default async function EditItemPage({ params }: Props) {
  const { locale, id } = await params
  setRequestLocale(locale)

  const [item, categories, tags, lists, t] = await Promise.all([
    getAdminItem(id),
    getCategories(),
    getTags(),
    getCollections(),
    getTranslations({ locale, namespace: "admin.itemForm" }),
  ])

  if (!item) notFound()

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">{t("editTitle")}</h1>
      <ItemForm
        mode="edit"
        initial={item}
        categories={categories}
        tags={tags}
        lists={lists}
        locale={locale}
      />
    </div>
  )
}
