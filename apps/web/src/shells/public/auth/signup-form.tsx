import { useMutation } from "@tanstack/react-query"
import { passwordRules, signUp } from "@workspace/contracts/auth"
import { locale } from "@workspace/contracts/primitives"
import { cn } from "cn"
import { Link } from "react-aria-components"
import { useTranslation } from "react-i18next"
import type { z } from "zod"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { callOperation } from "@/api/client"

import { splitFullName } from "./full-name"
import { GoogleButton } from "./google-button"

/** What the person has to do next: open the link sent to this address. */
export interface SentLink {
  email: string
  /** Mock mode only; a real backend sends the link by mail. */
  previewToken: string | null
}

const text = (form: FormData, name: string) => {
  const value = form.get(name)
  return typeof value === "string" ? value : ""
}

/** The input that must repeat the password, to give it its own validity message. */
const confirmationOf = (form: HTMLFormElement) => {
  const input = form.elements.namedItem("confirmPassword")
  return input instanceof HTMLInputElement ? input : null
}

export function SignupForm({
  className,
  onSent,
  ...props
}: React.ComponentProps<"form"> & { onSent: (sent: SentLink) => void }) {
  const { t, i18n } = useTranslation("public-auth")
  const register = useMutation({
    mutationFn: (input: z.input<typeof signUp.request>) =>
      callOperation(signUp, input),
    onSuccess: ({ previewToken }, { email }) => {
      onSent({ email, previewToken })
    },
  })

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      onInput={(event) => {
        confirmationOf(event.currentTarget)?.setCustomValidity("")
      }}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const name = splitFullName(text(data, "fullName"))
        const password = text(data, "password")
        if (password !== text(data, "confirmPassword")) {
          const confirmation = confirmationOf(event.currentTarget)
          confirmation?.setCustomValidity(t("errors.passwordMatch"))
          confirmation?.reportValidity()
          return
        }
        if (!name) return
        register.mutate({
          ...name,
          email: text(data, "email"),
          password,
          locale: locale.catch("tr").parse(i18n.resolvedLanguage),
        })
      }}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">{t("signup.title")}</h1>
          <p className="text-sm text-balance text-muted-foreground">
            {t("signup.hint")}
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="name">{t("fields.fullName")}</FieldLabel>
          <Input
            id="name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder={t("fields.fullNameExample")}
            required
            // At least two words: a person record keeps first and last name.
            pattern="\s*\S+(\s+\S+)+\s*"
            title={t("errors.fullName")}
          />
        </Field>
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
          <FieldDescription>{t("fields.emailHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="password">{t("fields.password")}</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={passwordRules.minLength}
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
          <FieldDescription>{t("fields.confirmPasswordHint")}</FieldDescription>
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
          <GoogleButton>{t("signup.google")}</GoogleButton>
          <FieldDescription className="px-6 text-center">
            {t("signup.haveAccount")}{" "}
            <Link href="/auth/login">{t("signup.signIn")}</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
