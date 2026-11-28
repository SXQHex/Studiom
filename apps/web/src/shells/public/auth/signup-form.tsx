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
          <Button variant="outline" type="button">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path
                d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
                fill="currentColor"
              />
            </svg>
            {t("signup.github")}
          </Button>
          <FieldDescription className="px-6 text-center">
            {t("signup.haveAccount")}{" "}
            <Link href="/auth/login">{t("signup.signIn")}</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
