import { useTranslations } from "next-intl"
import type { Control } from "react-hook-form"
import { ChevronDown, ChevronUp } from "lucide-react"
import { Field } from "@/components/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import type { Tag } from "@/lib/domain"
import { OptionPicker } from "./option-picker"
import type { ItemInput } from "./schema"

const DETAILS: string[] = [
  "slug",
  "quantity",
  "description",
  "name_en",
  "description_en",
  "location_area",
  "comparison_price",
  "comparison_url",
  "tag_ids",
] satisfies (keyof ItemInput)[]

interface ItemFormDetailsProps {
  control: Control<ItemInput>
  tags: Tag[]
  /** Starts with the English fields open. */
  hasTranslation: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The fields most items don't need, hidden until the seller asks for them. */
export function ItemFormDetails({
  control,
  tags,
  hasTranslation,
  open,
  onOpenChange,
}: ItemFormDetailsProps) {
  const t = useTranslations("admin.itemForm")
  const tItem = useTranslations("item")
  const Chevron = open ? ChevronUp : ChevronDown

  return (
    <div className="rounded-2xl border border-border/50 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-muted/40 hover:bg-muted/70 transition-colors text-left"
      >
        <span className="text-sm font-medium text-muted-foreground">
          {open ? t("showLess") : t("showMore")}
        </span>
        <Chevron className="h-4 w-4 text-muted-foreground" />
      </button>

      {open && (
        <div className="p-4 space-y-6">
          {/* Slug */}
          <Field control={control} name="slug" label={t("fields.slug")} hint={t("fields.slugHint")}>
            {(field) => <Input {...field} />}
          </Field>

          {/* Quantity */}
          <Field
            control={control}
            name="quantity"
            label={t("fields.quantity")}
            className="max-w-[120px]"
          >
            {(field) => <Input type="number" min={0} step={1} {...field} />}
          </Field>

          <Separator />

          {/* Description (Spanish) */}
          <Field control={control} name="description" label={t("fields.description")}>
            {(field) => <Textarea rows={3} {...field} />}
          </Field>

          <details open={hasTranslation || undefined}>
            <summary className="cursor-pointer">{t("translation")}</summary>
            <div className="mt-3 space-y-3">
              <Field
                control={control}
                name="name_en"
                label={t("fields.nameEn")}
                hint={t("fields.nameEnHint")}
              >
                {(field) => <Input {...field} />}
              </Field>
              <Field
                control={control}
                name="description_en"
                label={t("fields.descriptionEn")}
                hint={t("fields.descriptionEnHint")}
              >
                {(field) => <Textarea rows={3} {...field} />}
              </Field>
            </div>
          </details>

          <Separator />

          {/* Location, comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field control={control} name="location_area" label={tItem("area")}>
              {(field) => <Input placeholder={t("fields.locationAreaPlaceholder")} {...field} />}
            </Field>
            <Field
              control={control}
              name="comparison_price"
              label={t("fields.comparisonPrice")}
              hint={t("fields.comparisonPriceHint")}
            >
              {(field) => (
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder={t("fields.comparisonPricePlaceholder")}
                  {...field}
                />
              )}
            </Field>
            <Field
              control={control}
              name="comparison_url"
              label={t("fields.comparisonUrl")}
              hint={t("fields.comparisonUrlHint")}
              className="sm:col-span-2"
            >
              {(field) => <Input type="url" {...field} />}
            </Field>
          </div>

          <Separator />

          <Field
            control={control}
            name="tag_ids"
            label={t("fields.tags")}
            hint={t("fields.tagsHint")}
          >
            {({ value, onChange }) => (
              <OptionPicker
                options={tags}
                selectedIds={value}
                onChange={onChange}
                label={t("selectTags")}
                searchLabel={t("searchTags")}
                emptyLabel={t("noTags")}
              />
            )}
          </Field>
        </div>
      )}
    </div>
  )
}

/** Whether a field is in this section, so its error can be brought into view. */
export function isDetail(field: string) {
  return DETAILS.includes(field)
}
