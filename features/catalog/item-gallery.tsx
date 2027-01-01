"use client"

import { useState } from "react"
import Image from "next/image"
import { ZoomIn } from "lucide-react"
import { useTranslations } from "next-intl"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import type { ItemImage } from "@/lib/domain"
import { getImagePublicUrl } from "@/lib/photos"
import { cn } from "@/lib/utils"
import { PhotoViewer } from "./photo-viewer"
import { useSwipe } from "./use-swipe"

interface ItemGalleryProps {
  /** At least one. */
  images: ItemImage[]
  itemName: string
  isSold: boolean
}

export function ItemGallery({ images, itemName, isSold }: ItemGalleryProps) {
  const t = useTranslations("item.gallery")
  const [index, setIndex] = useState(0)
  const step = (by: 1 | -1) => setIndex((i) => (i + by + images.length) % images.length)
  const swipeRef = useSwipe({ onSwipeLeft: () => step(1), onSwipeRight: () => step(-1) })
  const photo = images[index]

  return (
    <Dialog>
      <div className="min-w-0 space-y-2">
        <div
          ref={swipeRef}
          className="relative touch-pan-y overflow-hidden rounded-2xl border border-border bg-muted"
        >
          <DialogTrigger
            aria-label={t("enlarge")}
            className="block w-full cursor-zoom-in rounded-2xl focus-visible:-outline-offset-2"
          >
            <Image
              src={getImagePublicUrl(photo.storage_path)}
              alt={photo.alt_text ?? itemName}
              width={photo.width}
              height={photo.height}
              className={cn(
                "h-75 w-full object-cover lg:h-135",
                isSold && "opacity-65 grayscale-[85%]",
              )}
              sizes="(max-width: 1023px) 100vw, 640px"
              preload
              fetchPriority="high"
            />
            <span className="absolute top-2.5 right-2.5 inline-flex h-8.5 items-center gap-1.5 rounded-full border border-border-strong bg-card px-2.75 text-[11.5px] font-bold">
              <ZoomIn className="size-4" />
              {t("enlargeShort")}
            </span>
          </DialogTrigger>
          {images.length > 1 && (
            <p
              aria-live="polite"
              className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-full bg-black/80 px-2.25 py-0.75 font-mono text-[11px] text-white"
            >
              <span aria-hidden>
                {index + 1} / {images.length}
              </span>
              <span className="sr-only">
                {t("imageOf", { current: index + 1, total: images.length })}
              </span>
            </p>
          )}
        </div>

        {images.length > 1 && (
          // The padding leaves room for the focus ring, which the scrolling would cut off.
          <div className="-m-1 no-scrollbar flex gap-2 overflow-x-auto p-1">
            {images.map((image, i) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={t("imageOf", { current: i + 1, total: images.length })}
                aria-current={i === index}
                className={cn(
                  "size-14 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition-opacity",
                  i === index
                    ? "border-primary"
                    : "border-border opacity-65 hover:opacity-100 focus-visible:opacity-100",
                )}
              >
                <Image
                  src={getImagePublicUrl(image.storage_path)}
                  alt=""
                  width={56}
                  height={56}
                  className="size-full object-cover"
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
