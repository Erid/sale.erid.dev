"use client"

import { SlidersHorizontal, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Chip } from "@/components/chip"
import { SearchBox } from "@/components/search-box"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { pickLocalized } from "@/i18n/localized"
import type { Category, Tag } from "@/lib/domain"
import { useMediaQuery } from "@/lib/use-media-query"
import { cn } from "@/lib/utils"
import { ActiveFilters } from "./active-filters"
import { FilterPanel } from "./filter-panel"
import { countActiveFilters, type Filters } from "./filters"

export interface FilterProps {
  filters: Filters
  categories: Category[]
  tags: Tag[]
  /** Whether the collection includes sold items, and so can be filtered by them. */
  showsSold: boolean
  crcPerUsd: number
  /** How many items match. */
  matches: number
  onChange: (patch: Partial<Filters>) => void
  onClear: () => void
}

/** Search stays on screen while scrolling, with the button to a panel that holds every filter. */
export function FilterBar(props: FilterProps) {
  const { filters, categories, onChange } = props
  const t = useTranslations("catalog")
  const locale = useLocale()

  return (
    <>
      <div className="sticky top-13.5 z-30 -mx-3 flex items-center gap-2 bg-header-bg px-3 py-2 backdrop-blur-md md:top-15 lg:-mx-11 lg:px-11">
        <SearchBox placeholder={t("search")} value={filters.q} onSearch={(q) => onChange({ q })} />
        <FilterSheet {...props} />
      </div>

      <div className="mb-3 space-y-2">
        {categories.length > 0 && (
          // The padding leaves room for the focus ring, which the scrolling would cut off.
          <div className="-mx-3 no-scrollbar flex gap-1.5 overflow-x-auto px-3 py-1 lg:-mx-11 lg:px-11">
            <Chip active={filters.category === ""} onClick={() => onChange({ category: "" })}>
              {t("all")}
            </Chip>
            {categories.map((category) => {
              const active = filters.category === category.slug
              return (
                <Chip
                  key={category.id}
                  active={active}
                  onClick={() => onChange({ category: active ? "" : category.slug })}
                >
                  {pickLocalized(category, locale)}
                </Chip>
              )
            })}
          </div>
        )}
        <ActiveFilters {...props} />
      </div>
    </>
  )
}

/** From the bottom on a phone, where a thumb reaches, and from the side on a desktop. */
function FilterSheet(props: FilterProps) {
  const t = useTranslations("catalog")
  const tCommon = useTranslations("common")
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  // The search box shows the search, so the button counts only what the panel holds.
  const count = countActiveFilters({ ...props.filters, q: "" })

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            variant={count > 0 ? "default" : "outline"}
            className="h-10.5 px-3.5 text-[13px]"
          />
        }
      >
        <SlidersHorizontal />
        {count > 0 ? t("filtersCount", { count }) : t("filters")}
      </SheetTrigger>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        showCloseButton={false}
        className={cn("gap-0", isDesktop ? "w-[390px]! max-w-none!" : "max-h-[85dvh]")}
      >
        {!isDesktop && (
          <div aria-hidden className="mx-auto mt-3 h-1 w-9.5 rounded-full bg-border-strong" />
        )}
        <SheetHeader className="mx-4 flex-row items-center gap-2 border-b border-border px-0 py-3">
          <SheetTitle className="flex-1">{t("filters")}</SheetTitle>
          {countActiveFilters(props.filters) > 0 && (
            <Button variant="ghost" size="sm" className="underline" onClick={props.onClear}>
              {t("clearAll")}
            </Button>
          )}
          <SheetClose
            render={<Button variant="ghost" size="icon-sm" aria-label={tCommon("close")} />}
          >
            <X />
          </SheetClose>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <FilterPanel {...props} />
        </div>
        <SheetFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SheetClose render={<Button className="h-11 w-full" aria-live="polite" />}>
            {t("showMatches", { count: props.matches })}
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
