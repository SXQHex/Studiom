import { useTranslation } from "react-i18next"

import type { TeachingIssue } from "../api/teaching"

/** The sentence for why an instructor cannot teach then (target `sdIssue`). */
export function useTeachingText() {
  const { t } = useTranslation("center")
  return (name: string, issue: TeachingIssue): string =>
    issue.kind === "leave"
      ? t("program.teaching.leave", { name, reason: issue.reason })
      : issue.kind === "off"
        ? t("program.teaching.off", { name })
        : t("program.teaching.hours", { name, from: issue.from, to: issue.to })
}
