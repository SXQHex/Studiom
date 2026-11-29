import type { SessionLevel } from "@workspace/contracts/organization"
import type { EditScope } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

/** Session words written out, so the key extractor sees every one. */
export function useSessionLabels() {
  const { t } = useTranslation("center")
  const level: Record<SessionLevel, string> = {
    all: t("session.level.all"),
    beginner: t("session.level.beginner"),
    intermediate: t("session.level.intermediate"),
    advanced: t("session.level.advanced"),
  }
  const scope: Record<EditScope, string> = {
    this: t("form.scopes.this"),
    following: t("form.scopes.following"),
    all: t("form.scopes.all"),
  }
  const request = {
    pending: t("requests.status.pending"),
    proposed: t("requests.status.proposed"),
    accepted: t("requests.status.accepted"),
    declined: t("requests.status.declined"),
  } as const
  return { level, scope, request }
}
