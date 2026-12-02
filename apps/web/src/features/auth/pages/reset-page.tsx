import { useMutation } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { passwordRules, resetPassword } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { StateView } from "@workspace/ui/components/state-view"

import { useAppForm } from "@/components/forms/app-form"
import { ApiRequestError, callOperation } from "@/lib/api/client"

import { AuthHeading, AuthLayout } from "@/features/auth/components/auth-layout"
import { AuthMessage } from "@/features/auth/components/auth-message"
import { passwordsMatch } from "@/features/auth/components/password-confirmation"

const route = getRouteApi("/auth/reset")

/** Where the link in the password mail lands. The link works once. */
export function ResetPage() {
  const { t } = useTranslation("public-auth")
  const { token } = route.useSearch()
  const reset = useMutation({
    mutationFn: (password: string) =>
      callOperation(resetPassword, { token, password }),
  })
  const form = useAppForm({
    defaultValues: { password: "", confirmPassword: "" },
    validators: {
      onSubmit: z
        .object({
          password: z.string(),
          confirmPassword: z.string(),
        })
        .refine(...passwordsMatch(t("errors.passwordMatch"))),
    },
    onSubmit: ({ value }) => {
      reset.mutate(value.password)
    },
  })
  const used =
    reset.error instanceof ApiRequestError && reset.error.code === "not_found"

  if (token === "" || used) {
    return (
      <AuthLayout>
        <StateView
          kind="error"
          headingLevel={1}
          title={t("link.invalidTitle")}
          description={t("link.invalidText")}
        >
          <LinkButton href="/auth/forgot">{t("reset.again")}</LinkButton>
        </StateView>
      </AuthLayout>
    )
  }

  if (reset.isSuccess) {
    return (
      <AuthLayout>
        <AuthMessage title={t("reset.doneTitle")} hint={t("reset.doneText")}>
          <Field>
            <LinkButton href="/auth/login">{t("login.submit")}</LinkButton>
          </Field>
        </AuthMessage>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <form.AppForm>
        <form.Form className="gap-6">
          <FieldGroup>
            <AuthHeading title={t("reset.title")} hint={t("reset.hint")} />
            <Field>
              <FieldLabel htmlFor="password">
                {t("fields.newPassword")}
              </FieldLabel>
              <form.AppField name="password">
                {(field) => (
                  <field.TextInput
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={passwordRules.minLength}
                    pattern={passwordRules.pattern}
                    title={t("fields.passwordHint")}
                    required
                  />
                )}
              </form.AppField>
              <FieldDescription>{t("fields.passwordHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="confirm-password">
                {t("fields.confirmPassword")}
              </FieldLabel>
              <form.AppField name="confirmPassword">
                {(field) => (
                  <>
                    <field.TextInput
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      required
                    />
                    <field.Errors />
                  </>
                )}
              </form.AppField>
              <FieldDescription>
                {t("fields.confirmPasswordHint")}
              </FieldDescription>
            </Field>
            {reset.isError ? <FieldError>{t("failed")}</FieldError> : null}
            <Field>
              <Button type="submit" isDisabled={reset.isPending}>
                {t("reset.submit")}
              </Button>
            </Field>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
    </AuthLayout>
  )
}
