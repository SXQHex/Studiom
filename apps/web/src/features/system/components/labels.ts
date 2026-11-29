import type { PlatformAuditAction } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

/** Audit actions, spelled out so i18next-cli sees every key. */
export function useAuditLabels(): Record<PlatformAuditAction, string> {
  const { t } = useTranslation("platform")
  return {
    organization_create: t("audit.actions.organization_create"),
    organization_suspend: t("audit.actions.organization_suspend"),
    organization_resume: t("audit.actions.organization_resume"),
    owner_invite_resend: t("audit.actions.owner_invite_resend"),
    trial_extend: t("audit.actions.trial_extend"),
    grace_grant: t("audit.actions.grace_grant"),
    plan_change: t("audit.actions.plan_change"),
    plan_publish: t("audit.actions.plan_publish"),
    support_start: t("audit.actions.support_start"),
    support_elevate: t("audit.actions.support_elevate"),
  }
}
