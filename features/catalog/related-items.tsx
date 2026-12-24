import { useTranslations } from "next-intl"
import { SectionHeader } from "@/components/ui/section-header"
import { ItemCard } from "./item-card"
import type { CatalogItem } from "./queries"

export function RelatedItems({ items }: { items: CatalogItem[] }) {
  const t = useTranslations("item")
  if (items.length === 0) return null

  return (
    <section className="border-t border-border/40 pt-10 mt-12">
      <SectionHeader eyebrow={t("relatedEyebrow")} title={t("relatedItems")} className="mb-6" />
      <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}
