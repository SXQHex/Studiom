import { useTranslation } from "react-i18next"

import { OrganizationHelp } from "./organization-help"

export function InviteExpiredPage() {
  const { t } = useTranslation("public-auth")
  return (
    <OrganizationHelp title={t("expired.title")} hint={t("expired.text")} />
  )
}
