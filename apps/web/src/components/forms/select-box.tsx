import type { ReactNode } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

/** React Aria keys cannot be empty; "" (no choice, every room…) travels under this key. */
const none = "__none"

/**
 * A select over plain string values, for forms that kept the browser's select until S24.
 * The label is a separate element: give it the id `${id}-label`, or name the select with
 * `label` when no label is shown.
 */
export function SelectBox({
  id,
  label,
  value,
  onChange,
  size = "default",
  className,
  describedBy,
  children,
}: {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  size?: "sm" | "default"
  className?: string
  describedBy?: string
  children: ReactNode
}) {
  return (
    <Select
      {...(id === undefined ? {} : { "aria-labelledby": `${id}-label` })}
      {...(label === undefined ? {} : { "aria-label": label })}
      {...(describedBy === undefined
        ? {}
        : { "aria-describedby": describedBy })}
      className={className ?? "w-full"}
      value={value === "" ? none : value}
      onChange={(key) => {
        if (key === null) return
        const next = String(key)
        onChange(next === none ? "" : next)
      }}
    >
      <SelectTrigger
        size={size}
        className="w-full"
        {...(id === undefined ? {} : { id })}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  )
}

export function SelectBoxOption({
  value,
  children,
}: {
  value: string
  children: string
}) {
  return (
    <SelectItem id={value === "" ? none : value} textValue={children}>
      {children}
    </SelectItem>
  )
}
