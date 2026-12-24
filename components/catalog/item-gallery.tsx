"use client"

import { useState, useCallback, useEffect } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { useSwipe } from "@/lib/hooks/use-swipe"
import type { ItemImage } from "@/lib/catalog/types"

interface ItemGalleryProps {
  images: ItemImage[]
  itemName: string
}

export function ItemGallery({ images, itemName }: ItemGalleryProps) {
  const t = useTranslations("item.gallery")
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const activeImage = images[activeIndex]

  const prev = useCallback(() => {
    setActiveIndex((i) => (i === 0 ? images.length - 1 : i - 1))
  }, [images.length])

  const next = useCallback(() => {
    setActiveIndex((i) => (i === images.length - 1 ? 0 : i + 1))
  }, [images.length])

  const swipeRef = useSwipe<HTMLDivElement>({
    onSwipeLeft: next,
    onSwipeRight: prev,
  })
  const lightboxSwipeRef = useSwipe<HTMLDivElement>({
    onSwipeLeft: next,
    onSwipeRight: prev,
  })

  // Keyboard navigation
  useEffect(() => {
    if (!lightboxOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev()
      else if (e.key === "ArrowRight") next()
      else if (e.key === "Escape") setLightboxOpen(false)
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [lightboxOpen, prev, next])

  if (images.length === 0) {
    return (
      <div className="aspect-square w-full rounded-3xl bg-muted flex items-center justify-center ring-1 ring-border/50">
        <svg
          className="h-12 w-12 text-muted-foreground/30"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden
        >
          <rect x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.5" />
          <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="1.5" />
          <path
            d="m21 15-5-5L5 21"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    )
  }

  return (
    <>
      {/* Main image */}
      <div className="space-y-3">
        <div
          ref={swipeRef}
          className="group relative overflow-hidden rounded-3xl bg-muted cursor-zoom-in touch-pan-y ring-1 ring-border/40 shadow-soft"
          onClick={() => setLightboxOpen(true)}
        >
          <Image
            src={getImagePublicUrl(activeImage.storage_path)}
            alt={activeImage.alt_text ?? itemName}
            width={activeImage.width}
            height={activeImage.height}
            className="w-full h-auto object-contain max-h-[65vh] transition-transform duration-500 group-hover:scale-[1.01]"
            priority
          />

          {/* Nav arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  prev()
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 text-foreground shadow-soft hover:bg-background transition-all opacity-0 group-hover:opacity-100 min-h-10 min-w-10 flex items-center justify-center"
                aria-label={t("prev")}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  next()
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 text-foreground shadow-soft hover:bg-background transition-all opacity-0 group-hover:opacity-100 min-h-10 min-w-10 flex items-center justify-center"
                aria-label={t("next")}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Zoom + counter */}
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <div className="rounded-full bg-background/80 backdrop-blur-sm p-2 text-foreground/80 opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="h-4 w-4" />
            </div>
          </div>
          {images.length > 1 && (
            <div className="absolute bottom-3 right-3 rounded-full bg-black/40 backdrop-blur-sm px-2.5 py-1 text-xs text-white font-medium">
              {t("imageOf", { current: activeIndex + 1, total: images.length })}
            </div>
          )}
        </div>

        {/* Thumbnails */}
        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {images.map((img, i) => (
              <button
                key={img.id}
                onClick={() => setActiveIndex(i)}
                className={cn(
                  "shrink-0 h-16 w-16 overflow-hidden rounded-xl ring-2 transition-all duration-200",
                  i === activeIndex
                    ? "ring-primary scale-105 shadow-soft"
                    : "ring-transparent opacity-55 hover:opacity-90 hover:scale-105",
                )}
              >
                <Image
                  src={getImagePublicUrl(img.storage_path)}
                  alt={img.alt_text ?? `${itemName} ${i + 1}`}
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          ref={lightboxSwipeRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-sm touch-pan-y"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 rounded-full bg-white/10 hover:bg-white/20 p-3 text-white transition-colors min-h-11 min-w-11 flex items-center justify-center"
            aria-label={t("close")}
          >
            <X className="h-5 w-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  prev()
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 hover:bg-white/20 p-3 text-white transition-colors min-h-11 min-w-11 flex items-center justify-center"
                aria-label={t("prev")}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  next()
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 hover:bg-white/20 p-3 text-white transition-colors min-h-11 min-w-11 flex items-center justify-center"
                aria-label={t("next")}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="relative max-w-[90vw] max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <Image
              src={getImagePublicUrl(activeImage.storage_path)}
              alt={activeImage.alt_text ?? itemName}
              width={activeImage.width}
              height={activeImage.height}
              className="max-w-full max-h-[90vh] object-contain rounded-xl"
            />
            {images.length > 1 && (
              <p className="mt-3 text-center text-xs text-white/50">
                {t("imageOf", {
                  current: activeIndex + 1,
                  total: images.length,
                })}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  )
}
