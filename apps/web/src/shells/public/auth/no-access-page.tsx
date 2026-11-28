import { useTranslation } from "react-i18next"

import { StudioHelp } from "./studio-help"

/** Where an account without a studio lands (ADR-022). */
export function NoAccessPage() {
  const { t } = useTranslation("public-auth")
  return <StudioHelp title={t("noAccess.title")} hint={t("noAccess.text")} />
}
