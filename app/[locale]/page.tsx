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
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/40 bg-gradient-to-br from-background via-background to-primary/5">
        {/* Decorative blob */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 -left-16 h-72 w-72 rounded-full bg-primary/8 blur-3xl"
        />

        <div className="container mx-auto px-4 py-16 sm:py-24 relative z-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-5">
              <span className="h-2 w-2 rounded-full bg-primary" />
              {t("title")}
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-foreground">
              {t("publicLists")}
            </h1>
            <p className="mt-4 text-lg text-muted-foreground leading-relaxed max-w-xl">
              {t("subtitle")}
            </p>
          </div>
        </div>
      </section>

      {/* Collections grid */}
      <section className="container mx-auto px-4 py-12">
        {lists.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="rounded-full bg-muted p-6">
              <Package className="h-12 w-12 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground max-w-xs text-lg">
              {t("listsEmpty")}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((list) => (
              <PublicListCard key={list.id} list={list} locale={locale} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
