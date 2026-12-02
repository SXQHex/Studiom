import { cn } from "cn"
import {
  NumberField as NumberFieldPrimitive,
  type NumberFieldProps,
} from "react-aria-components"

import { Input } from "@workspace/ui/components/input"

/** A number typed and shown in the locale's own format (ADR-025); looks like `Input`. */
function NumberField({
  className,
  placeholder,
  ...props
}: Omit<NumberFieldProps, "children" | "className"> & {
  className?: string
  placeholder?: string
}) {
  return (
    <NumberFieldPrimitive data-slot="number-field" {...props}>
      <Input
        className={cn("tabular-nums", className)}
        {...(placeholder === undefined ? {} : { placeholder })}
      />
    </NumberFieldPrimitive>
  )
}

export { NumberField }
