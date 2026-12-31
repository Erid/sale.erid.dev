"use client"

import { useOptimistic, useTransition } from "react"
import type { Category, Tag } from "@/lib/domain"
import { usePathname, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { CollectionHeader } from "./collection-header"
import { FilterBar } from "./filter-bar"
import { countActiveFilters, filtersToSearchParams, NO_FILTERS, type Filters } from "./filters"
import { ItemMasonry } from "./item-masonry"
import type { CatalogItem, Collection } from "./queries"

interface CollectionPageProps {
  collection: Collection
  items: CatalogItem[]
  filters: Filters
  /** Those of the items in this collection. */
  categories: Category[]
  tags: Tag[]
  crcPerUsd: number
}

/** The address holds the filters and the server applies them; this only sends the buyer's changes. */
export function CollectionPage({
  collection,
  items,
  filters,
  categories,
  tags,
  crcPerUsd,
}: CollectionPageProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  // Shows the choice at once while the server works on the results.
  const [shownFilters, showFilters] = useOptimistic(filters)

  function applyFilters(next: Filters) {
    const params = filtersToSearchParams(next).toString()
    startTransition(() => {
      showFilters(next)
      router.replace(params ? `${pathname}?${params}` : pathname, { scroll: false })
    })
  }

  return (
    <div className="mx-auto max-w-[1440px] px-3 pt-3 pb-8 lg:px-11 lg:pt-6 lg:pb-11">
      <CollectionHeader
        collection={collection}
        matches={countActiveFilters(filters) > 0 ? items.length : null}
      />
      <FilterBar
        filters={shownFilters}
        categories={categories}
        tags={tags}
        showsSold={collection.show_sold_items}
        crcPerUsd={crcPerUsd}
        matches={items.length}
        onChange={(patch) => applyFilters({ ...shownFilters, ...patch })}
        onClear={() => applyFilters(NO_FILTERS)}
      />
      <div
        aria-busy={isPending}
        className={cn("transition-opacity", isPending && "pointer-events-none opacity-60")}
      >
        <ItemMasonry items={items} onClearFilters={() => applyFilters(NO_FILTERS)} />
      </div>
    </div>
  )
}
