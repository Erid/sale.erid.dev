import { cn } from "@/lib/utils"

interface BrandMarkProps {
  /** Width and height of the tiles in pixels. */
  size?: number
  className?: string
}

/** The tiles and the wordmark. The name is a web address, so it is the same in every language. */
export function BrandMark({ size = 24, className }: BrandMarkProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-[15.5px] leading-none font-extrabold tracking-[-0.025em] text-foreground",
        className,
      )}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden
        className="shrink-0 text-primary"
      >
        <rect x="2" y="2" width="9" height="12" rx="2.5" />
        <rect x="13" y="2" width="9" height="7" rx="2.5" opacity="0.4" />
        <rect x="13" y="11" width="9" height="11" rx="2.5" />
        <rect x="2" y="16" width="9" height="6" rx="2.5" opacity="0.4" />
      </svg>
      <span>
        sale<span className="text-primary">.erid</span>
      </span>
    </span>
  )
}
