import { createFormHook, createFormHookContexts } from "@tanstack/react-form"

import { Button } from "@workspace/ui/components/button"
import { Checkbox, CheckboxRow } from "@workspace/ui/components/checkbox"
import { FieldError } from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { Switch } from "@workspace/ui/components/switch"
import { Textarea } from "@workspace/ui/components/textarea"

import { DateText, TimeText } from "./date-time-fields"
import { NumberText } from "./number-text"
import { SelectBox } from "./select-box"

const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()

/** Invalid once the person has tried to submit and the schema refused the value. */
function useInvalid() {
  const field = useFieldContext<unknown>()
  return field.state.meta.isTouched && field.state.meta.errors.length > 0
}

/** The id of the field's message, so the box can point at it. */
function useErrorId() {
  const field = useFieldContext<unknown>()
  return `${field.form.formId}-${field.name}-error`
}

/** Points an invalid box at its message as well as at its own description. */
function useDescribedBy(own: string | undefined) {
  const invalid = useInvalid()
  const errorId = useErrorId()
  const ids = [own, invalid ? errorId : undefined].filter(Boolean).join(" ")
  return ids === "" ? {} : { "aria-describedby": ids }
}

/**
 * The field's schema messages, under the field (shadcn `FieldError`). A schema
 * message is the text to show: build the schema where the texts are known.
 */
function Errors() {
  const field = useFieldContext<unknown>()
  const invalid = useInvalid()
  if (!invalid) return null
  const errorId = useErrorId()
  const errors = field.state.meta.errors.map((error: unknown) =>
    typeof error === "object" && error !== null && "message" in error
      ? { message: String(error.message) }
      : { message: String(error) }
  )
  return <FieldError id={errorId} errors={errors} />
}

type Bound<T> = Omit<T, "name" | "value" | "defaultValue" | "onChange">

/** A text box bound to a string field. */
function TextInput(props: Bound<React.ComponentProps<typeof Input>>) {
  const field = useFieldContext<string>()
  const invalid = useInvalid()
  const describedBy = useDescribedBy(props["aria-describedby"])
  return (
    <Input
      {...(invalid ? { "aria-invalid": true } : {})}
      {...props}
      {...describedBy}
      name={field.name}
      value={field.state.value}
      onBlur={field.handleBlur}
      onChange={(event) => {
        field.handleChange(event.target.value)
      }}
    />
  )
}

/** A text area bound to a string field. */
function TextAreaInput(props: Bound<React.ComponentProps<typeof Textarea>>) {
  const field = useFieldContext<string>()
  const invalid = useInvalid()
  const describedBy = useDescribedBy(props["aria-describedby"])
  return (
    <Textarea
      {...(invalid ? { "aria-invalid": true } : {})}
      {...props}
      {...describedBy}
      name={field.name}
      value={field.state.value}
      onBlur={field.handleBlur}
      onChange={(event) => {
        field.handleChange(event.target.value)
      }}
    />
  )
}

/** A number box bound to a field that holds the typed digits. */
function NumberInput(props: Bound<React.ComponentProps<typeof NumberText>>) {
  const field = useFieldContext<string>()
  return (
    <NumberText
      {...props}
      value={field.state.value}
      onChange={(value) => {
        field.handleChange(value)
      }}
    />
  )
}

/** A date box bound to an ISO date string field ("2026-11-28"). */
function DateInput(props: Bound<React.ComponentProps<typeof DateText>>) {
  const field = useFieldContext<string>()
  return (
    <DateText
      {...props}
      value={field.state.value}
      onChange={(value) => {
        field.handleChange(value)
      }}
    />
  )
}

/** A time box bound to a "14:00" string field. */
function TimeInput(props: Bound<React.ComponentProps<typeof TimeText>>) {
  const field = useFieldContext<string>()
  return (
    <TimeText
      {...props}
      value={field.state.value}
      onChange={(value) => {
        field.handleChange(value)
      }}
    />
  )
}

/** A select bound to a string field. */
function SelectInput(props: Bound<React.ComponentProps<typeof SelectBox>>) {
  const field = useFieldContext<string>()
  return (
    <SelectBox
      {...props}
      value={field.state.value}
      onChange={(value) => {
        field.handleChange(value)
      }}
    />
  )
}

/** A checkbox bound to a boolean field. */
function CheckboxInput(
  props: Omit<React.ComponentProps<typeof Checkbox>, "isSelected" | "onChange">
) {
  const field = useFieldContext<boolean>()
  return (
    <Checkbox
      {...props}
      name={field.name}
      isSelected={field.state.value}
      onChange={(on) => {
        field.handleChange(on)
      }}
    />
  )
}

/** A checkbox row (box beside its text) bound to a boolean field. */
function CheckboxRowInput(
  props: Omit<
    React.ComponentProps<typeof CheckboxRow>,
    "isSelected" | "onChange"
  >
) {
  const field = useFieldContext<boolean>()
  return (
    <CheckboxRow
      {...props}
      name={field.name}
      isSelected={field.state.value}
      onChange={(on) => {
        field.handleChange(on)
      }}
    />
  )
}

/** A switch bound to a boolean field. */
function SwitchInput(
  props: Omit<React.ComponentProps<typeof Switch>, "isSelected" | "onChange">
) {
  const field = useFieldContext<boolean>()
  return (
    <Switch
      {...props}
      name={field.name}
      isSelected={field.state.value}
      onChange={(on) => {
        field.handleChange(on)
      }}
    />
  )
}

/** The form element: submitting runs the form's Zod schema, then its `onSubmit`. */
function AppFormRoot(
  props: Omit<React.ComponentProps<typeof Form>, "onSubmit">
) {
  const form = useFormContext()
  return (
    <Form
      {...props}
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    />
  )
}

/** The submit button; it is off while the form submits. */
function SubmitButton({
  isDisabled = false,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "type">) {
  const form = useFormContext()
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(submitting) => (
        <Button
          type="submit"
          isDisabled={isDisabled || submitting}
          {...props}
        />
      )}
    </form.Subscribe>
  )
}

/**
 * Forms are TanStack Form with a Zod schema, drawn with shadcn `Field` on
 * react-aria (ADR-018, ADR-025). `form.AppForm` > `form.Form` wraps the fields.
 */
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    Errors,
    TextInput,
    TextAreaInput,
    NumberInput,
    DateInput,
    TimeInput,
    SelectInput,
    CheckboxInput,
    CheckboxRowInput,
    SwitchInput,
  },
  formComponents: { Form: AppFormRoot, SubmitButton },
})
