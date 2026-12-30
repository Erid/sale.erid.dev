interface PageHeaderProps {
  title: string
  /** A line under the title, such as a count. */
  description?: React.ReactNode
  /** Buttons or links at the end of the row. On a narrow screen they move below the title. */
  action?: React.ReactNode
}

/** The heading of a seller page. */
export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}
