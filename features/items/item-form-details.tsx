import { useTranslations } from "next-intl"
import type { Control } from "react-hook-form"
import { ChevronDown, ChevronUp } from "lucide-react"
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import type { Tag } from "@/lib/catalog/types"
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
          <FormField
            control={control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.slug")}</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormDescription>{t("fields.slugHint")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Quantity */}
          <FormField
            control={control}
            name="quantity"
            render={({ field }) => (
              <FormItem className="max-w-[120px]">
                <FormLabel>{t("fields.quantity")}</FormLabel>
                <FormControl>
                  <Input type="number" min={0} step={1} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Separator />

          {/* Description (Spanish) */}
          <FormField
            control={control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.description")}</FormLabel>
                <FormControl>
                  <Textarea rows={3} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <details open={hasTranslation || undefined}>
            <summary className="cursor-pointer">{t("translation")}</summary>
            <div className="mt-3 space-y-3">
              <FormField
                control={control}
                name="name_en"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("fields.nameEn")}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormDescription>{t("fields.nameEnHint")}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="description_en"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("fields.descriptionEn")}</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} />
                    </FormControl>
                    <FormDescription>{t("fields.descriptionEnHint")}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </details>

          <Separator />

          {/* Location, comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={control}
              name="location_area"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tItem("area")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("fields.locationAreaPlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="comparison_price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.comparisonPrice")}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder={t("fields.comparisonPricePlaceholder")}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>{t("fields.comparisonPriceHint")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="comparison_url"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>{t("fields.comparisonUrl")}</FormLabel>
                  <FormControl>
                    <Input type="url" {...field} />
                  </FormControl>
                  <FormDescription>{t("fields.comparisonUrlHint")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Separator />

          <FormField
            control={control}
            name="tag_ids"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.tags")}</FormLabel>
                <FormDescription>{t("fields.tagsHint")}</FormDescription>
                <OptionPicker
                  options={tags}
                  selectedIds={field.value}
                  onChange={field.onChange}
                  label={t("selectTags")}
                  searchLabel={t("searchTags")}
                  emptyLabel={t("noTags")}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}
    </div>
  )
}

/** Whether a field is in this section, so its error can be brought into view. */
export function isDetail(field: string) {
  return DETAILS.includes(field)
}
