"use client"

import { useState, useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { Check, ChevronsUpDown, X, ChevronDown, ChevronUp } from "lucide-react"
import { saveItem } from "@/lib/admin/save-item"
import { uploadItemPhoto, photoErrorMessage } from "@/lib/admin/item-photo"
import { itemSchema, type ItemInput } from "@/lib/admin/schemas"
import { slugify } from "@/lib/slug"
import type { ItemDetails } from "@/features/items/queries"
import type { CollectionRow } from "@/features/collections/queries"
import type { Category, Tag } from "@/lib/catalog/types"
import { cn } from "@/lib/utils"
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
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Separator } from "@/components/ui/separator"
import { ItemCollections } from "./item-collections"
import { ImageUploader } from "./image-uploader"

interface ItemFormProps {
  mode: "create" | "edit"
  initial?: ItemDetails
  categories: Category[]
  tags: Tag[]
  lists: CollectionRow[]
  locale: string
}

const CONDITIONS = ["new", "like_new", "excellent", "good", "fair", "needs_repair"] as const
const CURRENCIES = ["CRC", "USD"] as const

export function ItemForm({
  mode,
  initial,
  categories,
  tags,
  lists,
  locale: _locale,
}: ItemFormProps) {
  const t = useTranslations("admin.itemForm")
  const tPhoto = useTranslations("admin.imageUploader")
  const [pendingPhotos, setPendingPhotos] = useState<File[]>([])
  const [uploadedCount, setUploadedCount] = useState(0)
  const tItem = useTranslations("item")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const [tagsOpen, setTagsOpen] = useState(false)
  const [savedItemId, setSavedItemId] = useState<string | null>(initial?.id ?? null)

  // In edit mode, show more if any optional fields are filled
  const hasOptionalData =
    initial &&
    (initial.name_en ||
      initial.description ||
      initial.description_en ||
      initial.location_area ||
      initial.comparison_url ||
      (initial.tags && initial.tags.length > 0))

  const [detailsOpen, setDetailsOpen] = useState(mode === "edit" && !!hasOptionalData)

  const form = useForm<ItemInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(itemSchema) as any,
    defaultValues: {
      name: initial?.name ?? "",
      name_en: initial?.name_en ?? "",
      slug: initial?.slug ?? "",
      description: initial?.description ?? "",
      description_en: initial?.description_en ?? "",
      price: initial?.price ?? 0,
      currency: initial?.currency ?? "CRC",
      quantity: initial?.quantity ?? 1,
      condition: initial?.condition ?? "good",
      category_id: initial?.category_id ?? null,
      location_area: initial?.location_area ?? "",
      comparison_url: initial?.comparison_url ?? "",
      comparison_price: initial?.comparison_price ?? null,
      tag_ids: initial?.tags.map((t) => t.id) ?? [],
      list_ids: initial?.list_ids ?? [],
    },
  })

  // Auto-generate slug from name when creating
  const watchName = useWatch({ control: form.control, name: "name" })
  useEffect(() => {
    if (mode === "create" && watchName) {
      form.setValue("slug", slugify(watchName), { shouldValidate: false })
    }
  }, [watchName, mode, form])

  const onSubmit = async (values: ItemInput) => {
    const { data: itemId, error } = await saveItem(values, savedItemId ?? undefined)
    if (error) {
      if (error.code === "23505") form.setError("slug", { message: t("slugTaken") })
      else toast.error(t("error"))
      return
    }
    setSavedItemId(itemId)
    let position = uploadedCount
    for (const file of pendingPhotos) {
      try {
        await uploadItemPhoto(itemId, file, position++)
        setUploadedCount(position)
        setPendingPhotos((previous) => previous.slice(1))
      } catch (error) {
        toast.error(tPhoto(photoErrorMessage(error)))
        return
      }
    }

    if (mode === "create") {
      toast.success(t("createSuccess"))
      router.push(`/admin/items/${itemId}` as Parameters<typeof router.push>[0])
    } else {
      toast.success(t("updateSuccess"))
    }
  }

  const watchTagIds = useWatch({ control: form.control, name: "tag_ids" })

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pb-24 lg:pb-0">
        {/* ── REQUIRED FIELDS ─────────────────────────────────────── */}

        {mode === "create" && (
          <div className="space-y-2">
            <label htmlFor="item-photos">{t("sections.images")}</label>
            <Input
              id="item-photos"
              type="file"
              multiple
              disabled={form.formState.isSubmitting}
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => setPendingPhotos(Array.from(event.target.files ?? []))}
            />
            {savedItemId && pendingPhotos.length > 0 && <p role="status">{t("retryPhotos")}</p>}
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

        <ItemCollections control={form.control} lists={lists} />

        {/* ── COLLAPSIBLE OPTIONAL FIELDS ─────────────────────────── */}
        <div className="rounded-2xl border border-border/50 overflow-hidden">
          <button
            type="button"
            onClick={() => setDetailsOpen((o) => !o)}
            className="w-full flex items-center justify-between px-4 py-3 bg-muted/40 hover:bg-muted/70 transition-colors text-left"
          >
            <span className="text-sm font-medium text-muted-foreground">
              {detailsOpen ? t("showLess") : t("showMore")}
            </span>
            {detailsOpen ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>

          {detailsOpen && (
            <div className="p-4 space-y-6">
              {/* Slug */}
              <FormField
                control={form.control}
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
                control={form.control}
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
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("fields.description")}</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <details open={initial?.name_en || initial?.description_en ? true : undefined}>
                <summary className="cursor-pointer">{t("translation")}</summary>
                <div className="mt-3 space-y-3">
                  <FormField
                    control={form.control}
                    name="name_en"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("fields.nameEn")}</FormLabel>
                        <FormControl>
                          <Input {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormDescription>{t("fields.nameEnHint")}</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description_en"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("fields.descriptionEn")}</FormLabel>
                        <FormControl>
                          <Textarea rows={3} {...field} value={field.value ?? ""} />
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
                  control={form.control}
                  name="location_area"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{tItem("area")}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t("fields.locationAreaPlaceholder")}
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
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
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value === "" ? null : Number(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormDescription>{t("fields.comparisonPriceHint")}</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="comparison_url"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>{t("fields.comparisonUrl")}</FormLabel>
                      <FormControl>
                        <Input type="url" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormDescription>{t("fields.comparisonUrlHint")}</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Separator />

              {/* Tags */}
              <FormField
                control={form.control}
                name="tag_ids"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("fields.tags")}</FormLabel>
                    <FormDescription>{t("fields.tagsHint")}</FormDescription>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {watchTagIds.map((tagId) => {
                        const tag = tags.find((tg) => tg.id === tagId)
                        if (!tag) return null
                        return (
                          <Badge key={tagId} variant="secondary" className="gap-1">
                            {tag.name}
                            <button
                              type="button"
                              onClick={() =>
                                field.onChange(field.value.filter((id) => id !== tagId))
                              }
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        )
                      })}
                    </div>
                    <Popover open={tagsOpen} onOpenChange={setTagsOpen}>
                      <PopoverTrigger
                        render={
                          <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-medium transition-colors hover:bg-muted"
                          />
                        }
                      >
                        <ChevronsUpDown className="h-4 w-4" />
                        {t("selectTags")}
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-0" align="start">
                        <Command>
                          <CommandInput placeholder={t("searchTags")} />
                          <CommandList>
                            <CommandEmpty>{t("noTags")}</CommandEmpty>
                            <CommandGroup>
                              {tags.map((tag) => {
                                const selected = field.value.includes(tag.id)
                                return (
                                  <CommandItem
                                    key={tag.id}
                                    onSelect={() => {
                                      field.onChange(
                                        selected
                                          ? field.value.filter((id) => id !== tag.id)
                                          : [...field.value, tag.id],
                                      )
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        selected ? "opacity-100" : "opacity-0",
                                      )}
                                    />
                                    {tag.name}
                                  </CommandItem>
                                )
                              })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}
        </div>

        {mode === "edit" && savedItemId && (
          <ImageUploader itemId={savedItemId} initialImages={initial?.images ?? []} />
        )}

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
              onClick={() => router.push("/admin/items" as Parameters<typeof router.push>[0])}
            >
              {tCommon("cancel")}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  )
}
