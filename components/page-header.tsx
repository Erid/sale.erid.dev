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
      <div className="min-w-0 flex-1 basis-40">
        <h1 className="text-xl leading-tight font-extrabold tracking-tight lg:text-2xl">{title}</h1>
        {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}
