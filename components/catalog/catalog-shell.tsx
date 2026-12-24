"use client"

import { useOptimistic, useTransition } from "react"
import { useRouter, usePathname } from "@/i18n/navigation"
import { FilterPills } from "./filter-pills"
import { ItemMasonry } from "./item-masonry"
import { filtersToSearchParams } from "@/lib/catalog/filters"
import { DEFAULT_FILTERS } from "@/lib/catalog/types"
import type { Category, FilterState, ItemWithDetails, Tag } from "@/lib/catalog/types"

interface CatalogShellProps {
  items: ItemWithDetails[]
  filters: FilterState
  categories: Category[]
  tags: Tag[]
}

/** The URL holds the filters and the server applies them; this only sends the buyer's changes. */
export function CatalogShell({ items, filters, categories, tags }: CatalogShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  // Shows the choice at once while the server works on the results.
  const [shownFilters, showFilters] = useOptimistic(filters)

  function applyFilters(next: FilterState) {
    const params = filtersToSearchParams(next).toString()
    startTransition(() => {
      showFilters(next)
      router.replace(params ? `${pathname}?${params}` : pathname, { scroll: false })
    })
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {/* Sticky filter bar */}
      <div className="sticky top-16 z-30 -mx-4 px-4 py-2.5 mb-5 bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75 border-b border-border/30">
        <FilterPills
          filters={shownFilters}
          categories={categories}
          tags={tags}
          onChange={(patch) => applyFilters({ ...shownFilters, ...patch })}
          onClear={() => applyFilters(DEFAULT_FILTERS)}
        />
      </div>

      {/* Items grid */}
      <div
        className={
          isPending
            ? "opacity-60 pointer-events-none transition-opacity duration-200"
            : "transition-opacity duration-200"
        }
      >
        <ItemMasonry items={items} onClearFilters={() => applyFilters(DEFAULT_FILTERS)} />
      </div>
    </div>
  )
}
