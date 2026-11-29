import type {
  AccentColor,
  Application,
  OrganizationBilling,
  SecuritySettings,
  SetupStep,
  TeamMember,
} from "@workspace/contracts/organization-admin"
import type { LimitKey, PlanFeature } from "@workspace/contracts/plan"
import type { RuleReason } from "@workspace/contracts/rules"
import { useTranslation } from "react-i18next"

import { ApiRequestError } from "@/lib/api/client"

/** Names of the organization pages' fixed values, spelled out so i18next-cli sees every key. */
export function useOrganizationLabels() {
  const { t } = useTranslation("organization")
  const step: Record<SetupStep["key"], string> = {
    profile: t("overview.step.profile"),
    center: t("overview.step.center"),
    disciplines: t("overview.step.disciplines"),
    templates: t("overview.step.templates"),
    documents: t("overview.step.documents"),
  }
  const limit: Record<LimitKey, string> = {
    centers: t("limits.centers"),
    rooms: t("limits.rooms"),
    disciplines: t("limits.disciplines"),
    instructors: t("limits.instructors"),
    activeStudents: t("limits.activeStudents"),
  }
  const feature: Record<PlanFeature, string> = {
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
  const accent: Record<AccentColor, string> = {
    graphite: t("profile.accent.graphite"),
    ocean: t("profile.accent.ocean"),
    forest: t("profile.accent.forest"),
    plum: t("profile.accent.plum"),
    ember: t("profile.accent.ember"),
  }
  const role: Record<TeamMember["role"], string> = {
    owner: t("team.role.owner"),
    org_manager: t("team.role.org_manager"),
    center_manager: t("team.role.center_manager"),
  }
  const mfa: Record<SecuritySettings["mfa"], string> = {
    optional: t("security.mfa.optional"),
    managers: t("security.mfa.managers"),
    everyone: t("security.mfa.everyone"),
  }
  const billingStatus: Record<OrganizationBilling["status"], string> = {
    trialing: t("billing.status.trialing"),
    active: t("billing.status.active"),
    past_due: t("billing.status.past_due"),
  }
  const cycle: Record<OrganizationBilling["cycle"], string> = {
    monthly: t("billing.cycle.monthly"),
    yearly: t("billing.cycle.yearly"),
  }
  const applicationStatus: Record<Application["status"], string> = {
    new: t("applications.status.new"),
    routed: t("applications.status.routed"),
    closed: t("applications.status.closed"),
  }
  const interest: Record<Application["interest"], string> = {
    trial: t("applications.interest.trial"),
    info: t("applications.interest.info"),
  }
  const closeReason: Record<NonNullable<Application["closeReason"]>, string> = {
    duplicate: t("applications.closeReason.duplicate"),
    spam: t("applications.closeReason.spam"),
    not_interested: t("applications.closeReason.not_interested"),
    other: t("applications.closeReason.other"),
  }
  return {
    step,
    limit,
    feature,
    accent,
    role,
    mfa,
    billingStatus,
    cycle,
    applicationStatus,
    interest,
    closeReason,
  }
}

/** Why an organization change was refused, in words; a generic line otherwise. */
export function useRefusal() {
  const { t } = useTranslation("organization")
  const reasons: Partial<Record<RuleReason, string>> = {
    plan_limit: t("refusal.plan_limit"),
    in_use: t("refusal.lastCenter"),
    name_taken: t("refusal.name_taken"),
    slug_taken: t("refusal.slug_taken"),
    is_owner: t("refusal.is_owner"),
    already_assigned: t("refusal.already_assigned"),
    already_requested: t("refusal.already_requested"),
    request_decided: t("refusal.request_decided"),
    transfer_pending: t("refusal.transfer_pending"),
    no_transfer: t("refusal.no_transfer"),
    already_closing: t("refusal.already_closing"),
    not_closing: t("refusal.not_closing"),
    name_mismatch: t("refusal.name_mismatch"),
    already_handled: t("refusal.already_handled"),
    center_archived: t("refusal.center_archived"),
    support_read_only: t("refusal.support_read_only"),
  }
  return (error: unknown) =>
    (error instanceof ApiRequestError && error.reason
      ? reasons[error.reason]
      : undefined) ?? t("refusal.failed")
}

/** "Last changed by X on …", or nothing for a record nobody changed yet. */
export function useChangedLine() {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  return (record: { updatedAt: string | null; updatedByName: string | null }) =>
    record.updatedAt && record.updatedByName
      ? t("changedBy", {
          name: record.updatedByName,
          at: when.format(new Date(record.updatedAt)),
        })
      : null
}
