import { revalidateLogic, useForm } from "@tanstack/react-form"
import { useMutation } from "@tanstack/react-query"
import { passwordRules, signUp } from "@workspace/contracts/auth"
import { locale } from "@workspace/contracts/primitives"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@workspace/ui/components/field"

import { callOperation } from "@/api/client"

import { AuthHeading } from "./auth-layout"
import { GoogleButton } from "./google-button"
import { FormTextField } from "./text-field"

/** What the person has to do next: open the link sent to this address. */
export interface SentLink {
  email: string
  /** Mock mode only; a real backend sends the link by mail. */
  previewToken: string | null
}

export function SignupForm({ onSent }: { onSent: (sent: SentLink) => void }) {
  const { t, i18n } = useTranslation("public-auth")
  const register = useMutation({
    mutationFn: (input: z.input<typeof signUp.request>) =>
      callOperation(signUp, input),
    onSuccess: ({ previewToken }, { email }) => {
      onSent({ email, previewToken })
    },
  })
  const required = z.string().trim().min(1, t("errors.required"))
  const form = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      acceptTerms: false,
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({
        firstName: required,
        lastName: required,
        email: z.email(t("errors.email")),
        password: z
          .string()
          .min(passwordRules.minLength, t("errors.passwordLength"))
          .regex(passwordRules.letter, t("errors.passwordMix"))
          .regex(passwordRules.digit, t("errors.passwordMix")),
        acceptTerms: z.boolean().refine(Boolean, t("errors.terms")),
      }),
    },
    onSubmit: ({ value }) => {
      register.mutate({
        ...value,
        acceptTerms: true,
        locale: locale.catch("tr").parse(i18n.resolvedLanguage),
      })
    },
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <AuthHeading title={t("signup.title")} hint={t("signup.hint")} />
        <form.Field name="firstName">
          {(field) => (
            <FormTextField
              field={field}
              autoComplete="given-name"
              label={t("fields.firstName")}
            />
          )}
        </form.Field>
        <form.Field name="lastName">
          {(field) => (
            <FormTextField
              field={field}
              autoComplete="family-name"
              label={t("fields.lastName")}
            />
          )}
        </form.Field>
        <form.Field name="email">
          {(field) => (
            <FormTextField
              field={field}
              type="email"
              autoComplete="email"
              label={t("fields.email")}
            />
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <FormTextField
              field={field}
              type="password"
              autoComplete="new-password"
              label={t("fields.password")}
              hint={t("fields.passwordHint")}
            />
          )}
        </form.Field>
        <form.Field name="acceptTerms">
          {(field) => {
            const error = field.state.meta.errors[0]?.message
            return (
              <div className="flex flex-col gap-2">
                <Field orientation="horizontal">
                  <Checkbox
                    id="accept-terms"
                    name={field.name}
                    isSelected={field.state.value}
                    onChange={field.handleChange}
                    onBlur={field.handleBlur}
                    isInvalid={error !== undefined}
                  />
                  <FieldLabel htmlFor="accept-terms">
                    {t("fields.terms")}
                  </FieldLabel>
                </Field>
                {error === undefined ? null : <FieldError>{error}</FieldError>}
              </div>
            )
          }}
        </form.Field>
        {register.isError ? (
          <FieldError>{t("signup.failed")}</FieldError>
        ) : null}
        <Button type="submit" isDisabled={register.isPending}>
          {t("signup.submit")}
        </Button>
        <FieldSeparator>{t("or")}</FieldSeparator>
        <GoogleButton />
        <p className="text-center text-sm text-muted-foreground">
          {t("signup.haveAccount")}{" "}
          <LinkButton href="/auth/login" variant="link" className="h-auto p-0">
            {t("signup.signIn")}
          </LinkButton>
        </p>
      </FieldGroup>
    </form>
  )
}
