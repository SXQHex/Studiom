import { revalidateLogic, useForm } from "@tanstack/react-form"
import { useMutation } from "@tanstack/react-query"
import { signIn } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  FieldError,
  FieldGroup,
  FieldSeparator,
} from "@workspace/ui/components/field"

import { ApiRequestError, callOperation } from "@/api/client"

import { AuthHeading } from "./auth-layout"
import { GoogleButton } from "./google-button"
import { FormTextField } from "./text-field"
import { useSignedIn } from "./use-signed-in"

export function LoginForm() {
  const { t } = useTranslation("public-auth")
  const signedIn = useSignedIn()
  const login = useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      callOperation(signIn, input),
    onSuccess: signedIn,
  })
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({
        email: z.email(t("errors.email")),
        password: z.string().min(1, t("errors.required")),
      }),
    },
    onSubmit: ({ value }) => {
      login.mutate(value)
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
        <AuthHeading title={t("login.title")} hint={t("login.hint")} />
        <form.Field name="email">
          {(field) => (
            <FormTextField
              field={field}
              type="email"
              autoComplete="username"
              label={t("fields.email")}
            />
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <FormTextField
              field={field}
              type="password"
              autoComplete="current-password"
              label={t("fields.password")}
            />
          )}
        </form.Field>
        {login.isError ? (
          <FieldError>
            {login.error instanceof ApiRequestError &&
            login.error.code === "forbidden"
              ? t("login.wrong")
              : t("login.failed")}
          </FieldError>
        ) : null}
        <Button type="submit" isDisabled={login.isPending}>
          {t("login.submit")}
        </Button>
        <FieldSeparator>{t("or")}</FieldSeparator>
        <GoogleButton />
        <p className="text-center text-sm text-muted-foreground">
          {t("login.noAccount")}{" "}
          <LinkButton href="/auth/signup" variant="link" className="h-auto p-0">
            {t("login.signUp")}
          </LinkButton>
        </p>
      </FieldGroup>
    </form>
  )
}
