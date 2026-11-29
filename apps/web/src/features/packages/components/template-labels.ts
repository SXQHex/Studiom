import type { PackageTemplate } from "@workspace/contracts/commerce"
import type { RuleReason } from "@workspace/contracts/rules"
import { useTranslation } from "react-i18next"

import { ApiRequestError } from "@/lib/api/client"

/** Names of the template's fixed values, spelled out so i18next-cli sees every key. */
export function useTemplateLabels() {
  const { t } = useTranslation("packages")
  const kind: Record<PackageTemplate["kind"], string> = {
    standard: t("kind.standard"),
    course: t("kind.course"),
    trial: t("kind.trial"),
  }
  const kindText: Record<PackageTemplate["kind"], string> = {
    standard: t("kindText.standard"),
    course: t("kindText.course"),
    trial: t("kindText.trial"),
  }
  const credits = (template: Pick<PackageTemplate, "credits">) =>
    template.credits.kind === "unlimited"
      ? t("credits.unlimited")
      : t("credits.limited", { count: template.credits.count })
  return { kind, kindText, credits }
}

/** Why a template change was refused, in words; a generic line otherwise. */
export function useTemplateRefusal() {
  const { t } = useTranslation("packages")
  const reasons: Partial<Record<RuleReason, string>> = {
    name_taken: t("refusal.name_taken"),
    invalid_currency: t("refusal.invalid_currency"),
    plan_feature: t("refusal.plan_feature"),
    center_archived: t("refusal.center_archived"),
    no_change: t("refusal.no_change"),
    support_read_only: t("refusal.support_read_only"),
  }
  return (error: unknown) =>
    (error instanceof ApiRequestError && error.reason
      ? reasons[error.reason]
      : undefined) ?? t("refusal.failed")
}
