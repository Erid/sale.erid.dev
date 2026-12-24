import { ChevronLeft, ChevronRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"

interface PhotoArrowsProps {
  onStep: (by: 1 | -1) => void
  className?: string
}

/** Previous and next buttons at the sides of a photo. */
export function PhotoArrows({ onStep, className }: PhotoArrowsProps) {
  const t = useTranslations("item.gallery")
  const button = cn(
    "absolute top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full transition-all",
    className,
  )

  return (
    <>
      <button
        type="button"
        onClick={() => onStep(-1)}
        className={cn(button, "left-3")}
        aria-label={t("prev")}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => onStep(1)}
        className={cn(button, "right-3")}
        aria-label={t("next")}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </>
  )
}
