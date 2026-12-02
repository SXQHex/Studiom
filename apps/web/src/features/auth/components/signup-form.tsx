import { useMutation } from "@tanstack/react-query"
import { passwordRules, signUp } from "@workspace/contracts/auth"
import { locale } from "@workspace/contracts/primitives"
import { cn } from "cn"
import { useRef } from "react"
import { Trans, useTranslation } from "react-i18next"
import { z } from "zod"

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
import { callOperation } from "@/lib/api/client"

import { splitFullName } from "./full-name"
import { GoogleButton } from "./google-button"
import { passwordsMatch } from "./password-confirmation"
import { rememberInvite } from "./pending-invite"
import { useGoogle } from "./use-google"

/** What the person has to do next: open the link sent to this address. */
export interface SentLink {
  email: string
  /** Mock mode only; a real backend sends the link by mail. */
  previewToken: string | null
}

export function SignupForm({
  invite = "",
  className,
  onSent,
}: {
  className?: string
  /** The invitation to return to once the account is open. */
  invite?: string
  onSent: (sent: SentLink) => void
}) {
  const { t, i18n } = useTranslation("public-auth")
  const register = useMutation({
    mutationFn: (input: z.input<typeof signUp.request>) =>
      callOperation(signUp, input),
    onSuccess: ({ previewToken }, { email }) => {
      if (invite !== "") rememberInvite(invite)
      onSent({ email, previewToken })
    },
  })

  const google = useGoogle("sign_up", invite)
  const terms = useRef<HTMLInputElement>(null)
  const form = useAppForm({
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
    validators: {
      onSubmit: z
        .object({
          fullName: z.string(),
          email: z.string(),
          terms: z.boolean(),
          password: z.string(),
          confirmPassword: z.string(),
        })
        .refine(...passwordsMatch(t("errors.passwordMatch"))),
    },
    onSubmit: ({ value }) => {
      const name = splitFullName(value.fullName)
      if (!name) return
      register.mutate({
        ...name,
        email: value.email,
        password: value.password,
        locale: locale.catch("tr").parse(i18n.resolvedLanguage),
      })
    },
  })

  return (
    <form.AppForm>
      <form.Form className={cn("gap-6", className)}>
        <FieldGroup>
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl font-bold">{t("signup.title")}</h1>
            <p className="text-sm text-balance text-muted-foreground">
              {invite === "" ? t("signup.hint") : t("signup.inviteHint")}
            </p>
          </div>
          <Field>
            <FieldLabel htmlFor="name">{t("fields.fullName")}</FieldLabel>
            <form.AppField name="fullName">
              {(field) => (
                <field.TextInput
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder={t("fields.fullNameExample")}
                  required
                  // At least two words: a person record keeps first and last name.
                  pattern="\s*\S+(\s+\S+)+\s*"
                  title={t("errors.fullName")}
                  className="bg-background"
                />
              )}
            </form.AppField>
          </Field>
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
                  className="bg-background"
                />
              )}
            </form.AppField>
            <FieldDescription>{t("fields.emailHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="password">{t("fields.password")}</FieldLabel>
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
                  className="bg-background"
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
                    className="bg-background"
                  />
                  <field.Errors />
                </>
              )}
            </form.AppField>
            <FieldDescription>
              {t("fields.confirmPasswordHint")}
            </FieldDescription>
          </Field>
          {/* Asked here for both ways in: the password form and Google (ADR-028). */}
          <Field orientation="horizontal">
            <form.AppField name="terms">
              {(field) => (
                <field.CheckboxInput id="terms" isRequired inputRef={terms} />
              )}
            </form.AppField>
            <FieldLabel htmlFor="terms">
              {/* One span: the label lays its children out in a row. */}
              <span>
                <Trans
                  t={t}
                  i18nKey="signup.terms"
                  components={{
                    // The terms page does not exist yet: the link answers 404 until it does.
                    terms: (
                      <Link
                        href="/terms"
                        target="_blank"
                        className="underline underline-offset-4"
                      />
                    ),
                  }}
                />
              </span>
            </FieldLabel>
          </Field>
          {register.isError ? (
            <FieldError>{t("signup.failed")}</FieldError>
          ) : null}
          <Field>
            <Button type="submit" isDisabled={register.isPending}>
              {t("signup.submit")}
            </Button>
          </Field>
          <FieldSeparator>{t("or")}</FieldSeparator>
          <Field>
            <GoogleButton
              isDisabled={google.isPending}
              onPress={() => {
                // Google opens the account at once, so the terms are checked first.
                if (terms.current?.reportValidity() === false) return
                google.mutate()
              }}
            >
              {t("signup.google")}
            </GoogleButton>
            {google.isError ? (
              <FieldError>{t("signup.failed")}</FieldError>
            ) : null}
            <FieldDescription className="px-6 text-center">
              {t("signup.haveAccount")}{" "}
              <Link
                href={
                  invite === ""
                    ? "/auth/login"
                    : `/auth/login?invite=${encodeURIComponent(invite)}`
                }
              >
                {t("signup.signIn")}
              </Link>
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  )
}
