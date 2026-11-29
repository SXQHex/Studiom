import { useMutation } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { passwordRules, resetPassword } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { StateView } from "@workspace/ui/components/state-view"

import { ApiRequestError, callOperation } from "@/lib/api/client"

import { AuthHeading, AuthLayout } from "@/features/auth/components/auth-layout"
import { AuthMessage } from "@/features/auth/components/auth-message"
import { textOf } from "@/features/auth/components/form-data"
import {
  clearConfirmationError,
  passwordsMatch,
} from "@/features/auth/components/password-confirmation"

const route = getRouteApi("/auth/reset")

/** Where the link in the password mail lands. The link works once. */
export function ResetPage() {
  const { t } = useTranslation("public-auth")
  const { token } = route.useSearch()
  const reset = useMutation({
    mutationFn: (password: string) =>
      callOperation(resetPassword, { token, password }),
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
      <form
        className="flex flex-col gap-6"
        onInput={(event) => {
          clearConfirmationError(event.currentTarget)
        }}
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          if (!passwordsMatch(form, t("errors.passwordMatch"))) return
          reset.mutate(textOf(new FormData(form), "password"))
        }}
      >
        <FieldGroup>
          <AuthHeading title={t("reset.title")} hint={t("reset.hint")} />
          <Field>
            <FieldLabel htmlFor="password">
              {t("fields.newPassword")}
            </FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={passwordRules.minLength}
              pattern={passwordRules.pattern}
              title={t("fields.passwordHint")}
              required
            />
            <FieldDescription>{t("fields.passwordHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="confirm-password">
              {t("fields.confirmPassword")}
            </FieldLabel>
            <Input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
            />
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
      </form>
    </AuthLayout>
  )
}
