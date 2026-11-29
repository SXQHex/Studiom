import type { Organization } from "@workspace/contracts/organization"
import type { LimitKey } from "@workspace/contracts/plan"
import { useTranslation } from "react-i18next"

/** Names of the plan limits, spelled out so i18next-cli sees every key. */
export function useLimitLabels(): Record<LimitKey, string> {
  const { t } = useTranslation("platform")
  return {
    centers: t("limits.centers"),
    rooms: t("limits.rooms"),
    disciplines: t("limits.disciplines"),
    instructors: t("limits.instructors"),
    activeStudents: t("limits.activeStudents"),
  }
}

/** Organization status names, spelled out so i18next-cli sees every key. */
export function useStatusLabels(): Record<Organization["status"], string> {
  const { t } = useTranslation("platform")
  return {
    active: t("status.active"),
    trial: t("status.trial"),
    suspended: t("status.suspended"),
  }
}
