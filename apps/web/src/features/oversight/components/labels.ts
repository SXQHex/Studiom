import type {
  ActingRole,
  AuditAction,
  AuditEntry,
  AuditModule,
  ExceptionKind,
} from "@workspace/contracts/oversight"
import type { Money } from "@workspace/contracts/primitives"
import { useTranslation } from "react-i18next"

import { formatMoney } from "@/lib/intl"

/** Names of Gözetim's fixed values, spelled out so i18next-cli sees every key. */
export function useOversightLabels() {
  const { t } = useTranslation("oversight")
  const role: Record<ActingRole, string> = {
    owner: t("role.owner"),
    org_manager: t("role.org_manager"),
    center_manager: t("role.center_manager"),
    staff: t("role.staff"),
    instructor: t("role.instructor"),
    assistant: t("role.assistant"),
    support: t("role.support"),
  }
  const exception: Record<ExceptionKind, string> = {
    retroactive_attendance: t("exceptionKind.retroactive_attendance"),
    discount: t("exceptionKind.discount"),
    free_grant: t("exceptionKind.free_grant"),
    price_deviation: t("exceptionKind.price_deviation"),
    credit_adjustment: t("exceptionKind.credit_adjustment"),
    debt_correction: t("exceptionKind.debt_correction"),
    refund: t("exceptionKind.refund"),
  }
  const module: Record<AuditModule, string> = {
    program: t("module.program"),
    people: t("module.people"),
    sales: t("module.sales"),
    centers: t("module.centers"),
    definitions: t("module.definitions"),
    organizations: t("module.organizations"),
    oversight: t("module.oversight"),
  }
  const action: Record<AuditAction, string> = {
    session_cancelled: t("action.session_cancelled"),
    session_moved: t("action.session_moved"),
    attendance_taken: t("action.attendance_taken"),
    attendance_corrected: t("action.attendance_corrected"),
    member_invited: t("action.member_invited"),
    package_sold: t("action.package_sold"),
    payment_recorded: t("action.payment_recorded"),
    package_frozen: t("action.package_frozen"),
    refund_issued: t("action.refund_issued"),
    price_changed: t("action.price_changed"),
    staff_modules_changed: t("action.staff_modules_changed"),
    room_changed: t("action.room_changed"),
    center_manager_assigned: t("action.center_manager_assigned"),
    template_saved: t("action.template_saved"),
    document_published: t("action.document_published"),
    policies_published: t("action.policies_published"),
    security_changed: t("action.security_changed"),
    support_session: t("action.support_session"),
    person_opened: t("action.person_opened"),
  }
  const result: Record<AuditEntry["result"], string> = {
    ok: t("result.ok"),
    failed: t("result.failed"),
    denied: t("result.denied"),
  }
  return { role, exception, module, action, result }
}

/** Sums in several currencies on one line; a dash for none. */
export function useAmounts() {
  const { i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? i18n.language
  return (amounts: readonly Money[]) =>
    amounts.length === 0
      ? formatMoney({ amountMinor: 0, currency: "TRY" }, locale)
      : amounts.map((m) => formatMoney(m, locale)).join(" · ")
}

/** A share as a whole percent in the active language. */
export function usePercent() {
  const { i18n } = useTranslation()
  const format = new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language, {
    style: "percent",
    maximumFractionDigits: 0,
  })
  return (rate: number) => format.format(rate)
}

export const periods = [7, 30, 90, 0] as const
export type Period = (typeof periods)[number]

/** "7 gün", "30 gün", "Tümü" for the period segments. */
export function usePeriodLabels() {
  const { t } = useTranslation("oversight")
  const label: Record<Period, string> = {
    7: t("period.7"),
    30: t("period.30"),
    90: t("period.90"),
    0: t("period.all"),
  }
  return label
}
