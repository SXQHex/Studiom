import { useMutation } from "@tanstack/react-query"
import { forgotPassword } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { callOperation } from "@/lib/api/client"

import { AuthHeading, AuthLayout } from "@/features/auth/components/auth-layout"
import { BackToLogin } from "@/features/auth/components/back-to-login"
import { textOf } from "@/features/auth/components/form-data"
import { SentStep } from "@/features/auth/components/sent-step"

export function ForgotPage() {
  const { t } = useTranslation("public-auth")
  const ask = useMutation({
    mutationFn: (email: string) => callOperation(forgotPassword, { email }),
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
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            ask.mutate(textOf(new FormData(event.currentTarget), "email"))
          }}
        >
          <FieldGroup>
            <AuthHeading title={t("forgot.title")} hint={t("forgot.hint")} />
            <Field>
              <FieldLabel htmlFor="email">{t("fields.email")}</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="m@example.com"
                required
              />
            </Field>
            {ask.isError ? <FieldError>{t("failed")}</FieldError> : null}
            <Field>
              <Button type="submit" isDisabled={ask.isPending}>
                {t("forgot.submit")}
              </Button>
              <BackToLogin />
            </Field>
          </FieldGroup>
        </form>
      )}
    </AuthLayout>
  )
}
