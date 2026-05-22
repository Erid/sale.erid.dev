import { getTranslations } from "next-intl/server"
import { getRelatedItems } from "@/lib/catalog/queries"
import { ItemCard } from "./item-card"
import { SectionHeader } from "@/components/ui/section-header"
import type { ItemWithDetails } from "@/lib/catalog/types"

interface RelatedItemsProps {
  item: ItemWithDetails
}

export async function RelatedItems({ item }: RelatedItemsProps) {
  const [t, related] = await Promise.all([
    getTranslations("item"),
    getRelatedItems(item, 6),
  ])

  if (related.length === 0) return null

  return (
    <section className="border-t border-border/40 pt-10 mt-12">
      <SectionHeader
        eyebrow={t("relatedEyebrow")}
        title={t("relatedItems")}
        className="mb-6"
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {related.map((relItem) => (
          <ItemCard key={relItem.id} item={relItem} />
        ))}
      </div>
    </section>
  )
}
