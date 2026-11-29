import { useTranslation } from "react-i18next"

import { OrganizationHelp } from "@/features/auth/components/organization-help"

/** Where an account without an organization lands (ADR-022). */
export function NoAccessPage() {
  const { t } = useTranslation("public-auth")
  return (
    <OrganizationHelp title={t("noAccess.title")} hint={t("noAccess.text")} />
  )
}
