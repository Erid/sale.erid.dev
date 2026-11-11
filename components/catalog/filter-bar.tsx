"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations, useLocale } from "next-intl"
import { SlidersHorizontal, X, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { countActiveFilters } from "@/lib/catalog/filters"
import { pickLocalized } from "@/lib/i18n/localized"
import type { Category, Tag, FilterState, Condition } from "@/lib/catalog/types"

const CONDITIONS: Condition[] = [
  "new",
  "like_new",
  "excellent",
  "good",
  "fair",
  "needs_repair",
]

interface FilterBarProps {
  filters: FilterState
  categories: Category[]
  tags: Tag[]
  showSoldToggle: boolean
  onChange: (patch: Partial<FilterState>) => void
  onClear: () => void
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

function FilterControls({
  filters,
  categories,
  tags,
  showSoldToggle,
  onChange,
  onClear,
}: FilterBarProps) {
  const t = useTranslations("catalog")
  const tItem = useTranslations("item.condition")
  const locale = useLocale() as "en" | "es"
  const [searchInput, setSearchInput] = useState(filters.q)
  const debouncedSearch = useDebounce(searchInput, 250)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    onChange({ q: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  // Sync external filter.q resets back to search input — adjusted during
  // render (React's documented pattern for "adjusting state when a prop
  // changes") instead of in an effect, so it doesn't cost an extra render.
  const [prevFiltersQ, setPrevFiltersQ] = useState(filters.q)
  if (filters.q !== prevFiltersQ) {
    setPrevFiltersQ(filters.q)
    setSearchInput(filters.q)
  }

  const activeCount = countActiveFilters(filters)

  return (
    <div className="flex flex-col gap-3">
      {/* Search */}
      <div className="relative">
        <Input
          placeholder={t("search")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="pr-8"
        />
        {searchInput && (
          <button
            onClick={() => {
              setSearchInput("")
              onChange({ q: "" })
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 min-h-8 min-w-8 flex items-center justify-center"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Category */}
      <Select
        value={filters.category || "_all"}
        onValueChange={(v) =>
          onChange({ category: !v || v === "_all" ? "" : v })
        }
      >
        <SelectTrigger>
          <SelectValue placeholder={t("allCategories")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="_all">{t("allCategories")}</SelectItem>
          {categories.map((c) => (
            <SelectItem key={c.id} value={c.slug}>
              {pickLocalized(c, locale)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Condition */}
      <Select
        value={filters.condition || "_all"}
        onValueChange={(v) =>
          onChange({ condition: !v || v === "_all" ? "" : (v as Condition) })
        }
      >
        <SelectTrigger>
          <SelectValue placeholder={t("allConditions")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="_all">{t("allConditions")}</SelectItem>
          {CONDITIONS.map((c) => (
            <SelectItem key={c} value={c}>
              {tItem(c)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Tags multi-select */}
      {tags.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="outline" className="justify-start font-normal">
              {filters.tags.length > 0 ? (
                <span className="truncate">
                  {filters.tags
                    .map((slug) => {
                      const tag = tags.find((t) => t.slug === slug)
                      return tag ? pickLocalized(tag, locale) : slug
                    })
                    .filter(Boolean)
                    .join(", ")}
                </span>
              ) : (
                <span className="text-muted-foreground">{t("tags")}</span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            {tags.map((tag) => (
              <DropdownMenuCheckboxItem
                key={tag.id}
                checked={filters.tags.includes(tag.slug)}
                onCheckedChange={(checked) => {
                  const next = checked
                    ? [...filters.tags, tag.slug]
                    : filters.tags.filter((s) => s !== tag.slug)
                  onChange({ tags: next })
                }}
              >
                {pickLocalized(tag, locale)}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* USD price range */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">{t("priceUsdRange")}</p>
        <div className="flex gap-2">
          <Input
            type="number"
            min={0}
            placeholder={t("minPrice")}
            value={filters.minPriceUsd === "" ? "" : String(filters.minPriceUsd)}
            onChange={(e) =>
              onChange({
                minPriceUsd: e.target.value === "" ? "" : Number(e.target.value),
              })
            }
            className="w-full"
          />
          <Input
            type="number"
            min={0}
            placeholder={t("maxPrice")}
            value={filters.maxPriceUsd === "" ? "" : String(filters.maxPriceUsd)}
            onChange={(e) =>
              onChange({
                maxPriceUsd: e.target.value === "" ? "" : Number(e.target.value),
              })
            }
            className="w-full"
          />
        </div>
      </div>

      {/* CRC price range */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">{t("priceCrcRange")}</p>
        <div className="flex gap-2">
          <Input
            type="number"
            min={0}
            placeholder={t("minPrice")}
            value={filters.minPriceCrc === "" ? "" : String(filters.minPriceCrc)}
            onChange={(e) =>
              onChange({
                minPriceCrc: e.target.value === "" ? "" : Number(e.target.value),
              })
            }
            className="w-full"
          />
          <Input
            type="number"
            min={0}
            placeholder={t("maxPrice")}
            value={filters.maxPriceCrc === "" ? "" : String(filters.maxPriceCrc)}
            onChange={(e) =>
              onChange({
                maxPriceCrc: e.target.value === "" ? "" : Number(e.target.value),
              })
            }
            className="w-full"
          />
        </div>
      </div>

      {/* Show sold toggle */}
      {showSoldToggle && (
        <Button
          variant={filters.showSold ? "default" : "outline"}
          size="sm"
          onClick={() => onChange({ showSold: !filters.showSold })}
          className="justify-start"
        >
          {filters.showSold ? (
            <>
              <Check className="mr-2 h-3.5 w-3.5" />
              {t("hideSold")}
            </>
          ) : (
            t("showSold")
          )}
        </Button>
      )}

      {/* Clear */}
      {activeCount > 0 && (
        <Button variant="ghost" size="sm" onClick={onClear} className="mt-1">
          <X className="mr-2 h-3.5 w-3.5" />
          {t("clearFilters")}
        </Button>
      )}
    </div>
  )
}

export function FilterBar(props: FilterBarProps) {
  const t = useTranslations("catalog")
  const activeCount = countActiveFilters(props.filters)

  return (
    <>
      {/* Desktop: inline sidebar strip */}
      <div className="hidden md:block">
        <FilterControls {...props} />
      </div>

      {/* Mobile: Sheet trigger */}
      <div className="flex items-center gap-2 md:hidden">
        <div className="flex-1">
          <Input
            placeholder={t("search")}
            value={props.filters.q}
            onChange={(e) => props.onChange({ q: e.target.value })}
          />
        </div>
        <Sheet>
          <SheetTrigger className="relative shrink-0 inline-flex items-center justify-center rounded-lg border border-border bg-background p-2.5 text-sm hover:bg-muted transition-colors min-h-11 min-w-11">
            <SlidersHorizontal className="h-4 w-4" />
            {activeCount > 0 && (
              <Badge className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full p-0 flex items-center justify-center text-[10px]">
                {activeCount}
              </Badge>
            )}
          </SheetTrigger>
          <SheetContent side="right" className="w-80 overflow-y-auto">
            <SheetHeader className="mb-4">
              <SheetTitle>{t("filters")}</SheetTitle>
            </SheetHeader>
            <FilterControls {...props} />
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}
