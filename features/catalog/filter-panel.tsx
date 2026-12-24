"use client"

import { useId } from "react"
import { useLocale, useTranslations } from "next-intl"
import { X } from "lucide-react"
import { Chip } from "@/components/ui/chip"
import { Input } from "@/components/ui/input"
import { AVAILABILITY_STATUSES, CONDITIONS } from "@/lib/domain"
import { pickLocalized, type AppLocale } from "@/lib/i18n/localized"
import { useDelayedInput } from "@/lib/use-delayed-input"
import type { FilterProps } from "./filter-bar"
import { countActiveFilters } from "./filters"

export function FilterPanel({
  filters,
  categories,
  tags,
  showsSold,
  onChange,
  onClear,
}: FilterProps) {
  const t = useTranslations("catalog")
  const tItem = useTranslations("item")
  const locale = useLocale() as AppLocale
  const statuses = AVAILABILITY_STATUSES.filter((status) => status !== "sold" || showsSold)

  return (
    <div className="space-y-5 px-4 pb-6">
      {categories.length > 0 && (
        <OneOf
          label={t("category")}
          anyLabel={t("allCategories")}
          options={categories.map((row) => ({
            value: row.slug,
            label: pickLocalized(row, locale),
          }))}
          value={filters.category || null}
          onChange={(category) => onChange({ category: category ?? "" })}
        />
      )}
      <OneOf
        label={t("availability")}
        anyLabel={t("allStatuses")}
        options={statuses.map((value) => ({ value, label: tItem(`availability.${value}`) }))}
        value={filters.availability}
        onChange={(availability) => onChange({ availability })}
      />
      <OneOf
        label={t("condition")}
        anyLabel={t("allConditions")}
        options={CONDITIONS.map((value) => ({ value, label: tItem(`condition.${value}`) }))}
        value={filters.condition}
        onChange={(condition) => onChange({ condition })}
      />

      {tags.length > 0 && (
        <FilterGroup label={t("tags")}>
          {tags.map((tag) => {
            const active = filters.tags.includes(tag.slug)
            const others = filters.tags.filter((slug) => slug !== tag.slug)
            return (
              <Chip
                key={tag.id}
                active={active}
                onClick={() => onChange({ tags: active ? others : [...others, tag.slug] })}
              >
                {pickLocalized(tag, locale)}
              </Chip>
            )
          })}
        </FilterGroup>
      )}

      <PriceRange
        label={t("priceUsdRange")}
        min={filters.minUsd}
        max={filters.maxUsd}
        onMin={(minUsd) => onChange({ minUsd })}
        onMax={(maxUsd) => onChange({ maxUsd })}
      />
      <PriceRange
        label={t("priceCrcRange")}
        min={filters.minCrc}
        max={filters.maxCrc}
        onMin={(minCrc) => onChange({ minCrc })}
        onMax={(maxCrc) => onChange({ maxCrc })}
      />

      {countActiveFilters(filters) > 0 && (
        <button
          type="button"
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

interface OneOfProps<T extends string> {
  label: string
  anyLabel: string
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T | null) => void
}

/** A choice of one option or none. Pressing the chosen option again removes it. */
function OneOf<T extends string>({ label, anyLabel, options, value, onChange }: OneOfProps<T>) {
  return (
    <FilterGroup label={label}>
      <Chip active={value === null} onClick={() => onChange(null)}>
        {anyLabel}
      </Chip>
      {options.map((option) => {
        const active = option.value === value
        return (
          <Chip
            key={option.value}
            active={active}
            onClick={() => onChange(active ? null : option.value)}
          >
            {option.label}
          </Chip>
        )
      })}
    </FilterGroup>
  )
}

interface PriceRangeProps {
  label: string
  min: number | null
  max: number | null
  onMin: (price: number | null) => void
  onMax: (price: number | null) => void
}

function PriceRange({ label, min, max, onMin, onMax }: PriceRangeProps) {
  const t = useTranslations("catalog")
  return (
    <FilterGroup label={label}>
      <PriceInput
        label={`${label}: ${t("minPrice")}`}
        hint={t("minPrice")}
        price={min}
        onChange={onMin}
      />
      <PriceInput
        label={`${label}: ${t("maxPrice")}`}
        hint={t("maxPrice")}
        price={max}
        onChange={onMax}
      />
    </FilterGroup>
  )
}

interface PriceInputProps {
  label: string
  hint: string
  price: number | null
  onChange: (price: number | null) => void
}

function PriceInput({ label, hint, price, onChange }: PriceInputProps) {
  const { input, setInput, send } = useDelayedInput(price === null ? "" : String(price), (text) =>
    onChange(text === "" || Number(text) < 0 ? null : Number(text)),
  )
  return (
    <Input
      type="number"
      min={0}
      step="any"
      aria-label={label}
      placeholder={hint}
      value={input}
      onChange={(event) => setInput(event.target.value)}
      onBlur={() => send(input)}
      className="h-8 min-w-0 flex-1 text-sm"
    />
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  const labelId = useId()
  return (
    <div role="group" aria-labelledby={labelId} className="space-y-2.5">
      <p
        id={labelId}
        className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}
