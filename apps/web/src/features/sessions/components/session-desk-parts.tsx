import type { ReactNode } from "react"
import { TabsTrigger } from "@workspace/ui/components/tabs"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { initialsOf } from "@workspace/ui/lib/initials"

import { CountPill } from "@/components/desk/card-parts"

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

/** A tab of a desk card, with an optional count pill (target `.tabs` + `.pill-n`). */
export function DeskTab({
  id,
  count,
  children,
}: {
  id: string
  count?: number
  children: ReactNode
}) {
  return (
    <TabsTrigger
      id={id}
      className="h-7.5 flex-initial gap-2 border-0 px-3 leading-[1.1] whitespace-normal text-muted-foreground data-selected:shadow-[0_1px_2px_oklch(0_0_0/8%)] dark:data-selected:border-transparent dark:data-selected:bg-background"
    >
      {children}
      {count === undefined ? null : <CountPill>{count}</CountPill>}
    </TabsTrigger>
  )
}

/** One fact of a desk's facts card (target `.facts > div`). */
export function Fact({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`grid gap-0.5 px-5 py-3 ${className ?? ""}`}>
      <span className="text-xs/normal text-muted-foreground">{label}</span>
      <b className="font-medium">{children}</b>
    </div>
  )
}

/** An outlined button in the destructive colour (target `.btn.danger`). */
export const dangerButton =
  "border-[color-mix(in_oklab,var(--destructive)_40%,var(--input))] text-destructive hover:bg-[color-mix(in_oklab,var(--destructive)_8%,var(--background))] hover:text-destructive"
