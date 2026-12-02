import { useMutation } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { signIn } from "@workspace/contracts/auth"
import { cn } from "cn"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@workspace/ui/components/field"
import { Link } from "@workspace/ui/components/link"

import { useAppForm } from "@/components/forms/app-form"
import { ApiRequestError, callOperation } from "@/lib/api/client"

import { GoogleButton } from "./google-button"
import { useGoogle } from "./use-google"
import { useSignedIn } from "./use-signed-in"

export function LoginForm({
  invite = "",
  className,
}: {
  className?: string
  /** The invitation to go back to after sign-in. */
  invite?: string
}) {
  const { t } = useTranslation("public-auth")
  const navigate = useNavigate()
  const signedIn = useSignedIn(invite)
  const login = useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      callOperation(signIn, input),
    onSuccess: (result) =>
      result.status === "signed_in"
        ? signedIn(result.session)
        : navigate({
            to: "/auth/mfa",
            search: { challenge: result.challenge, invite },
          }),
  })
  const google = useGoogle("sign_in", invite)
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    onSubmit: ({ value }) => {
      login.mutate(value)
    },
  })

  return (
    <form.AppForm>
      <form.Form className={cn("gap-6", className)}>
        <FieldGroup>
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl font-bold">{t("login.title")}</h1>
            <p className="text-sm text-balance text-muted-foreground">
              {invite === "" ? t("login.hint") : t("login.inviteHint")}
            </p>
          </div>
          <Field>
            <FieldLabel htmlFor="email">{t("fields.email")}</FieldLabel>
            <form.AppField name="email">
              {(field) => (
                <field.TextInput
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="m@example.com"
                  required
                />
              )}
            </form.AppField>
          </Field>
          <Field>
            <div className="flex items-center">
              <FieldLabel htmlFor="password">{t("fields.password")}</FieldLabel>
              <Link
                href="/auth/forgot"
                className="ms-auto text-sm underline-offset-4 hover:underline"
              >
                {t("login.forgot")}
              </Link>
            </div>
            <form.AppField name="password">
              {(field) => (
                <field.TextInput
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              )}
            </form.AppField>
          </Field>
          {login.isError ? (
            <FieldError>
              {login.error instanceof ApiRequestError &&
              login.error.code === "forbidden"
                ? t("login.wrong")
                : t("login.failed")}
            </FieldError>
          ) : null}
          <Field>
            <Button type="submit" isDisabled={login.isPending}>
              {t("login.submit")}
            </Button>
          </Field>
          <FieldSeparator>{t("or")}</FieldSeparator>
          <Field>
            <GoogleButton
              isDisabled={google.isPending}
              onPress={() => {
                google.mutate()
              }}
            >
              {t("login.google")}
            </GoogleButton>
            {google.isError ? (
              <FieldError>
                {google.error instanceof ApiRequestError &&
                google.error.code === "forbidden"
                  ? t("login.googleUnknown")
                  : t("login.failed")}
              </FieldError>
            ) : null}
            <FieldDescription className="text-center">
              {t("login.noAccount")}{" "}
              <Link
                href="/auth/signup"
                className="underline underline-offset-4"
              >
                {t("login.signUp")}
              </Link>
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  )
}
