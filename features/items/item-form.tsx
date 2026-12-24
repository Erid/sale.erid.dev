"use client"

import { useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CollectionRow } from "@/features/collections/queries"
import { useRouter } from "@/i18n/navigation"
import type { Category, Tag } from "@/lib/catalog/types"
import { orFailed } from "@/lib/or-failed"
import { slugify } from "@/lib/slug"
import { saveItem } from "./actions"
import { ItemFormDetails, isDetail } from "./item-form-details"
import { OptionPicker } from "./option-picker"
import { PhotoEditor } from "./photo-editor"
import type { ItemDetails } from "./queries"
import { CONDITIONS, CURRENCIES, itemSchema, type ItemInput } from "./schema"
import { PHOTO_TYPES, uploadPhoto } from "./upload-photo"

interface ItemFormProps {
  /** The item to edit. Without one, the form creates an item. */
  item?: ItemDetails
  categories: Category[]
  tags: Tag[]
  collections: CollectionRow[]
}

export function ItemForm({ item, categories, tags, collections }: ItemFormProps) {
  const t = useTranslations("admin.itemForm")
  const tPhoto = useTranslations("admin.imageUploader")
  const tItem = useTranslations("item")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const [newPhotos, setNewPhotos] = useState<File[]>([])
  const [detailsOpen, setDetailsOpen] = useState(!!item && hasDetails(item))

  const form = useForm<ItemInput>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: item?.name ?? "",
      name_en: item?.name_en ?? "",
      slug: item?.slug ?? "",
      description: item?.description ?? "",
      description_en: item?.description_en ?? "",
      price: item?.price ?? 0,
      currency: item?.currency ?? "CRC",
      quantity: item?.quantity ?? 1,
      condition: item?.condition ?? "good",
      category_id: item?.category_id ?? null,
      location_area: item?.location_area ?? "",
      comparison_url: item?.comparison_url ?? "",
      comparison_price: item?.comparison_price ?? "",
      tag_ids: item?.tags.map((tag) => tag.id) ?? [],
      list_ids: item?.list_ids ?? [],
    },
  })

  // A new item's address follows its name.
  const name = useWatch({ control: form.control, name: "name" })
  useEffect(() => {
    if (!item && name) form.setValue("slug", slugify(name))
  }, [name, item, form])

  async function onSubmit(values: ItemInput) {
    const { id, error } = await orFailed(saveItem(values, item?.id))
    if (error === "slugTaken") {
      // The field has to be on screen before it can take the focus.
      flushSync(() => setDetailsOpen(true))
      form.setError("slug", { message: t("slugTaken") }, { shouldFocus: true })
    } else if (error) {
      toast.error(t("error"))
    } else if (item) {
      toast.success(t("updateSuccess"))
    } else {
      await uploadNewPhotos(id)
      toast.success(t("createSuccess"))
      router.push(`/admin/items/${id}`)
    }
  }

  /** The item exists by now, so a photo that fails is reported and can be added on its page. */
  async function uploadNewPhotos(itemId: string) {
    for (const file of newPhotos) {
      const { problem } = await uploadPhoto(itemId, file)
      if (problem) toast.error(`${file.name}: ${tPhoto(problem)}`)
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, (errors) => {
          if (Object.keys(errors).some(isDetail)) setDetailsOpen(true)
        })}
        className="space-y-6 pb-24 lg:pb-0"
      >
        {!item && (
          <div className="space-y-2">
            <Label htmlFor="item-photos">{t("images")}</Label>
            <Input
              id="item-photos"
              type="file"
              multiple
              disabled={form.formState.isSubmitting}
              accept={PHOTO_TYPES}
              onChange={(event) => setNewPhotos(Array.from(event.target.files ?? []))}
            />
          </div>
        )}

        {/* Name */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base">{t("fields.name")} *</FormLabel>
              <FormControl>
                <Input
                  className="text-base h-11"
                  placeholder={t("fields.namePlaceholder")}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Price + Currency inline */}
        <div className="flex gap-3">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>{t("fields.price")} *</FormLabel>
                <FormControl>
                  <Input type="number" min={0} step="0.01" className="h-11 text-base" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem className="w-28">
                <FormLabel>{t("fields.currency")}</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Condition + Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="condition"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.condition")}</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="h-11">
                      <SelectValue>{tItem(`condition.${field.value}`)}</SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CONDITIONS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {tItem(`condition.${c}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.category")}</FormLabel>
                <Select
                  value={field.value ?? "none"}
                  onValueChange={(v) => field.onChange(v === "none" ? null : v)}
                >
                  <FormControl>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder={t("fields.noCategory")}>
                        {field.value === null || field.value === undefined
                          ? t("fields.noCategory")
                          : (categories.find((c) => c.id === field.value)?.name ??
                            t("fields.noCategory"))}
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">{t("fields.noCategory")}</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="list_ids"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fields.lists")}</FormLabel>
              <FormDescription>{t("fields.listsHint")}</FormDescription>
              <OptionPicker
                options={collections.map(({ id, name, is_public }) => ({
                  id,
                  name,
                  note: is_public ? undefined : t("privateCollection"),
                }))}
                selectedIds={field.value}
                onChange={field.onChange}
                label={t("selectCollections")}
                searchLabel={t("searchCollections")}
                emptyLabel={t("noCollections")}
              />
              <FormMessage />
            </FormItem>
          )}
        />

        <ItemFormDetails
          control={form.control}
          tags={tags}
          hasTranslation={!!(item?.name_en || item?.description_en)}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
        />

        {item && <PhotoEditor itemId={item.id} initialPhotos={item.images} />}

        {/* Sticky save bar */}
        <div className="fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom,0))] inset-x-0 z-20 lg:static lg:bottom-auto lg:inset-x-auto bg-background/95 backdrop-blur border-t border-border/40 px-4 py-3 lg:bg-transparent lg:backdrop-blur-0 lg:border-0 lg:p-0 lg:pt-2">
          <div className="flex gap-3 max-w-5xl mx-auto lg:mx-0">
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="flex-1 lg:flex-none h-11 lg:h-auto"
            >
              {form.formState.isSubmitting ? t("saving") : t("save")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 lg:flex-none h-11 lg:h-auto"
              onClick={() => router.push("/admin/items")}
            >
              {tCommon("cancel")}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  )
}

/** Whether any optional field that starts out hidden is filled in. */
function hasDetails(item: ItemDetails) {
  return !!(
    item.name_en ||
    item.description ||
    item.description_en ||
    item.location_area ||
    item.comparison_url ||
    item.comparison_price !== null ||
    item.tags.length
  )
}
