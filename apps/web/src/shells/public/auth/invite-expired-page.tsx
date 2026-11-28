import { useTranslation } from "react-i18next"

import { StudioHelp } from "./studio-help"

export function InviteExpiredPage() {
  const { t } = useTranslation("public-auth")
  return <StudioHelp title={t("expired.title")} hint={t("expired.text")} />
}
