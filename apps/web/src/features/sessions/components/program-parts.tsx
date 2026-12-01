import { LockIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Label } from "react-aria-components"

import { Button } from "@workspace/ui/components/button"

import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import { Switch } from "@workspace/ui/components/switch"

/** One button of a target `.seg` group: a plain button that reports whether it is on. */
export function Segment({
  isSelected,
  onChange,
  children,
}: {
  isSelected: boolean
  onChange: (on: boolean) => void
  children: ReactNode
}) {
  return (
    <Button
      variant="ghost"
      aria-pressed={isSelected}
      onPress={() => {
        onChange(!isSelected)
      }}
      className="h-7.5 min-w-9 gap-1 rounded-md px-3 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-[0_1px_2px_oklch(0_0_0/8%)] dark:hover:bg-transparent"
    >
      {children}
    </Button>
  )
}

/** One line of an effect list: what changes, its new value, and a note (target `.aff`). */
export interface Effect {
  label: string
  value: string
  note?: string
}

/** What a change does, line by line (target `.sub` + `.aff`). */
export function Effects({
  title,
  rows,
}: {
  title?: string
  rows: readonly Effect[]
}) {
  return (
    <div>
      {title === undefined ? null : (
        <p className="text-[0.8125rem] font-medium">{title}</p>
      )}
      <ul
        className={
          title === undefined
            ? "divide-y overflow-hidden rounded-[0.625rem] border"
            : "mt-2 divide-y overflow-hidden rounded-[0.625rem] border"
        }
      >
        {rows.map((row) => (
          <li key={row.label} className="grid gap-0.5 px-3 py-2.5">
            <span className="flex justify-between gap-3">
              <span>{row.label}</span>
              <b className="text-end font-medium tabular-nums">{row.value}</b>
            </span>
            {row.note === undefined || row.note === "" ? null : (
              <span className="text-[0.8125rem] text-muted-foreground">
                {row.note}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A switch with its title and a line under it (target `.opt-row`). */
export function SwitchRow({
  title,
  description,
  isSelected,
  onChange,
}: {
  title: string
  description: string
  isSelected: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-[0.8125rem] text-muted-foreground tabular-nums">
          {description}
        </p>
      </div>
      <Switch aria-label={title} isSelected={isSelected} onChange={onChange} />
    </div>
  )
}

/** A choice between cards with a title and a hint each (target `.scope` + `.opt`). */
export function OptionCards<Id extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string
  value: Id | null
  options: readonly {
    id: Id
    title: string
    hint: string
    disabled?: boolean
  }[]
  onChange: (id: Id) => void
}) {
  return (
    <RadioGroup
      value={value}
      onChange={(key) => {
        const picked = options.find((o) => o.id === key)
        if (picked) onChange(picked.id)
      }}
      className="gap-2"
    >
      <Label className="mb-0.5 text-sm font-medium">{legend}</Label>
      {options.map((o) => (
        <RadioGroupItem
          key={o.id}
          value={o.id}
          isDisabled={o.disabled === true}
          className="rounded-lg border px-3 py-2.5 data-[selected]:border-foreground"
        >
          <span>
            <b className="block font-medium">{o.title}</b>
            <small className="block text-xs text-muted-foreground">
              {o.hint}
            </small>
          </span>
        </RadioGroupItem>
      ))}
    </RadioGroup>
  )
}

/** Why a change cannot be saved (target `.mg-warn`). */
export function Warning({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-[color-mix(in_oklab,var(--destructive)_40%,var(--border))] px-3 py-2.5 text-[0.8125rem] text-destructive"
    >
      {/* Drawn inline: a shared lucide chunk would grow the entry's preload map. */}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 size-3.5 shrink-0"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="m4.9 4.9 14.2 14.2" />
      </svg>
      <span>{children}</span>
    </p>
  )
}

/** A quiet line under a form (target `.note`). */
export function Note({
  children,
  icon = true,
}: {
  children: ReactNode
  icon?: boolean
}) {
  return (
    <p className="flex items-start gap-2 text-xs text-muted-foreground">
      {icon ? (
        <LockIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      ) : null}
      <span>{children}</span>
    </p>
  )
}
