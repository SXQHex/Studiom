import { createFormHook } from "@tanstack/react-form"

import { fieldContext, formContext } from "./form-context"
import {
  AppFormRoot,
  CheckboxInput,
  CheckboxRowInput,
  DateInput,
  Errors,
  NumberInput,
  SelectInput,
  SubmitButton,
  SwitchInput,
  TextAreaInput,
  TextInput,
  TimeInput,
} from "./form-fields"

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
