"use client"

import { useOptimistic, useTransition } from "react"
import type { Category, Tag } from "@/lib/domain"
import { usePathname, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { CollectionHeader } from "./collection-header"
import { FilterBar } from "./filter-bar"
import { filtersToSearchParams, NO_FILTERS, type Filters } from "./filters"
import { ItemMasonry } from "./item-masonry"
import type { CatalogItem, Collection } from "./queries"

interface CollectionPageProps {
  collection: Collection
  items: CatalogItem[]
  filters: Filters
  categories: Category[]
  tags: Tag[]
}

/** The address holds the filters and the server applies them; this only sends the buyer's changes. */
export function CollectionPage({
  collection,
  items,
  filters,
  categories,
  tags,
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
    <div>
      <CollectionHeader collection={collection} />
      <div className="container mx-auto px-4 py-6">
        <div className="sticky top-16 z-30 -mx-4 px-4 py-2.5 mb-5 bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75 border-b border-border/30">
          <FilterBar
            filters={shownFilters}
            categories={categories}
            tags={tags}
            showsSold={collection.show_sold_items}
            onChange={(patch) => applyFilters({ ...shownFilters, ...patch })}
            onClear={() => applyFilters(NO_FILTERS)}
          />
        </div>
        <div
          aria-busy={isPending}
          className={cn(
            "transition-opacity duration-200",
            isPending && "opacity-60 pointer-events-none",
          )}
        >
          <ItemMasonry items={items} onClearFilters={() => applyFilters(NO_FILTERS)} />
        </div>
      </div>
    </div>
  )
}
