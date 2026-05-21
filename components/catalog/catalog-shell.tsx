"use client"

import { useState, useTransition, useCallback } from "react"
import { useRouter, usePathname } from "@/i18n/navigation"
import { createClient } from "@/lib/supabase/client"
import { FilterBar } from "./filter-bar"
import { ItemMasonry } from "./item-masonry"
import { filtersToSearchParams } from "@/lib/catalog/filters"
import { DEFAULT_FILTERS } from "@/lib/catalog/types"
import type {
  Category,
  FilterState,
  ItemWithDetails,
  Tag,
} from "@/lib/catalog/types"
import { getImagePublicUrl } from "@/lib/catalog/image"

interface CatalogShellProps {
  listSlug: string
  listShowSoldItems: boolean
  initialItems: ItemWithDetails[]
  initialFilters: FilterState
  categories: Category[]
  tags: Tag[]
}

export function CatalogShell({
  listSlug,
  listShowSoldItems,
  initialItems,
  initialFilters,
  categories,
  tags,
}: CatalogShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [filters, setFilters] = useState<FilterState>(initialFilters)
  const [items, setItems] = useState<ItemWithDetails[]>(initialItems)
  const [isPending, startTransition] = useTransition()

  const applyFilters = useCallback(
    async (nextFilters: FilterState) => {
      // Update URL for shareability
      const params = filtersToSearchParams(nextFilters)
      startTransition(() => {
        router.replace(
          params.toString() ? `${pathname}?${params.toString()}` : pathname,
          { scroll: false }
        )
      })

      // Optimistic client fetch (faster than waiting for RSC navigation)
      const supabase = createClient()
      let query = supabase.rpc("search_items", {
        query: nextFilters.q || null,
        list_slug: listSlug,
      })

      if (nextFilters.condition) {
        query = query.eq("condition", nextFilters.condition)
      }
      if (nextFilters.availability !== "all") {
        query = query.eq("availability_status", nextFilters.availability)
      } else if (!nextFilters.showSold && !listShowSoldItems) {
        query = query.neq("availability_status", "sold")
      }
      if (nextFilters.minPriceUsd !== "" || nextFilters.maxPriceUsd !== "" || nextFilters.minPriceCrc !== "" || nextFilters.maxPriceCrc !== "") {
        const usdActive = nextFilters.minPriceUsd !== "" || nextFilters.maxPriceUsd !== ""
        const crcActive = nextFilters.minPriceCrc !== "" || nextFilters.maxPriceCrc !== ""

        const usdMin = usdActive && nextFilters.minPriceUsd !== "" ? Number(nextFilters.minPriceUsd) : null
        const usdMax = usdActive && nextFilters.maxPriceUsd !== "" ? Number(nextFilters.maxPriceUsd) : null
        const crcMin = crcActive && nextFilters.minPriceCrc !== "" ? Number(nextFilters.minPriceCrc) : null
        const crcMax = crcActive && nextFilters.maxPriceCrc !== "" ? Number(nextFilters.maxPriceCrc) : null

        const usdParts: string[] = ["currency.eq.USD"]
        if (usdMin !== null) usdParts.push(`price.gte.${usdMin}`)
        if (usdMax !== null) usdParts.push(`price.lte.${usdMax}`)

        const crcParts: string[] = ["currency.eq.CRC"]
        if (crcMin !== null) crcParts.push(`price.gte.${crcMin}`)
        if (crcMax !== null) crcParts.push(`price.lte.${crcMax}`)

        if (usdActive && crcActive) {
          query = query.or(`and(${usdParts.join(",")}),and(${crcParts.join(",")})`)
        } else if (usdActive) {
          query = query.or(`and(${usdParts.join(",")}),currency.eq.CRC`)
        } else {
          query = query.or(`and(${crcParts.join(",")}),currency.eq.USD`)
        }
      }

      const { data: rawItems } = await query
      if (!rawItems) return

      // Batch fetch images for returned items
      const itemIds = rawItems.map((i: { id: string }) => i.id)
      if (itemIds.length === 0) {
        setItems([])
        return
      }

      const [imagesRes, tagsRes] = await Promise.all([
        supabase
          .from("item_images")
          .select("*")
          .in("item_id", itemIds)
          .order("sort_order"),
        supabase
          .from("item_tags")
          .select("item_id, tags(id, name, slug)")
          .in("item_id", itemIds),
      ])

      const imagesByItemId = new Map<string, ItemWithDetails["images"]>()
      for (const img of imagesRes.data ?? []) {
        if (!imagesByItemId.has(img.item_id))
          imagesByItemId.set(img.item_id, [])
        imagesByItemId.get(img.item_id)!.push(img)
      }

      const tagsByItemId = new Map<string, Tag[]>()
      for (const row of tagsRes.data ?? []) {
        const r = row as unknown as { item_id: string; tags: Tag | null }
        if (!tagsByItemId.has(r.item_id)) tagsByItemId.set(r.item_id, [])
        if (r.tags) tagsByItemId.get(r.item_id)!.push(r.tags)
      }

      let enriched = rawItems.map((item: ItemWithDetails) => ({
        ...item,
        images: imagesByItemId.get(item.id) ?? [],
        tags: tagsByItemId.get(item.id) ?? [],
        category: null,
      }))

      // Client-side tag filter (can't push OR arrays easily to the RPC chain)
      if (nextFilters.tags.length > 0) {
        enriched = enriched.filter((item: ItemWithDetails) =>
          nextFilters.tags.every((tagSlug) =>
            item.tags.some((t) => t.slug === tagSlug)
          )
        )
      }

      // Client-side category filter
      if (nextFilters.category) {
        enriched = enriched.filter((item: ItemWithDetails) => {
          const found = initialItems.find((ii) => ii.id === item.id)
          return found ? found.category?.slug === nextFilters.category : true
        })
      }

      setItems(enriched)
    },
    [listSlug, listShowSoldItems, pathname, router, initialItems]
  )

  const handleFilterChange = useCallback(
    (patch: Partial<FilterState>) => {
      const next = { ...filters, ...patch }
      setFilters(next)
      applyFilters(next)
    },
    [filters, applyFilters]
  )

  const handleClear = useCallback(() => {
    const cleared: FilterState = {
      ...DEFAULT_FILTERS,
      showSold: !listShowSoldItems ? false : DEFAULT_FILTERS.showSold,
    }
    setFilters(cleared)
    applyFilters(cleared)
  }, [listShowSoldItems, applyFilters])

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex gap-6">
        {/* Desktop sidebar filters */}
        <aside className="hidden md:block w-56 shrink-0">
          <div className="sticky top-20">
            <FilterBar
              filters={filters}
              categories={categories}
              tags={tags}
              showSoldToggle={listShowSoldItems}
              onChange={handleFilterChange}
              onClear={handleClear}
            />
          </div>
        </aside>

        {/* Main grid */}
        <div className="flex-1 min-w-0">
          {/* Mobile filter bar (inline search + sheet trigger) */}
          <div className="mb-4 md:hidden">
            <FilterBar
              filters={filters}
              categories={categories}
              tags={tags}
              showSoldToggle={listShowSoldItems}
              onChange={handleFilterChange}
              onClear={handleClear}
            />
          </div>

          <div
            className={
              isPending
                ? "opacity-60 pointer-events-none transition-opacity"
                : ""
            }
          >
            <ItemMasonry items={items} onClearFilters={handleClear} />
          </div>
        </div>
      </div>
    </div>
  )
}
