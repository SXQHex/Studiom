import { useTranslation } from "react-i18next"

import { LinkButton } from "@workspace/ui/components/button"
import { Field } from "@workspace/ui/components/field"

import { AuthLayout } from "./auth-layout"
import { AuthMessage } from "./auth-message"

export function AccountDeletedPage() {
  const { t } = useTranslation("public-auth")
  return (
    <AuthLayout>
      <AuthMessage title={t("deleted.title")} hint={t("deleted.text")}>
        <Field>
          <LinkButton href="/auth/login">{t("back")}</LinkButton>
        </Field>
      </AuthMessage>
    </AuthLayout>
  )
}
