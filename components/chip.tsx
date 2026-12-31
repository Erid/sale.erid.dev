"use client"

import { cn } from "@/lib/utils"

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  children: React.ReactNode
}

/**
 * Pill-shaped toggle button used in filter bars, tag rows, and category rails.
 */
export function Chip({ active, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-150 shrink-0 cursor-pointer",
        "disabled:pointer-events-none disabled:opacity-50",
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "border-border bg-card text-foreground hover:border-border-strong hover:bg-muted",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
