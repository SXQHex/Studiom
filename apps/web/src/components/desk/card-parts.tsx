import type { ReactNode } from "react"

/** A small count beside a tab or a button's label (target `.pill-n`). */
export function CountPill({ children }: { children: ReactNode }) {
  return (
    <span className="ms-0.5 min-w-5 rounded-full bg-secondary px-1.5 text-center text-[0.6875rem] leading-[1.125rem] text-foreground tabular-nums">
      {children}
    </span>
  )
}

/** The quiet line at the bottom of a card (target `.card-f`). */
export function CardFoot({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-b-xl border-t bg-muted/50 px-5 py-2.5">
      {children}
    </div>
  )
}

/** A card's toolbar row (target `.toolbar`). */
export function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div
      data-slot="toolbar"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3"
    >
      {children}
    </div>
  )
}

/** A small muted status line (target `.status`). */
export function CardNote({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={`text-[0.8125rem] text-muted-foreground ${className ?? ""}`}
    >
      {children}
    </span>
  )
}
