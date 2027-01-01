import { useTranslations } from "next-intl"
import type { Collection } from "./queries"

interface CollectionHeaderProps {
  collection: Collection
  /** How many items match the filters, or null without filters. */
  matches: number | null
}

export function CollectionHeader({ collection, matches }: CollectionHeaderProps) {
  const t = useTranslations()
  const total = collection.item_count

  return (
    <div className="flex items-baseline justify-between gap-2.5 pb-0.5">
      <div className="min-w-0">
        <h1 className="text-[21px] leading-[1.15] font-extrabold wrap-break-word lg:text-[28px]">
          {collection.name}
        </h1>
        {collection.description && (
          <p className="mt-0.5 max-w-3xl text-[12.5px] text-muted-foreground lg:text-sm">
            {collection.description}
          </p>
        )}
      </div>
      <p
        aria-live="polite"
        className="shrink-0 font-mono text-[11.5px] whitespace-nowrap text-muted-foreground"
      >
        {matches === null
          ? t("home.itemCount", { count: total })
          : t("catalog.filteredCount", { shown: matches, total })}
      </p>
    </div>
  )
}
