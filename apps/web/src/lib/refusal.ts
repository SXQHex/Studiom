import type { RuleReason } from "@workspace/contracts/rules"
import { useTranslation } from "react-i18next"

import { ApiRequestError } from "@/lib/api/client"

/**
 * The sentence a screen shows when an operation fails: the business rule that
 * refused it (ADR-024), otherwise a general failure. The rules the daily center
 * screens explain are written out, so the key extractor sees every one.
 */
export function useRefusalText() {
  const ruleText = useRuleText()
  return (error: unknown): string =>
    ruleText(error instanceof ApiRequestError ? error.reason : undefined)
}

/** The sentence for one business rule, such as an eligibility's reason. */
export function useRuleText() {
  const { t } = useTranslation("center")
  const explained: Partial<Record<RuleReason, string>> = {
    session_cancelled: t("reasons.session_cancelled"),
    session_started: t("reasons.session_started"),
    already_booked: t("reasons.already_booked"),
    series_only: t("reasons.series_only"),
    not_a_series: t("reasons.not_a_series"),
    not_a_member: t("reasons.not_a_member"),
    no_package: t("reasons.no_package"),
    no_credits: t("reasons.no_credits"),
    session_closed: t("reasons.session_closed"),
    package_frozen: t("reasons.package_frozen"),
    not_enough_credits: t("reasons.not_enough_credits"),
    full: t("reasons.full"),
    not_full: t("reasons.not_full"),
    role_required: t("reasons.role_required"),
    role_full: t("reasons.role_full"),
    seat_required: t("reasons.seat_required"),
    seat_taken: t("reasons.seat_taken"),
    invalid_seat: t("reasons.invalid_seat"),
    plan_feature: t("reasons.plan_feature"),
    not_cancellable: t("reasons.not_cancellable"),
    attendance_not_open: t("reasons.attendance_not_open"),
    reason_required: t("reasons.reason_required"),
    in_past: t("reasons.in_past"),
    invalid_room: t("reasons.invalid_room"),
    invalid_instructor: t("reasons.invalid_instructor"),
    room_busy: t("reasons.room_busy"),
    instructor_busy: t("reasons.instructor_busy"),
    over_room_limit: t("reasons.over_room_limit"),
    capacity_below_booked: t("reasons.capacity_below_booked"),
    invalid_role_capacity: t("reasons.invalid_role_capacity"),
    invalid_assistant: t("reasons.invalid_assistant"),
    instructor_on_leave: t("reasons.instructor_on_leave"),
    instructor_unavailable: t("reasons.instructor_unavailable"),
    not_teaching_class: t("reasons.not_teaching_class"),
    already_member: t("reasons.already_member"),
    plan_limit: t("reasons.plan_limit"),
    not_invited: t("reasons.not_invited"),
    request_closed: t("reasons.request_closed"),
    not_waitlisted: t("reasons.not_waitlisted"),
    open_debt: t("reasons.open_debt"),
    documents_pending: t("reasons.documents_pending"),
    no_private_room: t("reasons.no_private_room"),
  }
  return (reason: RuleReason | null | undefined): string =>
    (reason === undefined || reason === null ? undefined : explained[reason]) ??
    t("errors.failed")
}
