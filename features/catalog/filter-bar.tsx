"use client"

import { useLocale, useTranslations } from "next-intl"
import { SlidersHorizontal, X } from "lucide-react"
import { SearchBox } from "@/components/search-box"
import { Badge } from "@/components/ui/badge"
import { Chip } from "@/components/ui/chip"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { Category, Tag } from "@/lib/domain"
import { pickLocalized } from "@/i18n/localized"
import { FilterPanel } from "./filter-panel"
import { countActiveFilters, hasPriceFilter, NO_PRICES, type Filters } from "./filters"

export interface FilterProps {
  filters: Filters
  categories: Category[]
  tags: Tag[]
  /** Whether the collection includes sold items, and so can be filtered by them. */
  showsSold: boolean
  onChange: (patch: Partial<Filters>) => void
  onClear: () => void
}

/** Search and the first categories are always at hand; the panel holds every filter. */
export function FilterBar(props: FilterProps) {
  const { filters, categories, onChange } = props
  const t = useTranslations("catalog")
  const locale = useLocale()
  const activeCount = countActiveFilters(filters)

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <SearchBox placeholder={t("search")} value={filters.q} onSearch={(q) => onChange({ q })} />

        <div className="hidden md:flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categories.slice(0, 4).map(({ slug, ...category }) => {
            const active = filters.category === slug
            return (
              <Chip
                key={slug}
                active={active}
                onClick={() => onChange({ category: active ? "" : slug })}
              >
                {pickLocalized(category, locale)}
              </Chip>
            )
          })}
        </div>

        <Sheet onOpenChange={(open) => !open && finishTyping()}>
          <SheetTrigger className="relative inline-flex items-center justify-center gap-1.5 h-9 w-9 md:w-auto md:px-3.5 rounded-full border border-border bg-card text-sm font-medium hover:bg-muted transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            <SlidersHorizontal className="h-4 w-4" />
            <span className="sr-only md:not-sr-only">{t("filters")}</span>
            {activeCount > 0 && (
              // The pills below say which ones.
              <Badge
                aria-hidden
                className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full p-0 flex items-center justify-center text-[9px] bg-primary text-primary-foreground border-0 leading-none"
              >
                {activeCount}
              </Badge>
            )}
          </SheetTrigger>
          <SheetContent side="right" className="w-80 overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="font-serif">{t("filters")}</SheetTitle>
            </SheetHeader>
            <FilterPanel {...props} />
          </SheetContent>
        </Sheet>
      </div>

      <ActiveFilters {...props} />
    </div>
  )
}

/** The panel disappears without a blur event, which is what sends a price still being typed. */
function finishTyping() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

/** One removable pill for each filter in use. The search box already shows the search. */
function ActiveFilters({ filters, categories, tags, onChange, onClear }: FilterProps) {
  const t = useTranslations("catalog")
  const tItem = useTranslations("item")
  const locale = useLocale()

  const active: { key: string; label: string; without: Partial<Filters> }[] = []
  const category = categories.find(({ slug }) => slug === filters.category)
  if (category) {
    active.push({
      key: "category",
      label: pickLocalized(category, locale),
      without: { category: "" },
    })
  }
  if (filters.condition) {
    const label = tItem(`condition.${filters.condition}`)
    active.push({ key: "condition", label, without: { condition: null } })
  }
  if (filters.availability) {
    const label = tItem(`availability.${filters.availability}`)
    active.push({ key: "availability", label, without: { availability: null } })
  }
  for (const tag of tags.filter(({ slug }) => filters.tags.includes(slug))) {
    active.push({
      key: `tag-${tag.slug}`,
      label: pickLocalized(tag, locale),
      without: { tags: filters.tags.filter((slug) => slug !== tag.slug) },
    })
  }
  if (hasPriceFilter(filters)) {
    active.push({ key: "price", label: t("priceRange"), without: NO_PRICES })
  }
  if (active.length === 0) return null

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {active.map(({ key, label, without }) => (
        <span
          key={key}
          className="inline-flex items-center gap-1 rounded-full bg-primary/8 text-primary border border-primary/15 px-2.5 py-0.5 text-xs font-medium"
        >
          {label}
          <button
            type="button"
            onClick={() => onChange(without)}
            className="ml-0.5 hover:opacity-70 transition-opacity"
            aria-label={t("removeFilter", { name: label })}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      {active.length > 1 && (
        <button
          type="button"
          onClick={onClear}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {t("clearFilters")}
        </button>
      )}
    </div>
  )
}
