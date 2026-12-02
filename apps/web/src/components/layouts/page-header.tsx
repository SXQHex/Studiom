import type { ReactNode } from "react"

/**
 * The top of a drawn page: its title, a line on what it is for and its actions
 * (the target's `.page-head`). Actions wrap under the title when the row is full.
 */
export function PageHeader({
  title,
  description,
  meta,
  children,
}: {
  title: string
  description?: string
  /** What sits under the title instead of a line, such as status badges. */
  meta?: ReactNode
  /** Page actions, for example the button that creates a record. */
  children?: ReactNode
}) {
  return (
    <header
      data-slot="page-header"
      className="flex flex-wrap items-end justify-between gap-4"
    >
      <div>
        <h1 className="text-2xl/tight font-semibold tracking-[-0.02em] text-balance">
          {title}
        </h1>
        {description === undefined ? null : (
          <p className="mt-1 text-muted-foreground">{description}</p>
        )}
        {meta}
      </div>
      {children === undefined ? null : (
        <div className="flex flex-wrap gap-2">{children}</div>
      )}
    </header>
  )
}

/**
 * The padded column a drawn page lays its header and sections in (the target's
 * `.main`): 1.25rem above, 3rem below, 2rem at the sides and 1rem on narrow screens.
 */
export function PageBody({ children }: { children: ReactNode }) {
  return (
    <div className="@container/main flex w-full max-w-[76rem] flex-1 flex-col gap-4 px-4 pt-5 pb-12 text-sm/normal min-[56.3125rem]:px-8">
      {children}
    </div>
  )
}
