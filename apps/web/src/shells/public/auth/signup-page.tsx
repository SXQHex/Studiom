import { useState } from "react"
import { useTranslation } from "react-i18next"

import { LinkButton } from "@workspace/ui/components/button"

import { AuthHeading, AuthLayout } from "./auth-layout"
import { SignupForm, type SentLink } from "./signup-form"

export function SignupPage() {
  const { t } = useTranslation("public-auth")
  const [sent, setSent] = useState<SentLink | null>(null)

  return (
    <AuthLayout>
      {sent === null ? (
        <SignupForm onSent={setSent} />
      ) : (
        <div className="flex flex-col gap-6">
          <AuthHeading
            title={t("sent.title")}
            hint={t("sent.text", { email: sent.email })}
          />
          {sent.previewToken === null ? null : (
            <LinkButton href={`/auth/verify?token=${sent.previewToken}`}>
              {t("sent.preview")}
            </LinkButton>
          )}
          <LinkButton href="/auth/login" variant="outline">
            {t("sent.back")}
          </LinkButton>
        </div>
      )}
    </AuthLayout>
  )
}
