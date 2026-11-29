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
