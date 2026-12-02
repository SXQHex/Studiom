import { createFormHookContexts } from "@tanstack/react-form"

/** The contexts that tie the field components to the form around them. */
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
