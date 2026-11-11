"use client"

import { useEffect, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { Check, ChevronsUpDown, X, GripVertical } from "lucide-react"
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { createClient } from "@/lib/supabase/client"
import { listSchema, type ListInput, slugify } from "@/lib/admin/schemas"
import type { AdminListRow, AdminItemRow } from "@/lib/admin/queries"
import { getImagePublicUrl } from "@/lib/catalog/image"
import Image from "next/image"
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
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { PhoneInput } from "@/components/ui/phone-input"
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

interface ListEditorProps {
  mode: "create" | "edit"
  initial?: AdminListRow & { whatsapp_phone?: string }
  initialItemIds: string[]
  allItems: AdminItemRow[]
  locale: string
}

// ---------------------------------------------------------------------------
// Sortable item row inside the list editor
// ---------------------------------------------------------------------------

interface SortableItemRowProps {
  id: string
  item: AdminItemRow
  onRemove: (id: string) => void
}

function SortableItemRow({ id, item, onRemove }: SortableItemRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const primaryImage =
    item.images.find((img) => img.is_primary) ?? item.images[0]

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-card p-2 text-sm",
        isDragging && "opacity-50 shadow-lift"
      )}
    >
      {/* Drag handle */}
      <button
        type="button"
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground p-1"
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Thumbnail */}
      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md bg-muted">
        {primaryImage ? (
          <Image
            src={getImagePublicUrl(primaryImage.storage_path)}
            alt={primaryImage.alt_text ?? item.name}
            fill
            sizes="36px"
            className="object-cover"
          />
        ) : (
          <div className="h-full w-full" />
        )}
      </div>

      {/* Name */}
      <span className="flex-1 min-w-0 truncate font-medium">{item.name}</span>

      {/* Remove */}
      <button
        type="button"
        className="p-1 text-muted-foreground hover:text-foreground rounded"
        onClick={() => onRemove(id)}
        aria-label={`Remove ${item.name}`}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function ListEditor({
  mode,
  initial,
  initialItemIds,
  allItems,
  locale: _locale,
}: ListEditorProps) {
  const t = useTranslations("admin.listEditor")
  const router = useRouter()
  const [itemsOpen, setItemsOpen] = useState(false)
  const [selectedItemIds, setSelectedItemIds] =
    useState<string[]>(initialItemIds)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    })
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setSelectedItemIds((prev) => {
        const oldIndex = prev.indexOf(active.id as string)
        const newIndex = prev.indexOf(over.id as string)
        return arrayMove(prev, oldIndex, newIndex)
      })
    }
  }

  const form = useForm<ListInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(listSchema) as any,
    defaultValues: {
      name: initial?.name ?? "",
      slug: initial?.slug ?? "",
      description: initial?.description ?? "",
      is_public: initial?.is_public ?? false,
      show_sold_items: initial?.show_sold_items ?? true,
      whatsapp_phone: initial?.whatsapp_phone ?? "",
      item_ids: initialItemIds,
    },
  })

  // Auto-generate slug from name when creating
  const watchName = useWatch({ control: form.control, name: "name" })
  useEffect(() => {
    if (mode === "create" && watchName) {
      form.setValue("slug", slugify(watchName), { shouldValidate: false })
    }
  }, [watchName, mode, form])

  const onSubmit = async (values: ListInput) => {
    const supabase = createClient()

    const listData = {
      name: values.name,
      slug: values.slug,
      description: values.description || null,
      is_public: values.is_public,
      show_sold_items: values.show_sold_items,
    }

    let listId: string

    if (mode === "create") {
      // whatsapp_phone is NOT NULL on public.lists, so the initial insert
      // must include it even though the PUT call below (via the
      // service-role-backed /phone route — the only path that can read it
      // back, since authenticated's column grant on lists excludes
      // whatsapp_phone) is what's authoritative for edits going forward.
      const { data, error } = await supabase
        .from("lists")
        .insert({ ...listData, whatsapp_phone: values.whatsapp_phone })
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
      listId = data.id
    } else {
      listId = initial!.id
      const { error } = await supabase
        .from("lists")
        .update(listData)
        .eq("id", listId)
      if (error) {
        if (error.code === "23505") {
          form.setError("slug", { message: t("slugTaken") })
          return
        }
        toast.error(t("error"))
        return
      }
    }

    // Send whatsapp_phone via the secure server route
    const phoneRes = await fetch(`/api/admin/lists/${listId}/phone`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: values.whatsapp_phone }),
    })
    if (!phoneRes.ok) {
      toast.error(t("error"))
      return
    }

    // Sync list_items
    await supabase.from("list_items").delete().eq("list_id", listId)
    if (selectedItemIds.length > 0) {
      await supabase.from("list_items").insert(
        selectedItemIds.map((itemId, idx) => ({
          list_id: listId,
          item_id: itemId,
          sort_order: idx,
        }))
      )
    }

    if (mode === "create") {
      toast.success(t("createSuccess"))
      router.push(
        `/admin/lists/${listId}` as Parameters<typeof router.push>[0]
      )
    } else {
      toast.success(t("updateSuccess"))
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Basic fields */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">Details</h2>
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
                  <Textarea rows={3} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        {/* Visibility */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">Visibility</h2>
          <Separator />
          <FormField
            control={form.control}
            name="is_public"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">
                    {t("fields.isPublic")}
                  </FormLabel>
                  <FormDescription>{t("fields.isPublicHint")}</FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="show_sold_items"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">
                    {t("fields.showSoldItems")}
                  </FormLabel>
                  <FormDescription>
                    {t("fields.showSoldItemsHint")}
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </section>

        {/* WhatsApp phone */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">WhatsApp</h2>
          <Separator />
          <FormField
            control={form.control}
            name="whatsapp_phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.whatsappPhone")}</FormLabel>
                <FormControl>
                  <PhoneInput
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={field.disabled}
                  />
                </FormControl>
                <FormDescription>
                  {t("fields.whatsappPhoneHint")}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        {/* Items */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t("fields.items")}</h2>
          <Separator />
          <div className="space-y-2">
            {selectedItemIds.length > 0 && (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={selectedItemIds}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-1">
                    {selectedItemIds.map((itemId) => {
                      const item = allItems.find((i) => i.id === itemId)
                      if (!item) return null
                      return (
                        <SortableItemRow
                          key={itemId}
                          id={itemId}
                          item={item}
                          onRemove={(id) =>
                            setSelectedItemIds((prev) =>
                              prev.filter((x) => x !== id)
                            )
                          }
                        />
                      )
                    })}
                  </div>
                </SortableContext>
              </DndContext>
            )}
            <Popover open={itemsOpen} onOpenChange={setItemsOpen}>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-medium transition-colors hover:bg-muted"
                  />
                }
              >
                <ChevronsUpDown className="h-4 w-4" />
                {t("fields.addItems")}
              </PopoverTrigger>
              <PopoverContent className="w-72 p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search items..." />
                  <CommandList>
                    <CommandEmpty>No items found.</CommandEmpty>
                    <CommandGroup>
                      {allItems.map((item) => {
                        const selected = selectedItemIds.includes(item.id)
                        return (
                          <CommandItem
                            key={item.id}
                            onSelect={() => {
                              setSelectedItemIds((prev) =>
                                selected
                                  ? prev.filter((id) => id !== item.id)
                                  : [...prev, item.id]
                              )
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selected ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm truncate">{item.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {item.availability_status}
                              </p>
                            </div>
                          </CommandItem>
                        )
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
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
                `/admin/lists` as Parameters<typeof router.push>[0]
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
