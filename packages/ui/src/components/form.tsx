import { cn } from "cn"
import { Form as FormPrimitive, type FormProps } from "react-aria-components"

/**
 * The form element. Fields inside it report their validation through
 * react-aria; the values and their schema live in TanStack Form.
 */
function Form({ className, ...props }: FormProps) {
  return (
    <FormPrimitive
      data-slot="form"
      className={cn("flex flex-col", className)}
      {...props}
    />
  )
}

export { Form }
