"use client"

import { cn } from "@/lib/utils"

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  children: React.ReactNode
}

/**
 * Pill-shaped toggle button used in filter bars, tag rows, and category rails.
 * Active state shows a filled terracotta-tinted pill.
 */
export function Chip({ active, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all duration-150 shrink-0 cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
        "disabled:pointer-events-none disabled:opacity-50",
        active
          ? "bg-primary text-primary-foreground border-primary shadow-soft"
          : "border-border bg-card text-foreground hover:bg-muted hover:border-border/80",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
