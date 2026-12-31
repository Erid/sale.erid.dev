"use client"

import { X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { pickLocalized } from "@/i18n/localized"
import type { FilterProps } from "./filter-bar"
import { hasLinkedPrice, type Filters } from "./filters"
import { formatRange, toColones } from "./price-range"

/** One removable pill for each filter in use. The search box already shows the search. */
export function ActiveFilters(props: FilterProps) {
  const { onChange, onClear } = props
  const t = useTranslations("catalog")
  const active = useActiveFilters(props)
  if (active.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {active.map(({ key, label, without }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(without)}
          aria-label={t("removeFilter", { name: label })}
          className="inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full bg-primary-tint px-2.5 text-[11.5px] font-bold text-primary-tint-fg"
        >
          {label}
          <X className="size-3.5" />
        </button>
      ))}
      <Button variant="ghost" className="h-7.5 px-2 text-[11.5px] underline" onClick={onClear}>
        {t("clearAll")}
      </Button>
    </div>
  )
}

function useActiveFilters({ filters, categories, tags, crcPerUsd }: FilterProps) {
  const tItem = useTranslations("item")
  const locale = useLocale()
  const active: { key: string; label: string; without: Partial<Filters> }[] = []

  /** The address can name a category or tag that the lists don't have. */
  const nameOf = (list: typeof tags, slug: string) => {
    const row = list.find((candidate) => candidate.slug === slug)
    return row ? pickLocalized(row, locale) : slug
  }

  if (filters.category) {
    const label = nameOf(categories, filters.category)
    active.push({ key: "category", label, without: { category: "" } })
  }
  if (filters.condition) {
    const label = tItem(`condition.${filters.condition}`)
    active.push({ key: "condition", label, without: { condition: null } })
  }
  if (filters.availability) {
    const label = tItem(`availability.${filters.availability}`)
    active.push({ key: "availability", label, without: { availability: null } })
  }
  for (const slug of filters.tags) {
    const without = { tags: filters.tags.filter((other) => other !== slug) }
    active.push({ key: `tag-${slug}`, label: nameOf(tags, slug), without })
  }

  const { minPrice, maxPrice, minUsd, maxUsd, minCrc, maxCrc } = filters
  if (hasLinkedPrice(filters)) {
    const range = { min: minPrice, max: maxPrice }
    const inColones = formatRange(toColones(range, crcPerUsd), "CRC")
    const label = `${formatRange(range, "USD")} (≈ ${inColones})`
    active.push({ key: "price", label, without: { minPrice: null, maxPrice: null } })
  }
  if (minUsd !== null || maxUsd !== null) {
    const label = `USD ${formatRange({ min: minUsd, max: maxUsd }, "USD")}`
    active.push({ key: "usd", label, without: { minUsd: null, maxUsd: null } })
  }
  if (minCrc !== null || maxCrc !== null) {
    const label = `CRC ${formatRange({ min: minCrc, max: maxCrc }, "CRC")}`
    active.push({ key: "crc", label, without: { minCrc: null, maxCrc: null } })
  }
  return active
}
