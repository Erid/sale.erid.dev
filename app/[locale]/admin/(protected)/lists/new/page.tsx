import type { Locale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { PageHeader } from "@/components/page-header"
import { getItemOptions } from "@/features/items/queries"
import { CollectionEditor } from "@/features/collections/collection-editor"

type Props = {
  params: Promise<{ locale: Locale }>
}

export default async function NewListPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [items, t] = await Promise.all([
    getItemOptions(),
    getTranslations({ locale, namespace: "admin.listEditor" }),
  ])

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title={t("createTitle")} />
      <CollectionEditor items={items} />
    </div>
  )
}
