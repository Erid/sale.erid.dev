import { cn } from "@/lib/utils"

interface SectionHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  action?: React.ReactNode
  as?: "h1" | "h2" | "h3"
  align?: "left" | "center"
  className?: string
}

/**
 * Eyebrow + title + optional description + optional action.
 * Replaces ad-hoc h1/h2 + p combos throughout the app.
 */
export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  as: Tag = "h2",
  align = "left",
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn("space-y-1.5", align === "center" && "text-center", className)}>
      {eyebrow && <p className={cn("label-mono", align === "center" && "mx-auto")}>{eyebrow}</p>}
      <div
        className={cn(
          "flex items-start justify-between gap-4",
          align === "center" && "justify-center",
        )}
      >
        <Tag className="text-xl font-bold leading-tight text-foreground">{title}</Tag>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {description && (
        <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">{description}</p>
      )}
    </div>
  )
}
