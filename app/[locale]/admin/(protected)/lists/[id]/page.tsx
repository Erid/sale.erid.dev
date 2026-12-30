import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { CollectionEditor } from "@/features/collections/collection-editor"
import { getCollection } from "@/features/collections/queries"
import { getItemOptions } from "@/features/items/queries"

type Props = {
  params: Promise<{ locale: Locale; id: string }>
}

export default async function EditListPage({ params }: Props) {
  const { locale, id } = await params
  setRequestLocale(locale)

  const [collection, items, t] = await Promise.all([
    getCollection(id),
    getItemOptions(),
    getTranslations({ locale, namespace: "admin.listEditor" }),
  ])

  if (!collection) notFound()

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title={t("editTitle")} />
      <CollectionEditor collection={collection} items={items} />
    </div>
  )
}
