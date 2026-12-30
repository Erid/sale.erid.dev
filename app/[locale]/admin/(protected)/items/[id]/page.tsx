import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { getItem } from "@/features/items/queries"
import { getCategories, getTags } from "@/features/taxonomy/queries"
import { getCollections } from "@/features/collections/queries"
import { ItemForm } from "@/features/items/item-form"

type Props = {
  params: Promise<{ locale: Locale; id: string }>
}

export default async function EditItemPage({ params }: Props) {
  const { locale, id } = await params
  setRequestLocale(locale)

  const [item, categories, tags, collections, t] = await Promise.all([
    getItem(id),
    getCategories(),
    getTags(),
    getCollections(),
    getTranslations({ locale, namespace: "admin.itemForm" }),
  ])

  if (!item) notFound()

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title={t("editTitle")} />
      <ItemForm item={item} categories={categories} tags={tags} collections={collections} />
    </div>
  )
}
