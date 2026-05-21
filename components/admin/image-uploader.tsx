"use client"

import { useState, useRef, useCallback } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { Upload, Trash2, Star, GripVertical } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getImagePublicUrl } from "@/lib/catalog/image"
import type { ItemImage } from "@/lib/catalog/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]
const MAX_BYTES = 10 * 1024 * 1024 // 10 MB

interface ImageUploaderProps {
  itemId: string
  initialImages?: ItemImage[]
}

function measureImage(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new window.Image()
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
      URL.revokeObjectURL(url)
    }
    img.onerror = reject
    img.src = url
  })
}

function getExt(file: File): string {
  const mime = file.type
  if (mime === "image/png") return "png"
  if (mime === "image/webp") return "webp"
  if (mime === "image/gif") return "gif"
  return "jpg"
}

export function ImageUploader({
  itemId,
  initialImages = [],
}: ImageUploaderProps) {
  const t = useTranslations("admin.imageUploader")
  const [images, setImages] = useState<ItemImage[]>(initialImages)
  const [uploading, setUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const uploadFile = useCallback(
    async (file: File) => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(t("invalidType"))
        return
      }
      if (file.size > MAX_BYTES) {
        toast.error(t("maxSize"))
        return
      }

      const { width, height } = await measureImage(file)
      const ext = getExt(file)
      const storagePath = `${itemId}/${crypto.randomUUID()}.${ext}`
      const supabase = createClient()

      const { error: uploadError } = await supabase.storage
        .from("item-images")
        .upload(storagePath, file, { contentType: file.type, upsert: false })

      if (uploadError) {
        toast.error(t("uploadError"))
        return
      }

      const isPrimary = images.length === 0
      const { data: inserted, error: insertError } = await supabase
        .from("item_images")
        .insert({
          item_id: itemId,
          storage_path: storagePath,
          width,
          height,
          sort_order: images.length,
          is_primary: isPrimary,
          alt_text: null,
        })
        .select("*")
        .single()

      if (insertError || !inserted) {
        toast.error(t("uploadError"))
        return
      }

      setImages((prev) => [...prev, inserted as ItemImage])
    },
    [itemId, images.length, t]
  )

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      setUploading(true)
      for (const file of Array.from(files)) {
        await uploadFile(file)
      }
      setUploading(false)
    },
    [uploadFile]
  )

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleSetPrimary = async (imageId: string) => {
    const supabase = createClient()
    const updated = images.map((img) => ({
      ...img,
      is_primary: img.id === imageId,
    }))
    // Update all in batch
    await Promise.all(
      updated.map((img) =>
        supabase
          .from("item_images")
          .update({ is_primary: img.is_primary })
          .eq("id", img.id)
      )
    )
    setImages(updated)
  }

  const handleAltChange = async (imageId: string, altText: string) => {
    const supabase = createClient()
    await supabase
      .from("item_images")
      .update({ alt_text: altText })
      .eq("id", imageId)
    setImages((prev) =>
      prev.map((img) =>
        img.id === imageId ? { ...img, alt_text: altText } : img
      )
    )
  }

  const handleDelete = async (image: ItemImage) => {
    const supabase = createClient()
    await supabase.storage.from("item-images").remove([image.storage_path])
    await supabase.from("item_images").delete().eq("id", image.id)

    const remaining = images.filter((img) => img.id !== image.id)
    // If deleted image was primary, set first remaining as primary
    if (image.is_primary && remaining.length > 0) {
      const supabase2 = createClient()
      await supabase2
        .from("item_images")
        .update({ is_primary: true })
        .eq("id", remaining[0].id)
      remaining[0] = { ...remaining[0], is_primary: true }
    }
    setImages(remaining)
  }

  // Drag-and-drop reorder
  const handleDragStart = (id: string) => setDraggedId(id)
  const handleDragEnd = async () => {
    setDraggedId(null)
    setDragOverId(null)
    // Persist updated sort_orders
    const supabase = createClient()
    await Promise.all(
      images.map((img, idx) =>
        supabase
          .from("item_images")
          .update({ sort_order: idx })
          .eq("id", img.id)
      )
    )
  }

  const handleDragOver = (e: React.DragEvent, overId: string) => {
    e.preventDefault()
    if (overId !== draggedId) setDragOverId(overId)
  }

  const handleDropOnImage = (e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    if (!draggedId || draggedId === targetId) return
    const fromIdx = images.findIndex((img) => img.id === draggedId)
    const toIdx = images.findIndex((img) => img.id === targetId)
    if (fromIdx === -1 || toIdx === -1) return
    const reordered = [...images]
    const [moved] = reordered.splice(fromIdx, 1)
    reordered.splice(toIdx, 0, moved)
    setImages(reordered)
    setDragOverId(null)
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
          isDragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50",
          uploading && "pointer-events-none opacity-50"
        )}
        onClick={() => fileInputRef.current?.click()}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm font-medium">
          {uploading ? t("uploading") : t("drop")}
        </p>
        <p className="text-xs text-muted-foreground mt-1">{t("dropHint")}</p>
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_TYPES.join(",")}
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
      </div>

      {/* Image thumbnails */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((image) => (
            <div
              key={image.id}
              draggable
              onDragStart={() => handleDragStart(image.id)}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => handleDragOver(e, image.id)}
              onDrop={(e) => handleDropOnImage(e, image.id)}
              className={cn(
                "group relative rounded-lg border overflow-hidden bg-muted",
                image.id === dragOverId && "ring-2 ring-primary",
                image.id === draggedId && "opacity-50"
              )}
            >
              {/* Thumbnail */}
              <div className="relative aspect-square">
                <Image
                  src={getImagePublicUrl(image.storage_path)}
                  alt={image.alt_text ?? ""}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 50vw, 25vw"
                />
                {/* Drag handle */}
                <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 cursor-grab">
                  <GripVertical className="h-4 w-4 text-white drop-shadow" />
                </div>
                {/* Primary badge */}
                {image.is_primary && (
                  <div className="absolute top-1 right-1">
                    <span className="bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded">
                      {t("primary")}
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-2 space-y-2">
                <Input
                  placeholder={t("alt")}
                  defaultValue={image.alt_text ?? ""}
                  className="text-xs h-7"
                  onBlur={(e) => handleAltChange(image.id, e.target.value)}
                />
                <div className="flex gap-1">
                  {!image.is_primary && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs flex-1 gap-1"
                      onClick={() => handleSetPrimary(image.id)}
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
                    onClick={() => handleDelete(image)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
