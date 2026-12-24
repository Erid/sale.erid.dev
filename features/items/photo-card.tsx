import Image from "next/image"
import { useTranslations } from "next-intl"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Star, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getImagePublicUrl } from "@/lib/catalog/image"
import type { ItemImage } from "@/lib/catalog/types"
import { cn } from "@/lib/utils"

interface PhotoCardProps {
  photo: ItemImage
  onDescribe: (altText: string) => void
  onSetMain: () => void
  onDelete: () => void
}

/** One photo of an item, with its actions. Dragging the handle moves it among the others. */
export function PhotoCard({ photo, onDescribe, onSetMain, onDelete }: PhotoCardProps) {
  const t = useTranslations("admin.imageUploader")
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: photo.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("rounded-lg border overflow-hidden bg-muted", isDragging && "opacity-50")}
    >
      <div className="relative aspect-square">
        <Image
          src={getImagePublicUrl(photo.storage_path)}
          alt={photo.alt_text ?? ""}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 50vw, 25vw"
        />
        <button
          type="button"
          className="absolute top-1 left-1 cursor-grab touch-none rounded bg-black/50 p-2 text-white"
          {...attributes}
          {...listeners}
          aria-label={t("reorder")}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        {photo.is_primary && (
          <span className="absolute top-1 right-1 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded">
            {t("primary")}
          </span>
        )}
      </div>

      <div className="p-2 space-y-2">
        <Input
          placeholder={t("alt")}
          aria-label={t("alt")}
          defaultValue={photo.alt_text ?? ""}
          className="text-xs h-7"
          onBlur={(event) => {
            if (event.target.value !== (photo.alt_text ?? "")) onDescribe(event.target.value)
          }}
          onKeyDown={(event) => {
            // Enter saves this text, not the item form around it.
            if (event.key !== "Enter") return
            event.preventDefault()
            event.currentTarget.blur()
          }}
        />
        <div className="flex gap-1">
          {!photo.is_primary && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto min-h-7 min-w-0 shrink text-xs flex-1 gap-1 whitespace-normal"
              onClick={onSetMain}
            >
              <Star className="h-3 w-3" />
              {t("setPrimary")}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-destructive hover:text-destructive"
            aria-label={t("delete")}
            onClick={onDelete}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  )
}
