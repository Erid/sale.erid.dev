import { getTranslations, setRequestLocale } from "next-intl/server"
import { getPublicLists } from "@/lib/catalog/queries"
import { PublicListCard } from "@/components/catalog/public-list-card"
import { Package } from "lucide-react"
import type { Metadata } from "next"

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "home" })
  return {
    title: t("title"),
    description: t("subtitle"),
  }
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, lists] = await Promise.all([
    getTranslations("home"),
    getPublicLists(),
  ])

  return (
    <div className="container mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("publicLists")}
        </h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </div>

      {lists.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
          <div className="rounded-full bg-muted p-5">
            <Package className="h-10 w-10 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground max-w-xs">{t("listsEmpty")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((list) => (
            <PublicListCard key={list.id} list={list} locale={locale} />
          ))}
        </div>
      )}
    </div>
  )
}
