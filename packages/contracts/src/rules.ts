import { z } from "zod"

/** Business rules that can refuse an operation. Screens translate these codes. */
export const ruleReason = z.enum([
  // Booking
  "session_cancelled",
  "session_started",
  "already_booked",
  "series_only",
  "not_a_series",
  "not_a_member",
  "no_package",
  "no_credits",
  "session_closed",
  "package_frozen",
  "not_enough_credits",
  "full",
  "not_full",
  "role_required",
  "role_full",
  "seat_required",
  "seat_taken",
  "invalid_seat",
  "plan_feature",
  "not_cancellable",
  // Attendance
  "attendance_not_open",
  "reason_required",
  // Session changes
  "in_past",
  "invalid_room",
  "invalid_instructor",
  "room_busy",
  "instructor_busy",
  "over_room_limit",
  "capacity_below_booked",
  "invalid_role_capacity",
  "invalid_assistant",
  // Packages and money
  "template_not_sold_here",
  "invalid_currency",
  "freeze_not_offered",
  "freeze_limit",
  "already_frozen",
  "not_frozen",
  "package_closed",
  "overpayment",
  "debt_closed",
  // People
  "already_member",
  "plan_limit",
  "not_invited",
  // Platform
  "slug_taken",
  "not_trialing",
  "same_plan",
  "already_suspended",
  "not_suspended",
  "not_past_due",
  "grace_limit",
  "stale_version",
  "no_change",
])
export type RuleReason = z.infer<typeof ruleReason>
