"use client"

import { useId } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Chip } from "@/components/chip"
import { AVAILABILITY_STATUSES, CONDITIONS } from "@/lib/domain"
import { pickLocalized } from "@/i18n/localized"
import type { FilterProps } from "./filter-bar"
import { PriceFilter } from "./price-filter"

export function FilterPanel({
  filters,
  categories,
  tags,
  showsSold,
  crcPerUsd,
  onChange,
}: FilterProps) {
  const t = useTranslations("catalog")
  const tItem = useTranslations("item")
  const locale = useLocale()
  const statuses = AVAILABILITY_STATUSES.filter((status) => status !== "sold" || showsSold)

  return (
    <div className="space-y-3.5 px-4 pt-3.5">
      {categories.length > 0 && (
        <OneOf
          label={t("category")}
          anyLabel={t("all")}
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
        anyLabel={t("any")}
        options={statuses.map((value) => ({ value, label: tItem(`availability.${value}`) }))}
        value={filters.availability}
        onChange={(availability) => onChange({ availability })}
      />
      <OneOf
        label={t("condition")}
        anyLabel={t("any")}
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
              <PanelChip
                key={tag.id}
                active={active}
                onClick={() => onChange({ tags: active ? others : [...others, tag.slug] })}
              >
                {pickLocalized(tag, locale)}
              </PanelChip>
            )
          })}
        </FilterGroup>
      )}

      <PriceFilter filters={filters} crcPerUsd={crcPerUsd} onChange={onChange} />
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
      <PanelChip active={value === null} onClick={() => onChange(null)}>
        {anyLabel}
      </PanelChip>
      {options.map((option) => {
        const active = option.value === value
        return (
          <PanelChip
            key={option.value}
            active={active}
            onClick={() => onChange(active ? null : option.value)}
          >
            {option.label}
          </PanelChip>
        )
      })}
    </FilterGroup>
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  const labelId = useId()
  return (
    <div role="group" aria-labelledby={labelId} className="space-y-1.5">
      <p id={labelId} className="label-mono">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

/** Recessed when off, to stand out from the panel, which is as light as a chip. */
function PanelChip(props: React.ComponentProps<typeof Chip>) {
  return <Chip {...props} className={props.active ? undefined : "bg-muted"} />
}
