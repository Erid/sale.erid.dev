import { getTranslations, setRequestLocale } from "next-intl/server"
import { getAdminItems } from "@/lib/admin/queries"
import { CollectionEditor } from "@/features/collections/collection-editor"

type Props = {
  params: Promise<{ locale: string }>
}

export default async function NewListPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [{ items }, t] = await Promise.all([
    getAdminItems({ pageSize: 500 }),
    getTranslations({ locale, namespace: "admin.listEditor" }),
  ])

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">{t("createTitle")}</h1>
      <CollectionEditor items={items} />
    </div>
  )
}
