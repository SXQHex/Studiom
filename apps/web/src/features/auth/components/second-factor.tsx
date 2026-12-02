import { useMutation, useQuery } from "@tanstack/react-query"
import { mfaVerify, secondFactorCode } from "@workspace/contracts/auth"
import type { CurrentSession } from "@workspace/contracts/person"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { LoadingState } from "@workspace/ui/components/loading-state"

import { useAppForm } from "@/components/forms/app-form"
import { ApiRequestError, callOperation } from "@/lib/api/client"

import { AuthHeading, AuthLayout } from "./auth-layout"
import { AuthMessage } from "./auth-message"
import { BackToLogin } from "./back-to-login"
import { LoadError } from "./load-error"
import { challengeQuery } from "@/features/auth/api/queries"

const codeOf = (error: Error | null) =>
  error instanceof ApiRequestError ? error.code : null

/** A step that ends here: the person has to sign in again. */
function SignInAgain({ title, hint }: { title: string; hint: string }) {
  const { t } = useTranslation("public-auth")
  return (
    <AuthLayout>
      <AuthMessage title={title} hint={hint}>
        <Field>
          <LinkButton href="/auth/login">{t("back")}</LinkButton>
        </Field>
      </AuthMessage>
    </AuthLayout>
  )
}

/**
 * Asks for the second factor: during sign-in (`challenge`) or again for the signed-in
 * person (ADR-001). Five wrong codes end the attempt.
 */
export function SecondFactor({
  challenge,
  title,
  hint,
  onVerified,
}: {
  challenge: string | undefined
  title: string
  hint: string
  onVerified: (session: CurrentSession) => Promise<void>
}) {
  const { t } = useTranslation(["public-auth", "common"])
  const [mode, setMode] = useState<"app" | "recovery">("app")
  const asked = useQuery(challengeQuery(challenge))
  const verify = useMutation({
    mutationFn: (input: { challenge: string; code: string }) =>
      callOperation(mfaVerify, input),
    onSuccess: (session) => onVerified(session),
  })
  const form = useAppForm({
    defaultValues: { code: "" },
    onSubmit: ({ value }) => {
      if (asked.data)
        verify.mutate({ challenge: asked.data.challenge, code: value.code })
    },
  })

  const refusal = codeOf(verify.error)
  if (refusal === "conflict") {
    return (
      <SignInAgain title={t("code.lockedTitle")} hint={t("code.lockedText")} />
    )
  }
  const asking = codeOf(asked.error)
  if (
    refusal === "not_found" ||
    asking === "not_found" ||
    asking === "forbidden"
  ) {
    return (
      <SignInAgain
        title={t("code.expiredTitle")}
        hint={t("code.expiredText")}
      />
    )
  }
  if (!asked.data) {
    return (
      <AuthLayout>
        {asked.isError ? (
          <LoadError retry={() => void asked.refetch()} />
        ) : (
          <LoadingState label={t("common:loading.label")} />
        )}
      </AuthLayout>
    )
  }

  const input = secondFactorCode[mode]
  const { preview } = asked.data

  return (
    <AuthLayout>
      <form.AppForm>
        <form.Form className="gap-6">
          <FieldGroup>
            <AuthHeading
              title={title}
              hint={mode === "app" ? hint : t("code.recoveryHint")}
            />
            <Field>
              <div className="flex items-center">
                <FieldLabel htmlFor="code">
                  {mode === "app" ? t("code.app") : t("code.recovery")}
                </FieldLabel>
                <Button
                  variant="link"
                  className="ms-auto h-auto rounded-sm border-0 p-0 font-normal text-foreground"
                  onPress={() => {
                    verify.reset()
                    // What was typed does not carry over to the other kind of code.
                    form.reset()
                    setMode(mode === "app" ? "recovery" : "app")
                  }}
                >
                  {mode === "app" ? t("code.useRecovery") : t("code.useApp")}
                </Button>
              </div>
              <form.AppField name="code">
                {(field) => (
                  <field.TextInput
                    id="code"
                    type="text"
                    inputMode={mode === "app" ? "numeric" : "text"}
                    autoComplete="one-time-code"
                    maxLength={input.length}
                    pattern={input.pattern}
                    title={
                      mode === "app"
                        ? t("code.appRule")
                        : t("code.recoveryRule")
                    }
                    required
                  />
                )}
              </form.AppField>
              <FieldDescription>
                {t("code.preview", {
                  code: mode === "app" ? preview.code : preview.recoveryCode,
                })}
              </FieldDescription>
            </Field>
            {verify.isError ? (
              <FieldError>
                {refusal === "forbidden" ? t("code.wrong") : t("failed")}
              </FieldError>
            ) : null}
            <Field>
              <Button type="submit" isDisabled={verify.isPending}>
                {t("code.submit")}
              </Button>
              <BackToLogin />
            </Field>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
    </AuthLayout>
  )
}
