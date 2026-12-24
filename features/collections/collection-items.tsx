"use client"

import { useState } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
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
import { Check, ChevronsUpDown, GripVertical, X } from "lucide-react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { AdminItemRow } from "@/lib/admin/queries"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { cn } from "@/lib/utils"

interface CollectionItemsProps {
  /** Everything the seller can add. */
  items: AdminItemRow[]
  /** The collection's items, in order. */
  selectedIds: string[]
  onChange: (selectedIds: string[]) => void
}

/** Adds, removes and reorders a collection's items. */
export function CollectionItems({ items, selectedIds, onChange }: CollectionItemsProps) {
  const t = useTranslations("admin.listEditor")
  const tStatus = useTranslations("item.availability")
  const [open, setOpen] = useState(false)
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
  )

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = selectedIds.indexOf(String(active.id))
    const to = selectedIds.indexOf(String(over.id))
    onChange(arrayMove(selectedIds, from, to))
  }

  return (
    <div className="space-y-2">
      {selectedIds.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={selectedIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-1">
              {selectedIds.map((itemId) => {
                const item = items.find((i) => i.id === itemId)
                if (!item) return null
                return (
                  <SortableItemRow
                    key={itemId}
                    item={item}
                    onRemove={() => onChange(selectedIds.filter((id) => id !== itemId))}
                  />
                )
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}
      <Popover open={open} onOpenChange={setOpen}>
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
            <CommandInput placeholder={t("searchItems")} />
            <CommandList>
              <CommandEmpty>{t("noItems")}</CommandEmpty>
              <CommandGroup>
                {items.map((item) => {
                  const selected = selectedIds.includes(item.id)
                  return (
                    <CommandItem
                      key={item.id}
                      onSelect={() => {
                        onChange(
                          selected
                            ? selectedIds.filter((id) => id !== item.id)
                            : [...selectedIds, item.id],
                        )
                      }}
                    >
                      <Check
                        className={cn("mr-2 h-4 w-4", selected ? "opacity-100" : "opacity-0")}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {tStatus(item.availability_status)}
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
  )
}

interface SortableItemRowProps {
  item: AdminItemRow
  onRemove: () => void
}

function SortableItemRow({ item, onRemove }: SortableItemRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const t = useTranslations("admin.listEditor")
  const primaryImage = item.images.find((img) => img.is_primary) ?? item.images[0]

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-card p-2 text-sm",
        isDragging && "opacity-50 shadow-lift",
      )}
    >
      {/* Drag handle */}
      <button
        type="button"
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground p-1"
        {...attributes}
        {...listeners}
        aria-label={t("dragToReorder")}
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
        onClick={onRemove}
        aria-label={t("removeItem", { name: item.name })}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
