"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { Check, ChevronsUpDown, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { itemSchema, type ItemInput, slugify } from "@/lib/admin/schemas"
import type { AdminItemRow } from "@/lib/admin/queries"
import type { AdminListRow } from "@/lib/admin/queries"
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Separator } from "@/components/ui/separator"
import { ImageUploader } from "./image-uploader"

interface ItemFormProps {
  mode: "create" | "edit"
  initial?: AdminItemRow
  categories: Category[]
  tags: Tag[]
  lists: AdminListRow[]
  locale: string
}

const CONDITIONS = [
  "new",
  "like_new",
  "excellent",
  "good",
  "fair",
  "needs_repair",
] as const
const CURRENCIES = ["USD", "CRC"] as const

export function ItemForm({
  mode,
  initial,
  categories,
  tags,
  lists,
  locale,
}: ItemFormProps) {
  const t = useTranslations("admin.itemForm")
  const tItem = useTranslations("item")
  const router = useRouter()
  const [tagsOpen, setTagsOpen] = useState(false)
  const [listsOpen, setListsOpen] = useState(false)
  const [savedItemId, setSavedItemId] = useState<string | null>(
    initial?.id ?? null
  )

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
      currency: initial?.currency ?? "USD",
      quantity: initial?.quantity ?? 1,
      condition: initial?.condition ?? "good",
      availability_status: initial?.availability_status ?? "available",
      payment_status: initial?.payment_status ?? "unpaid",
      fulfillment_status: initial?.fulfillment_status ?? "pending_pickup",
      category_id: initial?.category_id ?? null,
      location_area: initial?.location_area ?? "",
      comparison_url: initial?.comparison_url ?? "",
      comparison_price: initial?.comparison_price ?? null,
      tag_ids: initial?.tags.map((t) => t.id) ?? [],
      list_ids: initial?.list_ids ?? [],
    },
  })

  // Auto-generate slug from name when creating
  const watchName = form.watch("name")
  useEffect(() => {
    if (mode === "create" && watchName) {
      form.setValue("slug", slugify(watchName), { shouldValidate: false })
    }
  }, [watchName, mode, form])

  const onSubmit = async (values: ItemInput) => {
    const supabase = createClient()

    const itemData = {
      name: values.name,
      name_en: values.name_en || null,
      slug: values.slug,
      description: values.description || null,
      description_en: values.description_en || null,
      price: values.price,
      currency: values.currency,
      quantity: values.quantity,
      condition: values.condition,
      availability_status: values.availability_status,
      payment_status: values.payment_status,
      fulfillment_status: values.fulfillment_status,
      category_id: values.category_id || null,
      location_area: values.location_area || null,
      comparison_url: values.comparison_url || null,
      comparison_price: values.comparison_price ?? null,
    }

    let itemId: string

    if (mode === "create") {
      const { data, error } = await supabase
        .from("items")
        .insert(itemData)
        .select("id")
        .single()
      if (error) {
        if (error.code === "23505") {
          form.setError("slug", { message: t("slugTaken") })
          return
        }
        toast.error(t("error"))
        return
      }
      itemId = data.id
      setSavedItemId(itemId)
    } else {
      itemId = initial!.id
      const { error } = await supabase
        .from("items")
        .update(itemData)
        .eq("id", itemId)
      if (error) {
        if (error.code === "23505") {
          form.setError("slug", { message: t("slugTaken") })
          return
        }
        toast.error(t("error"))
        return
      }
    }

    // Sync tags: delete existing then insert new
    await supabase.from("item_tags").delete().eq("item_id", itemId)
    if (values.tag_ids.length > 0) {
      await supabase
        .from("item_tags")
        .insert(
          values.tag_ids.map((tagId) => ({ item_id: itemId, tag_id: tagId }))
        )
    }

    // Sync list memberships: delete existing then insert new
    await supabase.from("list_items").delete().eq("item_id", itemId)
    if (values.list_ids.length > 0) {
      await supabase.from("list_items").insert(
        values.list_ids.map((listId, idx) => ({
          item_id: itemId,
          list_id: listId,
          sort_order: idx,
        }))
      )
    }

    if (mode === "create") {
      toast.success(t("createSuccess"))
      router.push(
        `/${locale}/admin/items/${itemId}` as Parameters<typeof router.push>[0]
      )
    } else {
      toast.success(t("updateSuccess"))
    }
  }

  const watchTagIds = form.watch("tag_ids")
  const watchListIds = form.watch("list_ids")

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Section: Basics */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("sections.basics")}</h2>
          <Separator />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.name")}</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.description")}</FormLabel>
                <FormControl>
                  <Textarea rows={4} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
                  <Textarea rows={4} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormDescription>
                  {t("fields.descriptionEnHint")}
                </FormDescription>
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
                    <SelectTrigger>
                      <SelectValue placeholder={t("fields.noCategory")}>
                        {field.value === null || field.value === undefined
                          ? t("fields.noCategory")
                          : (categories.find((c) => c.id === field.value)
                              ?.name ?? t("fields.noCategory"))}
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">
                      {t("fields.noCategory")}
                    </SelectItem>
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
        </section>

        {/* Section: Pricing */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("sections.pricing")}</h2>
          <Separator />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.price")}</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.currency")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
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
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.quantity")}</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} step={1} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        {/* Section: Status */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("sections.status")}</h2>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <FormField
              control={form.control}
              name="condition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.condition")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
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
              name="availability_status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.availabilityStatus")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="available">
                        {tItem("availability.available")}
                      </SelectItem>
                      <SelectItem value="requested">
                        {tItem("availability.requested")}
                      </SelectItem>
                      <SelectItem value="sold">
                        {tItem("availability.sold")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="payment_status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.paymentStatus")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unpaid">
                        {tItem("payment.unpaid")}
                      </SelectItem>
                      <SelectItem value="paid">
                        {tItem("payment.paid")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="fulfillment_status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.fulfillmentStatus")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pending_pickup">
                        {tItem("fulfillment.pending_pickup")}
                      </SelectItem>
                      <SelectItem value="delivered">
                        {tItem("fulfillment.delivered")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        {/* Section: Details */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("sections.details")}</h2>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="location_area"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Area / Neighborhood</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Guachipelín, Escazú, Costa Rica"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormDescription>
                    Physical area where the item is located (neighborhood, city, country).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="comparison_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fields.comparisonUrl")}</FormLabel>
                  <FormControl>
                    <Input type="url" {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormDescription>
                    {t("fields.comparisonUrlHint")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="comparison_price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Comparison Price (optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Price of same item new"
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === "" ? null : Number(e.target.value)
                        )
                      }
                    />
                  </FormControl>
                  <FormDescription>
                    If set, a savings badge will appear on the public item page.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        {/* Section: Tags */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("sections.tags")}</h2>
          <Separator />
          <FormField
            control={form.control}
            name="tag_ids"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.tags")}</FormLabel>
                <FormDescription>{t("fields.tagsHint")}</FormDescription>
                <div className="flex flex-wrap gap-2 mb-2">
                  {watchTagIds.map((tagId) => {
                    const tag = tags.find((t) => t.id === tagId)
                    if (!tag) return null
                    return (
                      <Badge key={tagId} variant="secondary" className="gap-1">
                        {tag.name}
                        <button
                          type="button"
                          onClick={() =>
                            field.onChange(
                              field.value.filter((id) => id !== tagId)
                            )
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
                    Select tags
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search tags..." />
                      <CommandList>
                        <CommandEmpty>No tags found.</CommandEmpty>
                        <CommandGroup>
                          {tags.map((tag) => {
                            const selected = field.value.includes(tag.id)
                            return (
                              <CommandItem
                                key={tag.id}
                                onSelect={() => {
                                  field.onChange(
                                    selected
                                      ? field.value.filter(
                                          (id) => id !== tag.id
                                        )
                                      : [...field.value, tag.id]
                                  )
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selected ? "opacity-100" : "opacity-0"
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
        </section>

        {/* Section: Collections */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("sections.lists")}</h2>
          <Separator />
          <FormField
            control={form.control}
            name="list_ids"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.lists")}</FormLabel>
                <FormDescription>{t("fields.listsHint")}</FormDescription>
                <div className="flex flex-wrap gap-2 mb-2">
                  {watchListIds.map((listId) => {
                    const list = lists.find((l) => l.id === listId)
                    if (!list) return null
                    return (
                      <Badge key={listId} variant="secondary" className="gap-1">
                        {list.name}
                        <button
                          type="button"
                          onClick={() =>
                            field.onChange(
                              field.value.filter((id) => id !== listId)
                            )
                          }
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )
                  })}
                </div>
                <Popover open={listsOpen} onOpenChange={setListsOpen}>
                  <PopoverTrigger
                    render={
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-medium transition-colors hover:bg-muted"
                      />
                    }
                  >
                    <ChevronsUpDown className="h-4 w-4" />
                    Select collections
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search collections..." />
                      <CommandList>
                        <CommandEmpty>No collections found.</CommandEmpty>
                        <CommandGroup>
                          {lists.map((list) => {
                            const selected = field.value.includes(list.id)
                            return (
                              <CommandItem
                                key={list.id}
                                onSelect={() => {
                                  field.onChange(
                                    selected
                                      ? field.value.filter(
                                          (id) => id !== list.id
                                        )
                                      : [...field.value, list.id]
                                  )
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selected ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {list.name}
                                {!list.is_public && (
                                  <span className="ml-auto text-xs text-muted-foreground">
                                    private
                                  </span>
                                )}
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
        </section>

        {/* Section: Images (only available after item is saved) */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("sections.images")}</h2>
          <Separator />
          {savedItemId ? (
            <ImageUploader
              itemId={savedItemId}
              initialImages={initial?.images ?? []}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Save the item first to upload images.
            </p>
          )}
        </section>

        <div className="flex gap-3">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? t("saving") : t("save")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              router.push(
                `/${locale}/admin/items` as Parameters<typeof router.push>[0]
              )
            }
          >
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  )
}
