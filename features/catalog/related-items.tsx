import { useTranslations } from "next-intl"
import { SectionHeader } from "@/components/section-header"
import { ItemCard } from "./item-card"
import type { CatalogItem } from "./queries"

export function RelatedItems({ items }: { items: CatalogItem[] }) {
  const t = useTranslations("item")
  if (items.length === 0) return null

  return (
    <section className="border-t border-border mt-8 pt-6 lg:mt-12 lg:pt-10">
      <SectionHeader eyebrow={t("relatedEyebrow")} title={t("relatedItems")} className="mb-4" />
      <div className="grid grid-cols-2 items-start gap-2.5 sm:grid-cols-3 lg:gap-3.5 lg:grid-cols-4 xl:grid-cols-6">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}
