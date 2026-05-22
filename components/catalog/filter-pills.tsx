"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations, useLocale } from "next-intl"
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Chip } from "@/components/ui/chip"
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
          "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all shrink-0 cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          hasPriceFilter
            ? "bg-primary text-primary-foreground border-primary shadow-soft"
            : "border-border bg-card hover:bg-muted"
        )}
      >
        <span className="text-xs font-bold">$</span>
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
}: FilterPillsProps) {
  const t = useTranslations("catalog")
  const tItem = useTranslations("item.condition")
  const locale = useLocale() as "en" | "es"
  const activeCount = countActiveFilters(filters)

  return (
    <div className="space-y-5">
      {/* Category */}
      {categories.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("category")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Chip
              active={!filters.category}
              onClick={() => onChange({ category: "" })}
            >
              {t("allCategories")}
            </Chip>
            {categories.map((c) => (
              <Chip
                key={c.id}
                active={filters.category === c.slug}
                onClick={() =>
                  onChange({
                    category: filters.category === c.slug ? "" : c.slug,
                  })
                }
              >
                {pickLocalized(c, locale)}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {/* Condition */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("condition")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Chip
            active={!filters.condition}
            onClick={() => onChange({ condition: "" })}
          >
            {t("allConditions")}
          </Chip>
          {CONDITIONS.map((c) => (
            <Chip
              key={c}
              active={filters.condition === c}
              onClick={() =>
                onChange({
                  condition: filters.condition === c ? "" : c,
                })
              }
            >
              {tItem(c)}
            </Chip>
          ))}
        </div>
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("tags")}
          </p>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const active = filters.tags.includes(tag.slug)
              return (
                <Chip
                  key={tag.id}
                  active={active}
                  onClick={() => {
                    const next = active
                      ? filters.tags.filter((s) => s !== tag.slug)
                      : [...filters.tags, tag.slug]
                    onChange({ tags: next })
                  }}
                >
                  {pickLocalized(tag, locale)}
                </Chip>
              )
            })}
          </div>
        </div>
      )}

      {/* Price */}
      <div className="space-y-2.5">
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
        <div className="flex items-center gap-2">
          <Chip
            active={filters.showSold}
            onClick={() => onChange({ showSold: !filters.showSold })}
          >
            {filters.showSold ? t("hideSold") : t("showSold")}
          </Chip>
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
  const searchRef = useRef<HTMLInputElement>(null)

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

  // Keyboard shortcut: "/" to focus search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [])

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
    const tag = props.tags.find((tt) => tt.slug === tagSlug)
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
    <div className="space-y-2.5">
      {/* Top bar: search + quick chips + mobile sheet trigger */}
      <div className="flex items-center gap-2">
        {/* Search */}
        <div className="relative flex-1 min-w-[140px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            placeholder={t("search")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full h-9 rounded-full border border-border bg-card pl-8.5 pr-8 text-sm outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring transition-all placeholder:text-muted-foreground/70"
          />
          {searchInput ? (
            <button
              onClick={() => {
                setSearchInput("")
                props.onChange({ q: "" })
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden sm:flex items-center rounded border border-border px-1 text-[9px] font-mono text-muted-foreground/60">
              /
            </kbd>
          )}
        </div>

        {/* Desktop: horizontal chip pills — scrollable rail */}
        <div className="hidden md:flex items-center gap-2 overflow-x-auto no-scrollbar">
          {/* Category quick-select pills (first 4) */}
          {props.categories.slice(0, 4).map((c) => (
            <Chip
              key={c.id}
              active={props.filters.category === c.slug}
              onClick={() =>
                props.onChange({
                  category: props.filters.category === c.slug ? "" : c.slug,
                })
              }
            >
              {pickLocalized(c, locale)}
            </Chip>
          ))}

          {/* Condition popover */}
          <Popover>
            <PopoverTrigger
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all shrink-0 cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                props.filters.condition
                  ? "bg-primary text-primary-foreground border-primary shadow-soft"
                  : "border-border bg-card hover:bg-muted"
              )}
            >
              {props.filters.condition
                ? tItem(props.filters.condition)
                : t("allConditions")}
              <ChevronDown className="h-3 w-3 opacity-50" />
            </PopoverTrigger>
            <PopoverContent className="w-56 p-3" align="start">
              <div className="flex flex-wrap gap-2">
                <Chip
                  active={!props.filters.condition}
                  onClick={() => props.onChange({ condition: "" })}
                >
                  {t("allConditions")}
                </Chip>
                {CONDITIONS.map((c) => (
                  <Chip
                    key={c}
                    active={props.filters.condition === c}
                    onClick={() =>
                      props.onChange({
                        condition: props.filters.condition === c ? "" : c,
                      })
                    }
                  >
                    {tItem(c)}
                  </Chip>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Price popover */}
          <PricePopover filters={props.filters} onChange={props.onChange} />

          {/* Show sold */}
          {props.showSoldToggle && (
            <Chip
              active={props.filters.showSold}
              onClick={() =>
                props.onChange({ showSold: !props.filters.showSold })
              }
            >
              {props.filters.showSold ? t("hideSold") : t("showSold")}
            </Chip>
          )}
        </div>

        {/* Mobile: Filters sheet trigger */}
        <Sheet>
          <SheetTrigger className="relative md:hidden inline-flex items-center justify-center h-9 w-9 rounded-full border border-border bg-card hover:bg-muted transition-colors shrink-0">
            <SlidersHorizontal className="h-4 w-4" />
            {activeCount > 0 && (
              <Badge className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full p-0 flex items-center justify-center text-[9px] bg-primary text-primary-foreground border-0 leading-none">
                {activeCount}
              </Badge>
            )}
          </SheetTrigger>
          <SheetContent side="right" className="w-80 overflow-y-auto">
            <SheetHeader className="mb-5">
              <SheetTitle className="flex items-center gap-2 font-serif">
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
              className="inline-flex items-center gap-1 rounded-full bg-primary/8 text-primary border border-primary/15 px-2.5 py-0.5 text-xs font-medium"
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
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("clearFilters")}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
