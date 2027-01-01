"use client"

import { useState } from "react"
import { Slider } from "@base-ui/react/slider"
import { useTranslations } from "next-intl"
import { Chip } from "@/components/chip"
import { Button } from "@/components/ui/button"
import type { Currency } from "@/lib/domain"
import { formatPrice } from "@/lib/format-price"
import { hasLinkedPrice, hasSplitPrice, NO_PRICES, type Filters } from "./filters"
import { PRICE_SCALE, toColones, toScale, type PriceRange } from "./price-range"

interface PriceFilterProps {
  filters: Filters
  crcPerUsd: number
  onChange: (patch: Partial<Filters>) => void
}

/** One range for both currencies, or one for each. */
export function PriceFilter({ filters, crcPerUsd, onChange }: PriceFilterProps) {
  const t = useTranslations("catalog")
  // A range in use decides which sliders show, and otherwise the buyer's last choice does.
  const [prefersSplit, setPrefersSplit] = useState(false)
  const isSplit = hasSplitPrice(filters) || (prefersSplit && !hasLinkedPrice(filters))

  const linked = { min: filters.minPrice, max: filters.maxPrice }
  const usd = { min: filters.minUsd, max: filters.maxUsd }
  const crc = { min: filters.minCrc, max: filters.maxCrc }

  /** Keeps the range as close as the other sliders can show it. */
  function toggleSplit() {
    setPrefersSplit(!isSplit)
    if (isSplit && hasSplitPrice(filters)) {
      const hasUsd = usd.min !== null || usd.max !== null
      const { min, max } = hasUsd ? usd : toScale(crc, "USD", 1 / crcPerUsd)
      onChange({ ...NO_PRICES, minPrice: min, maxPrice: max })
    } else if (hasLinkedPrice(filters)) {
      const colones = toScale(linked, "CRC", crcPerUsd)
      onChange({
        ...NO_PRICES,
        minUsd: linked.min,
        maxUsd: linked.max,
        minCrc: colones.min,
        maxCrc: colones.max,
      })
    }
  }

  return (
    <div
      role="group"
      aria-label={t("priceRange")}
      className="space-y-2.5 rounded-xl border border-border bg-background p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="label-mono" aria-hidden>
          {t("priceRange")}
        </span>
        <Button variant="link" size="xs" className="px-0 underline" onClick={toggleSplit}>
          {isSplit ? t("linkCurrencies") : t("splitCurrencies")}
        </Button>
      </div>

      {isSplit ? (
        <>
          <PriceSlider
            currency="USD"
            range={usd}
            onChange={({ min, max }) => onChange({ minUsd: min, maxUsd: max })}
          />
          <div className="border-t border-border pt-2.5">
            <PriceSlider
              currency="CRC"
              range={crc}
              onChange={({ min, max }) => onChange({ minCrc: min, maxCrc: max })}
            />
          </div>
        </>
      ) : (
        <>
          <Presets
            range={linked}
            onChange={({ min, max }) => onChange({ minPrice: min, maxPrice: max })}
          />
          <PriceSlider
            currency="USD"
            crcPerUsd={crcPerUsd}
            range={linked}
            onChange={({ min, max }) => onChange({ minPrice: min, maxPrice: max })}
          />
          <p className="text-[11px] leading-snug text-muted-foreground">
            {t("linkedPriceHint", { rate: formatPrice(crcPerUsd, "CRC") })}
          </p>
        </>
      )}
    </div>
  )
}

interface PresetsProps {
  range: PriceRange
  onChange: (range: PriceRange) => void
}

function Presets({ range, onChange }: PresetsProps) {
  const t = useTranslations("catalog")
  const presets = [
    { min: null, max: 30, label: t("priceUnder", { price: "$30" }) },
    { min: 30, max: 120, label: "$30–$120" },
    { min: 120, max: null, label: "$120+" },
  ]
  return (
    <div className="flex flex-wrap gap-1.5">
      {presets.map(({ min, max, label }) => {
        const active = range.min === min && range.max === max
        return (
          <Chip
            key={label}
            active={active}
            onClick={() => onChange(active ? { min: null, max: null } : { min, max })}
          >
            {label}
          </Chip>
        )
      })}
    </div>
  )
}

interface PriceSliderProps {
  currency: Currency
  /** Also shows the range in colones, when it applies to both currencies. */
  crcPerUsd?: number
  range: PriceRange
  onChange: (range: PriceRange) => void
}

/** Shows the range while it is dragged, and applies it on release. */
function PriceSlider({ currency, crcPerUsd, range, onChange }: PriceSliderProps) {
  const t = useTranslations("catalog")
  const { top, step } = PRICE_SCALE[currency]
  const applied = [Math.min(range.min ?? 0, top - step), Math.min(range.max ?? top, top)]
  const [dragged, setDragged] = useState({ from: applied, to: applied })
  // A range that changed elsewhere, such as with a preset, replaces what was dragged before.
  const isDragCurrent = dragged.from.join() === applied.join()
  const [min, max] = isDragCurrent ? dragged.to : applied
  // An address can hold a price that the slider can't show.
  const isMoved = min !== applied[0] || max !== applied[1]
  const shown = isMoved ? toRange([min, max]) : range

  function toRange([from, to]: readonly number[]): PriceRange {
    return { min: from === 0 ? null : from, max: to === top ? null : to }
  }

  function describe(price: number) {
    if (price === top) return t("noLimit")
    const text = formatPrice(price, currency)
    if (!crcPerUsd) return text
    return t("priceAbout", { price: text, converted: formatPrice(price * crcPerUsd, "CRC") })
  }

  return (
    <div>
      <div
        className="flex flex-wrap items-baseline justify-between gap-x-2 font-mono tabular-nums"
        aria-hidden
      >
        {!crcPerUsd && (
          <span className="font-sans text-xs font-bold">
            {currency === "USD" ? "USD ($)" : "CRC (₡)"}
          </span>
        )}
        <span className={crcPerUsd ? "text-sm font-extrabold" : "text-xs font-bold"}>
          <Range range={shown} currency={currency} />
        </span>
        {crcPerUsd && (
          <span className="text-xs font-semibold text-primary">
            ≈ <Range range={toColones(shown, crcPerUsd)} currency="CRC" top={top * crcPerUsd} />
          </span>
        )}
      </div>

      <Slider.Root
        value={[min, max]}
        max={top}
        step={step}
        largeStep={step * 4}
        minStepsBetweenValues={1}
        thumbAlignment="edge"
        onValueChange={(to) => setDragged({ from: applied, to: [...to] })}
        onValueCommitted={(to) => onChange(toRange(to))}
      >
        <Slider.Control className="flex h-8.5 w-full touch-none items-center select-none">
          <Slider.Track className="h-1.25 w-full rounded-full bg-muted">
            <Slider.Indicator className="rounded-full bg-primary" />
            {[0, 1].map((index) => (
              <Slider.Thumb
                key={index}
                index={index}
                className="size-5.5 cursor-grab rounded-full border-[2.5px] border-primary bg-card shadow-soft outline-offset-2 outline-primary has-focus-visible:outline-2"
                getAriaLabel={(index) => {
                  if (crcPerUsd) return index === 0 ? t("minPrice") : t("maxPrice")
                  return index === 0 ? t("minPriceIn", { currency }) : t("maxPriceIn", { currency })
                }}
                getAriaValueText={(_, price) => describe(price)}
              />
            ))}
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </div>
  )
}

interface RangeProps {
  range: PriceRange
  currency: Currency
  /** Where the slider ends, if it isn't the end of this currency's own slider. */
  top?: number
}

function Range({ range: { min, max }, currency, top = PRICE_SCALE[currency].top }: RangeProps) {
  return (
    <>
      {formatPrice(min ?? 0, currency)} –{" "}
      {max === null ? `${formatPrice(top, currency)}+` : formatPrice(max, currency)}
    </>
  )
}
