import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { getCategories, getTags } from "@/features/taxonomy/queries"
import { getCollections } from "@/features/collections/queries"
import { ItemForm } from "@/features/items/item-form"

type Props = {
  params: Promise<{ locale: Locale }>
}

export default async function NewItemPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [categories, tags, collections, t] = await Promise.all([
    getCategories(),
    getTags(),
    getCollections(),
    getTranslations({ locale, namespace: "admin.itemForm" }),
  ])

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">{t("createTitle")}</h1>
      <ItemForm categories={categories} tags={tags} collections={collections} />
    </div>
  )
}
