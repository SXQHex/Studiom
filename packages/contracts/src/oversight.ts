import { z } from "zod"

import { debt, payment } from "./commerce"
import { exceptionEvent } from "./exception"
import { defineOperation, listResponse } from "./operation"
import { calendarDate, id, money, utcDateTime } from "./primitives"

/**
 * Yönetim › Organizasyon › Gözetim (T33–T35) and Merkez › Raporlar, Denetim.
 * Lists that span centers may cover "all centers"; row-level pages never do
 * (ADR-002).
 */

/** The role a binding gave its holder when they acted (ADR-001). */
export const actingRole = z.enum([
  "owner",
  "org_manager",
  "center_manager",
  "staff",
  "instructor",
  "assistant",
  /** A platform support session, written to the tenant's log (ADR-001). */
  "support",
])
export type ActingRole = z.infer<typeof actingRole>

/** Who acted and through which binding, in words the screens show. */
const actor = z.object({
  actorPersonId: id,
  actorName: z.string().min(1),
  actorRole: actingRole,
  /** The organization or the center the binding belongs to. */
  actorScopeName: z.string().min(1),
})

// ---------------------------------------------------------------------------
// İstisnalar (T33)

export const exceptionKind = exceptionEvent.shape.kind
export type ExceptionKind = z.infer<typeof exceptionKind>

export const exceptionRow = exceptionEvent.extend({
  ...actor.shape,
  centerName: z.string().min(1),
  subjectName: z.string().nullable(),
  packageName: z.string().nullable(),
  /** For a price: how far the price is from the suggested one, in percent. */
  deviationPercent: z.number().int().nullable(),
})
export type ExceptionRow = z.infer<typeof exceptionRow>

export const exceptionRowsList = defineOperation("exception_rows_list_v1", {
  request: z.object({
    organizationId: id,
    centerId: id.optional(),
    kind: exceptionKind.optional(),
    /** Matches the person concerned or the person who acted. */
    person: z.string().trim().max(80).optional(),
    /** Only records from this instant on. */
    from: utcDateTime.optional(),
  }),
  response: listResponse(exceptionRow),
})

// ---------------------------------------------------------------------------
// Denetim (T35)

export const auditModule = z.enum([
  "program",
  "people",
  "sales",
  "centers",
  "definitions",
  "organizations",
  "oversight",
])
export type AuditModule = z.infer<typeof auditModule>

export const auditAction = z.enum([
  "session_cancelled",
  "session_moved",
  "attendance_taken",
  "attendance_corrected",
  "member_invited",
  "package_sold",
  "payment_recorded",
  "package_frozen",
  "refund_issued",
  "price_changed",
  "staff_modules_changed",
  "room_changed",
  "center_manager_assigned",
  "template_saved",
  "document_published",
  "policies_published",
  "security_changed",
  "support_session",
  "person_opened",
])
export type AuditAction = z.infer<typeof auditAction>

/** One stored line of a tenant's audit log; the screens read `auditRow`. */
export const auditEntry = z.object({
  id,
  organizationId: id,
  /** null for an organization-wide action. */
  centerId: id.nullable(),
  /** `access` is a read the access log keeps: someone opened a person (ADR-003). */
  kind: z.enum(["action", "access"]),
  module: auditModule,
  action: auditAction,
  actorPersonId: id,
  /** null when a platform support session acted (ADR-001). */
  actorBindingId: id.nullable(),
  /** What was acted on, as it was named then. */
  target: z.string().min(1),
  result: z.enum(["ok", "failed", "denied"]),
  detail: z.string().nullable(),
  /** The owner assigned themself (ADR-003). */
  selfAssigned: z.boolean(),
  at: utcDateTime,
})
export type AuditEntry = z.infer<typeof auditEntry>

export const auditRow = auditEntry.extend({
  ...actor.shape,
  centerName: z.string().nullable(),
})
export type AuditRow = z.infer<typeof auditRow>

export const auditList = defineOperation("audit_list_v1", {
  request: z.object({
    organizationId: id,
    centerId: id.optional(),
    kind: auditEntry.shape.kind.optional(),
    module: auditModule.optional(),
    result: auditEntry.shape.result.optional(),
    query: z.string().trim().max(80).optional(),
    from: utcDateTime.optional(),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(25),
  }),
  response: listResponse(auditRow),
})

// ---------------------------------------------------------------------------
// Raporlar (T35)

/** What the plan opens: basic for every plan, advanced and consolidated above it (ADR-010). */
export const reportTier = z.enum(["basic", "advanced", "consolidated"])
export type ReportTier = z.infer<typeof reportTier>

export const reportPeriod = z.union([z.literal(30), z.literal(90)])
export type ReportPeriod = z.infer<typeof reportPeriod>

/** A sum per currency, since centers may sell in different ones. */
const amounts = z.array(money)

const rate = z.number().min(0).max(1)

export const report = z.object({
  tier: reportTier,
  from: calendarDate,
  to: calendarDate,
  totals: z.object({
    sales: amounts,
    salesCount: z.number().int().nonnegative(),
    collected: amounts,
    openDebt: amounts,
    openDebtCount: z.number().int().nonnegative(),
    sessions: z.number().int().nonnegative(),
    occupancy: rate,
    attendance: rate,
    activeMembers: z.number().int().nonnegative(),
  }),
  weeks: z.array(
    z.object({ weekStart: calendarDate, sales: amounts, count: z.number() })
  ),
  packages: z.array(
    z.object({
      templateId: id,
      name: z.string(),
      count: z.number().int().nonnegative(),
      sales: amounts,
    })
  ),
  disciplines: z.array(
    z.object({
      disciplineId: id,
      name: z.string(),
      sessions: z.number().int().nonnegative(),
      occupancy: rate,
      attendance: rate,
    })
  ),
  /** Advanced and up: closed sessions and attendance per teacher. */
  instructors: z
    .array(
      z.object({
        personId: id,
        name: z.string(),
        sessions: z.number().int().nonnegative(),
        attendance: rate,
        occupancy: rate,
      })
    )
    .nullable(),
  /** Advanced and up: where prospects came from and how they closed. */
  leads: z
    .object({
      total: z.number().int().nonnegative(),
      open: z.number().int().nonnegative(),
      trialOffered: z.number().int().nonnegative(),
      converted: z.number().int().nonnegative(),
      lost: z.number().int().nonnegative(),
      publicForm: z.number().int().nonnegative(),
      manual: z.number().int().nonnegative(),
    })
    .nullable(),
  /** Consolidated, for all centers: the centers side by side. */
  centers: z
    .array(
      z.object({
        centerId: id,
        name: z.string(),
        sales: amounts,
        collected: amounts,
        openDebt: amounts,
        occupancy: rate,
        attendance: rate,
        activeMembers: z.number().int().nonnegative(),
      })
    )
    .nullable(),
})
export type Report = z.infer<typeof report>

export const reportGet = defineOperation("report_get_v1", {
  request: z.object({
    organizationId: id,
    /** Left out for all centers; an organization view only. */
    centerId: id.optional(),
    days: reportPeriod,
  }),
  response: report,
})

// ---------------------------------------------------------------------------
// Finans, salt okunur (T34)

export const financeOverviewGet = defineOperation("oversight_finance_get_v1", {
  request: z.object({ organizationId: id, centerId: id, days: reportPeriod }),
  response: z.object({
    payments: z.array(
      payment.extend({ personName: z.string(), packageName: z.string() })
    ),
    debts: z.array(
      debt.extend({
        personName: z.string(),
        packageName: z.string(),
        /** The due date has passed at the center. */
        overdue: z.boolean(),
      })
    ),
  }),
})
export type FinanceOverview = z.infer<typeof financeOverviewGet.response>
