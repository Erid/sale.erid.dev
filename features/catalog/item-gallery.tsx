"use client"

import { useState } from "react"
import Image from "next/image"
import { ImageIcon, ZoomIn } from "lucide-react"
import { useTranslations } from "next-intl"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import type { ItemImage } from "@/lib/domain"
import { getImagePublicUrl } from "@/lib/photos"
import { cn } from "@/lib/utils"
import { PhotoArrows } from "./photo-arrows"
import { PhotoViewer } from "./photo-viewer"
import { useSwipe } from "./use-swipe"

interface ItemGalleryProps {
  images: ItemImage[]
  itemName: string
}

export function ItemGallery({ images, itemName }: ItemGalleryProps) {
  const t = useTranslations("item.gallery")
  const [index, setIndex] = useState(0)
  const step = (by: 1 | -1) => setIndex((i) => (i + by + images.length) % images.length)
  const swipeRef = useSwipe({ onSwipeLeft: () => step(1), onSwipeRight: () => step(-1) })
  const photo = images[index]

  if (!photo) {
    return (
      <div className="aspect-square w-full rounded-3xl bg-muted flex items-center justify-center ring-1 ring-border/50">
        <ImageIcon className="h-12 w-12 text-muted-foreground/30" aria-hidden />
      </div>
    )
  }

  return (
    <Dialog>
      <div className="space-y-3">
        <div
          ref={swipeRef}
          className="group relative overflow-hidden rounded-3xl bg-muted touch-pan-y ring-1 ring-border/40 shadow-soft"
        >
          <DialogTrigger
            aria-label={t("enlarge")}
            className="block w-full cursor-zoom-in rounded-3xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <Image
              src={getImagePublicUrl(photo.storage_path)}
              alt={photo.alt_text ?? itemName}
              width={photo.width}
              height={photo.height}
              className="w-full h-auto object-contain max-h-[65vh] transition-transform duration-500 group-hover:scale-[1.01]"
              sizes="(max-width: 1024px) 100vw, 50vw"
              preload
            />
            <span className="absolute top-3 right-3 rounded-full bg-background/80 backdrop-blur-sm p-2 text-foreground/80 opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="h-4 w-4" aria-hidden />
            </span>
          </DialogTrigger>
          {images.length > 1 && (
            <>
              <PhotoArrows
                onStep={step}
                className="bg-background/80 text-foreground shadow-soft hover:bg-background opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              />
              <div className="absolute bottom-3 right-3 rounded-full bg-black/40 backdrop-blur-sm px-2.5 py-1 text-xs text-white font-medium pointer-events-none">
                {t("imageOf", { current: index + 1, total: images.length })}
              </div>
            </>
          )}
        </div>

        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto p-1 -m-1 no-scrollbar">
            {images.map((image, i) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={t("imageOf", { current: i + 1, total: images.length })}
                aria-current={i === index}
                className={cn(
                  "shrink-0 h-16 w-16 overflow-hidden rounded-xl ring-2 transition-all duration-200",
                  i === index
                    ? "ring-primary scale-105 shadow-soft"
                    : "ring-transparent opacity-55 hover:opacity-90 hover:scale-105 focus-visible:opacity-100 focus-visible:ring-ring",
                )}
              >
                <Image
                  src={getImagePublicUrl(image.storage_path)}
                  alt=""
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <PhotoViewer
        photo={photo}
        index={index}
        total={images.length}
        name={itemName}
        onStep={step}
      />
    </Dialog>
  )
}
