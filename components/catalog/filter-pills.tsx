"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations, useLocale } from "next-intl"
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  DollarSign,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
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
import { cn } from "@/lib/utils"

const CONDITIONS: Condition[] = [
  "new",
  "like_new",
  "excellent",
  "good",
  "fair",
  "needs_repair",
]

interface FilterPillsProps {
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

function PricePopover({
  filters,
  onChange,
}: {
  filters: FilterState
  onChange: (patch: Partial<FilterState>) => void
}) {
  const t = useTranslations("catalog")
  const hasPriceFilter =
    filters.minPriceUsd !== "" ||
    filters.maxPriceUsd !== "" ||
    filters.minPriceCrc !== "" ||
    filters.maxPriceCrc !== ""

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all shrink-0",
          hasPriceFilter
            ? "bg-primary text-primary-foreground border-primary shadow-sm"
            : "border-border bg-background hover:bg-muted"
        )}
      >
        <DollarSign className="h-3.5 w-3.5" />
        {t("priceRange")}
        {hasPriceFilter && (
          <span className="ml-0.5 inline-flex items-center justify-center rounded-full bg-primary-foreground/20 h-4 w-4 text-[10px] font-bold">
            ✓
          </span>
        )}
        <ChevronDown className="h-3 w-3 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-72 p-4 space-y-4" align="start">
        {/* USD */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("priceUsdRange")}
          </p>
          <div className="flex gap-2">
            <Input
              type="number"
              min={0}
              placeholder={t("minPrice")}
              value={filters.minPriceUsd === "" ? "" : String(filters.minPriceUsd)}
              onChange={(e) =>
                onChange({ minPriceUsd: e.target.value === "" ? "" : Number(e.target.value) })
              }
              className="h-8 text-sm"
            />
            <Input
              type="number"
              min={0}
              placeholder={t("maxPrice")}
              value={filters.maxPriceUsd === "" ? "" : String(filters.maxPriceUsd)}
              onChange={(e) =>
                onChange({ maxPriceUsd: e.target.value === "" ? "" : Number(e.target.value) })
              }
              className="h-8 text-sm"
            />
          </div>
        </div>
        {/* CRC */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("priceCrcRange")}
          </p>
          <div className="flex gap-2">
            <Input
              type="number"
              min={0}
              placeholder={t("minPrice")}
              value={filters.minPriceCrc === "" ? "" : String(filters.minPriceCrc)}
              onChange={(e) =>
                onChange({ minPriceCrc: e.target.value === "" ? "" : Number(e.target.value) })
              }
              className="h-8 text-sm"
            />
            <Input
              type="number"
              min={0}
              placeholder={t("maxPrice")}
              value={filters.maxPriceCrc === "" ? "" : String(filters.maxPriceCrc)}
              onChange={(e) =>
                onChange({ maxPriceCrc: e.target.value === "" ? "" : Number(e.target.value) })
              }
              className="h-8 text-sm"
            />
          </div>
        </div>
        {hasPriceFilter && (
          <button
            className="w-full inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            onClick={() =>
              onChange({
                minPriceUsd: "",
                maxPriceUsd: "",
                minPriceCrc: "",
                maxPriceCrc: "",
              })
            }
          >
            <X className="h-3.5 w-3.5 mr-1" />
            Clear prices
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}

function FilterControls({
  filters,
  categories,
  tags,
  showSoldToggle,
  onChange,
  onClear,
  compact = false,
}: FilterPillsProps & { compact?: boolean }) {
  const t = useTranslations("catalog")
  const tItem = useTranslations("item.condition")
  const locale = useLocale() as "en" | "es"
  const activeCount = countActiveFilters(filters)

  return (
    <div className={cn("space-y-4", compact && "space-y-3")}>
      {/* Category */}
      {categories.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("category")}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onChange({ category: "" })}
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                !filters.category
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border bg-background hover:bg-muted"
              )}
            >
              {t("allCategories")}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() =>
                  onChange({
                    category: filters.category === c.slug ? "" : c.slug,
                  })
                }
                className={cn(
                  "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                  filters.category === c.slug
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border bg-background hover:bg-muted"
                )}
              >
                {pickLocalized(c, locale)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Condition */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("condition")}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onChange({ condition: "" })}
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
              !filters.condition
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border bg-background hover:bg-muted"
            )}
          >
            {t("allConditions")}
          </button>
          {CONDITIONS.map((c) => (
            <button
              key={c}
              onClick={() =>
                onChange({
                  condition: filters.condition === c ? "" : c,
                })
              }
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                filters.condition === c
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border bg-background hover:bg-muted"
              )}
            >
              {tItem(c)}
            </button>
          ))}
        </div>
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("tags")}
          </p>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const active = filters.tags.includes(tag.slug)
              return (
                <button
                  key={tag.id}
                  onClick={() => {
                    const next = active
                      ? filters.tags.filter((s) => s !== tag.slug)
                      : [...filters.tags, tag.slug]
                    onChange({ tags: next })
                  }}
                  className={cn(
                    "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border bg-background hover:bg-muted"
                  )}
                >
                  {pickLocalized(tag, locale)}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Price */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("priceRange")}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">{t("priceUsdRange")}</p>
            <div className="flex gap-1.5">
              <Input
                type="number"
                min={0}
                placeholder={t("minPrice")}
                value={filters.minPriceUsd === "" ? "" : String(filters.minPriceUsd)}
                onChange={(e) =>
                  onChange({ minPriceUsd: e.target.value === "" ? "" : Number(e.target.value) })
                }
                className="h-8 text-sm"
              />
              <Input
                type="number"
                min={0}
                placeholder={t("maxPrice")}
                value={filters.maxPriceUsd === "" ? "" : String(filters.maxPriceUsd)}
                onChange={(e) =>
                  onChange({ maxPriceUsd: e.target.value === "" ? "" : Number(e.target.value) })
                }
                className="h-8 text-sm"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">{t("priceCrcRange")}</p>
            <div className="flex gap-1.5">
              <Input
                type="number"
                min={0}
                placeholder={t("minPrice")}
                value={filters.minPriceCrc === "" ? "" : String(filters.minPriceCrc)}
                onChange={(e) =>
                  onChange({ minPriceCrc: e.target.value === "" ? "" : Number(e.target.value) })
                }
                className="h-8 text-sm"
              />
              <Input
                type="number"
                min={0}
                placeholder={t("maxPrice")}
                value={filters.maxPriceCrc === "" ? "" : String(filters.maxPriceCrc)}
                onChange={(e) =>
                  onChange({ maxPriceCrc: e.target.value === "" ? "" : Number(e.target.value) })
                }
                className="h-8 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Show sold toggle */}
      {showSoldToggle && (
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={() => onChange({ showSold: !filters.showSold })}
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
              filters.showSold
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border bg-background hover:bg-muted"
            )}
          >
            {filters.showSold ? t("hideSold") : t("showSold")}
          </button>
        </div>
      )}

      {/* Clear all */}
      {activeCount > 0 && (
        <button
          onClick={onClear}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <X className="h-3.5 w-3.5" />
          {t("clearFilters")}
        </button>
      )}
    </div>
  )
}

export function FilterPills(props: FilterPillsProps) {
  const t = useTranslations("catalog")
  const tItem = useTranslations("item.condition")
  const locale = useLocale() as "en" | "es"
  const activeCount = countActiveFilters(props.filters)

  const [searchInput, setSearchInput] = useState(props.filters.q)
  const debouncedSearch = useDebounce(searchInput, 250)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    props.onChange({ q: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (props.filters.q !== searchInput) setSearchInput(props.filters.q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.filters.q])

  // Active filter chips for display
  const activeFilterChips: { key: string; label: string; onRemove: () => void }[] = []

  if (props.filters.category) {
    const cat = props.categories.find((c) => c.slug === props.filters.category)
    if (cat) {
      activeFilterChips.push({
        key: "category",
        label: pickLocalized(cat, locale),
        onRemove: () => props.onChange({ category: "" }),
      })
    }
  }
  if (props.filters.condition) {
    activeFilterChips.push({
      key: "condition",
      label: tItem(props.filters.condition),
      onRemove: () => props.onChange({ condition: "" }),
    })
  }
  for (const tagSlug of props.filters.tags) {
    const tag = props.tags.find((t) => t.slug === tagSlug)
    if (tag) {
      activeFilterChips.push({
        key: `tag-${tagSlug}`,
        label: pickLocalized(tag, locale),
        onRemove: () =>
          props.onChange({
            tags: props.filters.tags.filter((s) => s !== tagSlug),
          }),
      })
    }
  }
  const hasPriceFilter =
    props.filters.minPriceUsd !== "" ||
    props.filters.maxPriceUsd !== "" ||
    props.filters.minPriceCrc !== "" ||
    props.filters.maxPriceCrc !== ""
  if (hasPriceFilter) {
    activeFilterChips.push({
      key: "price",
      label: t("priceRange"),
      onRemove: () =>
        props.onChange({
          minPriceUsd: "",
          maxPriceUsd: "",
          minPriceCrc: "",
          maxPriceCrc: "",
        }),
    })
  }

  return (
    <div className="space-y-3">
      {/* Top bar: search + chips + mobile sheet trigger */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder={t("search")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full h-10 rounded-full border border-border bg-background pl-9 pr-8 text-sm outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring transition-all"
          />
          {searchInput && (
            <button
              onClick={() => {
                setSearchInput("")
                props.onChange({ q: "" })
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Desktop: horizontal chip pills */}
        <div className="hidden md:flex items-center gap-2 flex-wrap">
          {/* Category quick-select pills (first 4) */}
          {props.categories.slice(0, 4).map((c) => (
            <button
              key={c.id}
              onClick={() =>
                props.onChange({
                  category: props.filters.category === c.slug ? "" : c.slug,
                })
              }
              className={cn(
                "inline-flex items-center rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all",
                props.filters.category === c.slug
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "border-border bg-background hover:bg-muted hover:border-border/80"
              )}
            >
              {pickLocalized(c, locale)}
            </button>
          ))}

          {/* Condition popover */}
          <Popover>
            <PopoverTrigger
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all",
                props.filters.condition
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "border-border bg-background hover:bg-muted"
              )}
            >
              {props.filters.condition
                ? tItem(props.filters.condition)
                : t("allConditions")}
              <ChevronDown className="h-3 w-3 opacity-50" />
            </PopoverTrigger>
            <PopoverContent className="w-56 p-3" align="start">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => props.onChange({ condition: "" })}
                  className={cn(
                    "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                    !props.filters.condition
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border bg-background hover:bg-muted"
                  )}
                >
                  {t("allConditions")}
                </button>
                {CONDITIONS.map((c) => (
                  <button
                    key={c}
                    onClick={() =>
                      props.onChange({
                        condition: props.filters.condition === c ? "" : c,
                      })
                    }
                    className={cn(
                      "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                      props.filters.condition === c
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border bg-background hover:bg-muted"
                    )}
                  >
                    {tItem(c)}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Price popover */}
          <PricePopover filters={props.filters} onChange={props.onChange} />

          {/* Show sold */}
          {props.showSoldToggle && (
            <button
              onClick={() => props.onChange({ showSold: !props.filters.showSold })}
              className={cn(
                "inline-flex items-center rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all",
                props.filters.showSold
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border bg-background hover:bg-muted"
              )}
            >
              {props.filters.showSold ? t("hideSold") : t("showSold")}
            </button>
          )}
        </div>

        {/* Mobile: Filters sheet trigger */}
        <Sheet>
          <SheetTrigger className="relative md:hidden inline-flex items-center justify-center h-10 w-10 rounded-full border border-border bg-background hover:bg-muted transition-colors shrink-0">
              <SlidersHorizontal className="h-4 w-4" />
              {activeCount > 0 && (
                <Badge className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px] bg-primary text-primary-foreground border-0">
                  {activeCount}
                </Badge>
              )}
          </SheetTrigger>
          <SheetContent side="right" className="w-80 overflow-y-auto">
            <SheetHeader className="mb-5">
              <SheetTitle className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                {t("filters")}
                {activeCount > 0 && (
                  <Badge className="ml-1">{activeCount}</Badge>
                )}
              </SheetTitle>
            </SheetHeader>
            <FilterControls {...props} />
          </SheetContent>
        </Sheet>
      </div>

      {/* Active filter chips row */}
      {activeFilterChips.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {activeFilterChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-sm font-medium"
            >
              {chip.label}
              <button
                onClick={chip.onRemove}
                className="ml-0.5 hover:opacity-70 transition-opacity"
                aria-label={`Remove ${chip.label} filter`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {activeFilterChips.length > 1 && (
            <button
              onClick={props.onClear}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("clearFilters")}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
