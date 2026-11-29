import type { Discipline } from "@workspace/contracts/organization"
import type {
  MemberDocument,
  MessageField,
  MessageTemplate,
} from "@workspace/contracts/organization-admin"
import type { RuleReason } from "@workspace/contracts/rules"
import { useTranslation } from "react-i18next"

import { ApiRequestError } from "@/lib/api/client"

/** Names of the definitions' fixed values, spelled out so i18next-cli sees every key. */
export function useDefinitionLabels() {
  const { t } = useTranslation("organization")
  const kind: Record<Discipline["kind"], string> = {
    dance: t("disciplines.kind.dance"),
    yoga: t("disciplines.kind.yoga"),
    pilates: t("disciplines.kind.pilates"),
  }
  const enrollment: Record<Discipline["defaults"]["enrollment"], string> = {
    session: t("disciplines.enrollment.session"),
    series: t("disciplines.enrollment.series"),
  }
  const template: Record<MessageTemplate["key"], string> = {
    booking_confirmed: t("templates.key.booking_confirmed"),
    booking_cancelled: t("templates.key.booking_cancelled"),
    spot_offered: t("templates.key.spot_offered"),
    payment_receipt: t("templates.key.payment_receipt"),
    session_reminder: t("templates.key.session_reminder"),
    credits_low: t("templates.key.credits_low"),
    package_expiring: t("templates.key.package_expiring"),
    debt_reminder: t("templates.key.debt_reminder"),
  }
  const templateKind: Record<MessageTemplate["kind"], string> = {
    transactional: t("templates.kind.transactional"),
    reminder: t("templates.kind.reminder"),
  }
  const field: Record<MessageField, string> = {
    member_name: t("templates.field.member_name"),
    organization_name: t("templates.field.organization_name"),
    session_name: t("templates.field.session_name"),
    session_time: t("templates.field.session_time"),
    credits_left: t("templates.field.credits_left"),
    expires_on: t("templates.field.expires_on"),
    debt_amount: t("templates.field.debt_amount"),
  }
  const documentKind: Record<MemberDocument["kind"], string> = {
    contract: t("documents.kind.contract"),
    privacy: t("documents.kind.privacy"),
    health: t("documents.kind.health"),
    rules: t("documents.kind.rules"),
  }
  const weekday: Record<number, string> = {
    1: t("workSchedule.weekday.1"),
    2: t("workSchedule.weekday.2"),
    3: t("workSchedule.weekday.3"),
    4: t("workSchedule.weekday.4"),
    5: t("workSchedule.weekday.5"),
    6: t("workSchedule.weekday.6"),
    7: t("workSchedule.weekday.7"),
  }
  return {
    kind,
    enrollment,
    template,
    templateKind,
    field,
    documentKind,
    weekday,
  }
}

/** Why a definitions change was refused, in words; a generic line otherwise. */
export function useRefusal() {
  const { t } = useTranslation("organization")
  const reasons: Partial<Record<RuleReason, string>> = {
    plan_limit: t("refusal.plan_limit"),
    plan_feature: t("refusal.plan_feature"),
    in_use: t("refusal.in_use"),
    name_taken: t("refusal.name_taken"),
    missing_field: t("refusal.missing_field"),
    required_template: t("refusal.required_template"),
    no_draft: t("refusal.no_draft"),
    no_change: t("refusal.no_change"),
    stale_version: t("refusal.stale_version"),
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
