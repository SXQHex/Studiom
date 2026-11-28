import { useMutation } from "@tanstack/react-query"
import { resendVerification } from "@workspace/contracts/auth"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { callOperation } from "@/api/client"

import { AuthLayout } from "./auth-layout"
import { SentStep } from "./sent-step"
import { SignupForm, type SentLink } from "./signup-form"

export function SignupPage() {
  const { t } = useTranslation("public-auth")
  const [sent, setSent] = useState<SentLink | null>(null)
  const resend = useMutation({
    mutationFn: (email: string) => callOperation(resendVerification, { email }),
    onSuccess: ({ previewToken }, email) => {
      setSent({ email, previewToken })
    },
  })

  return (
    <AuthLayout>
      {sent === null ? (
        <SignupForm onSent={setSent} />
      ) : (
        <SentStep
          hint={t("sent.text", { email: sent.email })}
          previewHref={
            sent.previewToken === null
              ? null
              : `/auth/verify?token=${sent.previewToken}`
          }
          resend={{
            send: () => {
              resend.mutate(sent.email)
            },
            isPending: resend.isPending,
            isDone: resend.isSuccess,
          }}
        />
      )}
    </AuthLayout>
  )
}
