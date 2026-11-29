import type { PlanFeature } from "@workspace/contracts/plan"
import type { BillingCycle, Subscription } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

/** Status and cycle names, spelled out so i18next-cli sees every key. */
export function useSubscriptionLabels() {
  const { t } = useTranslation("platform")
  const status: Record<Subscription["status"], string> = {
    trialing: t("subscriptions.status.trialing"),
    active: t("subscriptions.status.active"),
    past_due: t("subscriptions.status.past_due"),
  }
  const cycle: Record<BillingCycle, string> = {
    monthly: t("subscriptions.cycle.monthly"),
    yearly: t("subscriptions.cycle.yearly"),
  }
  const per: Record<BillingCycle, string> = {
    monthly: t("subscriptions.per.monthly"),
    yearly: t("subscriptions.per.yearly"),
  }
  return { status, cycle, per }
}

export const statusVariant = {
  trialing: "outline",
  active: "secondary",
  past_due: "destructive",
} as const satisfies Record<Subscription["status"], string>

/** Plan feature names, spelled out so i18next-cli sees every key. */
export function useFeatureLabels(): Record<PlanFeature, string> {
  const { t } = useTranslation("platform")
  return {
    waitlist: t("features.waitlist"),
    freeze: t("features.freeze"),
    payroll: t("features.payroll"),
    events: t("features.events"),
    advancedCrm: t("features.advancedCrm"),
    automation: t("features.automation"),
    emailNotifications: t("features.emailNotifications"),
    reminders: t("features.reminders"),
    advancedReports: t("features.advancedReports"),
    consolidatedReports: t("features.consolidatedReports"),
    settlement: t("features.settlement"),
    staffPermissions: t("features.staffPermissions"),
  }
}
