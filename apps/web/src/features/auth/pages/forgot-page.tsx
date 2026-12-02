import { useMutation } from "@tanstack/react-query"
import { forgotPassword } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"

import { useAppForm } from "@/components/forms/app-form"
import { callOperation } from "@/lib/api/client"

import { AuthHeading, AuthLayout } from "@/features/auth/components/auth-layout"
import { BackToLogin } from "@/features/auth/components/back-to-login"
import { SentStep } from "@/features/auth/components/sent-step"

export function ForgotPage() {
  const { t } = useTranslation("public-auth")
  const ask = useMutation({
    mutationFn: (email: string) => callOperation(forgotPassword, { email }),
  })
  const form = useAppForm({
    defaultValues: { email: "" },
    validators: { onSubmit: z.object({ email: z.email() }) },
    onSubmit: ({ value }) => {
      ask.mutate(value.email)
    },
  })

  return (
    <AuthLayout>
      {ask.isSuccess ? (
        <SentStep
          hint={t("forgot.sent", { email: ask.variables })}
          previewHref={
            ask.data.previewToken === null
              ? null
              : `/auth/reset?token=${ask.data.previewToken}`
          }
        />
      ) : (
        <form.AppForm>
          <form.Form className="gap-6">
            <FieldGroup>
              <AuthHeading title={t("forgot.title")} hint={t("forgot.hint")} />
              <Field>
                <FieldLabel htmlFor="email">{t("fields.email")}</FieldLabel>
                <form.AppField name="email">
                  {(field) => (
                    <field.TextInput
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="m@example.com"
                      required
                    />
                  )}
                </form.AppField>
              </Field>
              {ask.isError ? <FieldError>{t("failed")}</FieldError> : null}
              <Field>
                <Button type="submit" isDisabled={ask.isPending}>
                  {t("forgot.submit")}
                </Button>
                <BackToLogin />
              </Field>
            </FieldGroup>
          </form.Form>
        </form.AppForm>
      )}
    </AuthLayout>
  )
}
