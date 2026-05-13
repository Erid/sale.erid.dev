"use client";

import { useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { getImagePublicUrl } from "@/lib/catalog/image";
import { useSwipe } from "@/lib/hooks/use-swipe";
import type { ItemImage } from "@/lib/catalog/types";

interface ItemGalleryProps {
  images: ItemImage[];
  itemName: string;
}

export function ItemGallery({ images, itemName }: ItemGalleryProps) {
  const t = useTranslations("item.gallery");
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const activeImage = images[activeIndex];

  const prev = useCallback(() => {
    setActiveIndex((i) => (i === 0 ? images.length - 1 : i - 1));
  }, [images.length]);

  const next = useCallback(() => {
    setActiveIndex((i) => (i === images.length - 1 ? 0 : i + 1));
  }, [images.length]);

  const swipeRef = useSwipe<HTMLDivElement>({ onSwipeLeft: next, onSwipeRight: prev });
  const lightboxSwipeRef = useSwipe<HTMLDivElement>({ onSwipeLeft: next, onSwipeRight: prev });

  // Keyboard navigation
  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "Escape") setLightboxOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [lightboxOpen, prev, next]);

  if (images.length === 0) {
    return (
      <div className="aspect-square w-full rounded-xl bg-muted flex items-center justify-center">
        <span className="text-muted-foreground text-sm">No images</span>
      </div>
    );
  }

  return (
    <>
      {/* Main image */}
      <div className="space-y-2">
        <div
          ref={swipeRef}
          className="relative overflow-hidden rounded-xl bg-muted cursor-zoom-in touch-pan-y"
          onClick={() => setLightboxOpen(true)}
        >
          <Image
            src={getImagePublicUrl(activeImage.storage_path)}
            alt={activeImage.alt_text ?? itemName}
            width={activeImage.width}
            height={activeImage.height}
            className="w-full h-auto object-contain max-h-[60vh]"
            priority
          />
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2.5 sm:p-1.5 text-white hover:bg-black/60 transition-colors min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 flex items-center justify-center"
                aria-label={t("prev")}
              >
                <ChevronLeft className="h-5 w-5 sm:h-4 sm:w-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2.5 sm:p-1.5 text-white hover:bg-black/60 transition-colors min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 flex items-center justify-center"
                aria-label={t("next")}
              >
                <ChevronRight className="h-5 w-5 sm:h-4 sm:w-4" />
              </button>
            </>
          )}
          <div className="absolute top-2 right-2 rounded-full bg-black/30 p-2.5 sm:p-1.5 text-white min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 flex items-center justify-center">
            <ZoomIn className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </div>
          {images.length > 1 && (
            <div className="absolute bottom-2 right-2 rounded-full bg-black/40 px-2 py-0.5 text-xs text-white">
              {t("imageOf", { current: activeIndex + 1, total: images.length })}
            </div>
          )}
        </div>

        {/* Thumbnails */}
        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {images.map((img, i) => (
              <button
                key={img.id}
                onClick={() => setActiveIndex(i)}
                className={cn(
                  "shrink-0 h-16 w-16 overflow-hidden rounded-md border-2 transition-all",
                  i === activeIndex
                    ? "border-primary"
                    : "border-transparent opacity-60 hover:opacity-100"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 touch-pan-y"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors min-h-11 min-w-11 flex items-center justify-center"
            aria-label={t("close")}
          >
            <X className="h-5 w-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 transition-colors min-h-11 min-w-11 flex items-center justify-center"
                aria-label={t("prev")}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 transition-colors min-h-11 min-w-11 flex items-center justify-center"
                aria-label={t("next")}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="relative max-w-[90vw] max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={getImagePublicUrl(activeImage.storage_path)}
              alt={activeImage.alt_text ?? itemName}
              width={activeImage.width}
              height={activeImage.height}
              className="max-w-full max-h-[90vh] object-contain"
            />
            {images.length > 1 && (
              <p className="mt-2 text-center text-xs text-white/60">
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
  );
}
