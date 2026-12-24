"use client"

import { useId, useState, type DragEvent } from "react"
import { useTranslations } from "next-intl"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable"
import { toast } from "sonner"
import { Upload } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { ItemImage } from "@/lib/catalog/types"
import { orFailed } from "@/lib/or-failed"
import { cn } from "@/lib/utils"
import { deletePhoto, describePhoto, setMainPhoto, sortPhotos } from "./photo-actions"
import { PhotoCard } from "./photo-card"
import { PHOTO_TYPES, uploadPhoto } from "./upload-photo"

interface PhotoEditorProps {
  itemId: string
  initialPhotos: ItemImage[]
}

/** An item's photos. Every change is saved at once, apart from the item form around it. */
export function PhotoEditor({ itemId, initialPhotos }: PhotoEditorProps) {
  const t = useTranslations("admin.imageUploader")
  const tCommon = useTranslations("common")
  const [photos, setPhotos] = useState(initialPhotos)
  const [isUploading, setIsUploading] = useState(false)
  const [isDropTarget, setIsDropTarget] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ItemImage | null>(null)
  // The library's own ids differ between the server and the browser.
  const dndId = useId()
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function upload(files: File[]) {
    setIsUploading(true)
    for (const file of files) {
      const { photo, problem } = await uploadPhoto(itemId, file)
      if (photo) setPhotos((previous) => [...previous, photo])
      else toast.error(`${file.name}: ${t(problem)}`)
    }
    setIsUploading(false)
  }

  function handleFileDrop(event: DragEvent) {
    event.preventDefault()
    setIsDropTarget(false)
    if (!isUploading) upload(Array.from(event.dataTransfer.files))
  }

  /** Shows a change right away and takes it back if it can't be saved. */
  async function change(next: ItemImage[], save: () => Promise<{ error?: "failed" }>) {
    const previous = photos
    setPhotos(next)
    const { error } = await orFailed(save())
    if (error) {
      setPhotos(previous)
      toast.error(t("saveError"))
    }
  }

  function handleSort({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = photos.findIndex((photo) => photo.id === active.id)
    const to = photos.findIndex((photo) => photo.id === over.id)
    const next = arrayMove(photos, from, to)
    change(next, () => sortPhotos(next.map((photo) => photo.id)))
  }

  function handleDelete() {
    if (!deleteTarget) return
    const { id, is_primary } = deleteTarget
    const rest = photos.filter((photo) => photo.id !== id)
    // The server picks the same new main photo.
    const next = is_primary
      ? rest.map((photo, index) => ({ ...photo, is_primary: index === 0 }))
      : rest
    setDeleteTarget(null)
    change(next, () => deletePhoto(id))
  }

  return (
    <div className="space-y-4">
      <label
        className={cn(
          "block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-ring",
          isDropTarget ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
          isUploading && "pointer-events-none opacity-50",
        )}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDropTarget(true)
        }}
        onDragLeave={() => setIsDropTarget(false)}
        onDrop={handleFileDrop}
      >
        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <span className="block text-sm font-medium">
          {isUploading ? t("uploading") : t("drop")}
        </span>
        <span className="block text-xs text-muted-foreground mt-1">{t("dropHint")}</span>
        <input
          type="file"
          accept={PHOTO_TYPES}
          multiple
          disabled={isUploading}
          className="sr-only"
          onChange={(event) => {
            upload(Array.from(event.target.files ?? []))
            // Otherwise choosing the same file again, after a failure, does nothing.
            event.target.value = ""
          }}
        />
      </label>

      {photos.length > 0 && (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleSort}
        >
          <SortableContext items={photos} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {photos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  onDescribe={(alt_text) =>
                    change(
                      photos.map((other) =>
                        other.id === photo.id ? { ...other, alt_text } : other,
                      ),
                      () => describePhoto(photo.id, alt_text),
                    )
                  }
                  onSetMain={() =>
                    change(
                      photos.map((other) => ({ ...other, is_primary: other.id === photo.id })),
                      () => setMainPhoto(photo.id),
                    )
                  }
                  onDelete={() => setDeleteTarget(photo)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("deleteConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>{tCommon("delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
