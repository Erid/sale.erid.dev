import { getTranslations, setRequestLocale } from "next-intl/server"
import { getAdminItems } from "@/lib/admin/queries"
import { ListEditor } from "@/components/admin/list-editor"

type Props = {
  params: Promise<{ locale: string }>
}

export default async function NewListPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [{ items: allItems }, t] = await Promise.all([
    getAdminItems({ pageSize: 500 }),
    getTranslations({ locale, namespace: "admin.listEditor" }),
  ])

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t("createTitle")}
      </h1>
      <ListEditor
        mode="create"
        initialItemIds={[]}
        allItems={allItems}
        locale={locale}
      />
    </div>
  )
}
