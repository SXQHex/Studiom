import type { ReactNode } from "react"

/** The top of a drawn page: its title, a line on what it is for and its actions. */
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  /** Page actions, for example the button that creates a record. */
  children?: ReactNode
}) {
  return (
    <header
      data-slot="page-header"
      className="flex flex-wrap items-end justify-between gap-3"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description === undefined ? null : (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children === undefined ? null : (
        <div className="flex flex-wrap gap-2">{children}</div>
      )}
    </header>
  )
}

/** The padded column a drawn page lays its header and sections in. */
export function PageBody({ children }: { children: ReactNode }) {
  return (
    <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
      {children}
    </div>
  )
}
