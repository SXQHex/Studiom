import type { ReactNode } from "react"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { initialsOf } from "@workspace/ui/lib/initials"

import { shortOf } from "./session-desk-text"

/** A member with their small avatar (target `.who`). */
export function Who({
  name,
  children,
}: {
  name: string
  children?: ReactNode
}) {
  return (
    <span className="flex items-center gap-2.5">
      <Avatar size="sm" aria-hidden>
        <AvatarFallback className="text-foreground">
          {initialsOf(name, "tr")}
        </AvatarFallback>
      </Avatar>
      {children ?? shortOf(name)}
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
