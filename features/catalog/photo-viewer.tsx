import Image from "next/image"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { useTranslations } from "next-intl"
import { DialogClose, DialogPortal, DialogTitle } from "@/components/ui/dialog"
import type { ItemImage } from "@/lib/domain"
import { getImagePublicUrl } from "@/lib/photos"
import { PhotoArrows } from "./photo-arrows"
import { useSwipe } from "./use-swipe"

interface PhotoViewerProps {
  photo: ItemImage
  index: number
  total: number
  name: string
  onStep: (by: 1 | -1) => void
}

/** One photo over the whole screen, inside the gallery's Dialog. Arrow keys and swipes change it. */
export function PhotoViewer({ photo, index, total, name, onStep }: PhotoViewerProps) {
  const t = useTranslations("item.gallery")
  const swipeRef = useSwipe({ onSwipeLeft: () => onStep(1), onSwipeRight: () => onStep(-1) })

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowLeft") onStep(-1)
    if (event.key === "ArrowRight") onStep(1)
  }

  return (
    <DialogPortal>
      {/* DialogContent is a small centred card, so this uses the plain dialog underneath it. */}
      <DialogPrimitive.Popup
        ref={swipeRef}
        onKeyDown={onKeyDown}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-sm touch-pan-y outline-none"
      >
        <DialogTitle className="sr-only">{name}</DialogTitle>
        {/* Pressing beside the photo closes it. The X does the same for keyboards. */}
        <DialogClose tabIndex={-1} aria-hidden className="absolute inset-0 cursor-default" />
        <div className="relative max-w-[90vw] pointer-events-none">
          <Image
            src={getImagePublicUrl(photo.storage_path)}
            alt={photo.alt_text ?? name}
            width={photo.width}
            height={photo.height}
            className="w-auto max-w-full max-h-[85vh] object-contain rounded-xl pointer-events-auto"
          />
          {total > 1 && (
            <p aria-live="polite" className="mt-3 text-center text-xs text-white/70">
              {t("imageOf", { current: index + 1, total })}
            </p>
          )}
        </div>
        {total > 1 && (
          <PhotoArrows onStep={onStep} className="bg-white/10 hover:bg-white/20 text-white" />
        )}
        <DialogClose
          aria-label={t("close")}
          className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </DialogClose>
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}
