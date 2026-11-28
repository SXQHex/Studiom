import { Text, TextField } from "react-aria-components"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

/** One TanStack Form value in a React Aria text field with the shadcn field look. */
export function FormTextField({
  field,
  label,
  hint,
  type = "text",
  autoComplete,
}: {
  field: {
    name: string
    state: {
      value: string
      meta: { errors: readonly ({ message?: string } | undefined)[] }
    }
    handleChange: (value: string) => void
    handleBlur: () => void
  }
  label: string
  hint?: string
  type?: "text" | "email" | "password"
  autoComplete: string
}) {
  const error = field.state.meta.errors[0]?.message

  return (
    <TextField
      name={field.name}
      type={type}
      autoComplete={autoComplete}
      value={field.state.value}
      onChange={field.handleChange}
      onBlur={field.handleBlur}
      isInvalid={error !== undefined}
      validationBehavior="aria"
    >
      <Field data-invalid={error === undefined ? undefined : true}>
        <FieldLabel>{label}</FieldLabel>
        <Input />
        {hint === undefined ? null : (
          <FieldDescription>
            <Text slot="description">{hint}</Text>
          </FieldDescription>
        )}
        {error === undefined ? null : (
          <FieldError>
            <Text slot="errorMessage">{error}</Text>
          </FieldError>
        )}
      </Field>
    </TextField>
  )
}
