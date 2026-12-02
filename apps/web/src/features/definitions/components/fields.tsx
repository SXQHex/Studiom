import type { ReactNode } from "react"

import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Label } from "@workspace/ui/components/label"

/** One on/off setting with what it does under its name. */
export function CheckboxRow({
  id,
  label,
  description,
  isSelected,
  isDisabled,
  onChange,
}: {
  id: string
  label: string
  description?: string
  isSelected: boolean
  isDisabled?: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <Field orientation="horizontal">
      <Checkbox
        id={id}
        isSelected={isSelected}
        isDisabled={isDisabled ?? false}
        onChange={onChange}
        {...(description === undefined
          ? {}
          : { "aria-describedby": `${id}-text` })}
      />
      <FieldContent>
        <FieldLabel htmlFor={id} className="font-normal">
          {label}
        </FieldLabel>
        {description === undefined ? null : (
          <FieldDescription id={`${id}-text`}>{description}</FieldDescription>
        )}
      </FieldContent>
    </Field>
  )
}

/** A choice from a short fixed list, as a select with its label and hint. */
export function OptionSelect<Value extends string>({
  label,
  hint,
  value,
  options,
  isDisabled,
  onChange,
}: {
  label: string
  hint?: ReactNode
  value: Value
  options: readonly { id: Value; label: string }[]
  isDisabled?: boolean
  onChange: (value: Value) => void
}) {
  return (
    <Select
      className="flex w-full max-w-72 flex-col gap-2"
      value={value}
      isDisabled={isDisabled ?? false}
      onChange={(key) => {
        const next = options.find((o) => o.id === key)
        if (next) onChange(next.id)
      }}
    >
      <Label className="text-sm font-medium">{label}</Label>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.id} id={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
      {hint === undefined ? null : (
        <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </Select>
  )
}
