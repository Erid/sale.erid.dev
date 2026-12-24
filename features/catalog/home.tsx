import { useTranslations } from "next-intl"
import { EmptyState } from "@/components/empty-state"
import { CollectionCard } from "./collection-card"
import type { Collection } from "./queries"

export function Home({ collections }: { collections: Collection[] }) {
  const t = useTranslations("home")

  return (
    <div>
      <section className="relative overflow-hidden border-b border-border/30">
        <div
          className="absolute inset-0 bg-linear-to-br from-linen via-background to-background"
          aria-hidden
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -right-32 h-[500px] w-[500px] rounded-full bg-primary/8 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-amber-warm/20 blur-3xl"
        />
        <div className="relative z-10 container mx-auto px-4 py-16 sm:py-24">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3.5 py-1.5 text-sm font-medium text-primary">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              {t("eyebrow")}
            </div>
            <h1 className="font-serif text-5xl sm:text-6xl font-semibold tracking-tight leading-[1.1] text-foreground">
              {t("publicLists")}
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">
              {t("subtitle")}
            </p>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 sm:py-16">
        {collections.length === 0 ? (
          <EmptyState title={t("listsEmpty")} description={t("listsEmptyHint")} />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((collection, i) => (
              <CollectionCard key={collection.id} collection={collection} featured={i === 0} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
