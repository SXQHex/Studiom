import { z } from "zod"

import { defineOperation, listResponse, noInput } from "./operation"
import { center, organization } from "./organization"
import { binding, platformRole } from "./person"
import { limit, limitKey, plan, planFeature, planId } from "./plan"
import { id, money, utcDateTime } from "./primitives"

/**
 * One organization as the Platform shell lists it: the tenant record with its plan,
 * owner and usage, so a list needs no second request per row.
 */
export const tenant = z.object({
  organization,
  planName: z.string().min(1),
  priceMonthly: money,
  limits: z.record(limitKey, limit),
  usage: z.record(limitKey, z.number().int().nonnegative()),
  owner: z.object({
    id,
    name: z.string().min(1),
    email: z.email(),
    /** "invited" until the owner accepts the invitation of a new organization. */
    status: z.enum(["active", "invited"]),
  }),
  activeCenters: z.number().int().nonnegative(),
})
export type Tenant = z.infer<typeof tenant>

export const tenantsList = defineOperation("tenants_list_v1", {
  request: z.object({
    status: organization.shape.status.optional(),
    query: z.string().optional(),
  }),
  response: listResponse(tenant),
})

/** A platform team note on an organization, for the next person who calls it. */
export const tenantNote = z.object({
  id,
  organizationId: id,
  authorName: z.string().min(1),
  body: z.string().trim().min(1).max(1000),
  createdAt: utcDateTime,
})
export type TenantNote = z.infer<typeof tenantNote>

/** One center of a tenant with the counts the platform reads. */
export const tenantCenter = center.extend({
  rooms: z.number().int().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
})
export type TenantCenter = z.infer<typeof tenantCenter>

export const billingCycle = z.enum(["monthly", "yearly"])
export type BillingCycle = z.infer<typeof billingCycle>

/**
 * An organization's subscription: which plan version it pays for, how often, and
 * until when the current period runs. Invoices are T49's.
 */
export const subscription = z.object({
  organizationId: id,
  planId,
  planVersion: z.number().int().positive(),
  cycle: billingCycle,
  status: z.enum(["trialing", "active", "past_due"]),
  /** The price of one period at the plan version subscribed. */
  price: money,
  startedAt: utcDateTime,
  /** End of the trial while trialing, else of the paid period. */
  periodEndsAt: utcDateTime,
  /** Days of grace given while the renewal is late, at most `graceLimitDays` in all. */
  graceDays: z.number().int().min(0),
})
export type Subscription = z.infer<typeof subscription>

/** Why and by whom an organization was suspended; shown to the organization too. */
export const suspension = z.object({
  organizationId: id,
  reason: z.string().trim().min(1).max(500),
  byName: z.string().min(1),
  at: utcDateTime,
  /** The status the organization returns to when the suspension is lifted. */
  previousStatus: z.enum(["active", "trial"]),
})
export type Suspension = z.infer<typeof suspension>

export const tenantGet = defineOperation("tenant_get_v1", {
  request: z.object({ organizationId: id }),
  response: z.object({
    tenant,
    centers: z.array(tenantCenter),
    notes: z.array(tenantNote),
    subscription: subscription.nullable(),
    suspension: suspension.nullable(),
  }),
})
export type TenantDetail = z.infer<typeof tenantGet.response>

export const tenantNoteAdd = defineOperation("tenant_note_add_v1", {
  request: z.object({ organizationId: id, body: tenantNote.shape.body }),
  response: tenantNote,
})

/**
 * A person who signed up and asked for an organization (ADR-022). The platform
 * opens it from this queue; the request leaves the queue then.
 */
export const setupRequest = z.object({
  id,
  organizationName: z.string().min(1),
  city: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.email(),
  requestedAt: utcDateTime,
})
export type SetupRequest = z.infer<typeof setupRequest>

export const setupRequestsList = defineOperation("setup_requests_list_v1", {
  request: noInput,
  response: listResponse(setupRequest),
})

/**
 * Opens an organization and invites its owner (ADR-022: the platform opens
 * organizations). The owner sets up centers after accepting.
 */
export const organizationCreate = defineOperation("organization_create_v1", {
  request: z.object({
    /** The queued request this organization answers, if any. */
    setupRequestId: id.optional(),
    name: z.string().trim().min(1),
    slug: organization.shape.slug,
    planId,
    start: z.enum(["trial", "active"]),
    owner: z.object({
      firstName: z.string().trim().min(1),
      lastName: z.string().trim().min(1),
      email: z.email(),
    }),
  }),
  response: tenant,
})

/** A subscription with the names a list shows. */
export const subscriptionRow = z.object({
  subscription,
  organizationName: z.string().min(1),
  planName: z.string().min(1),
})
export type SubscriptionRow = z.infer<typeof subscriptionRow>

export const subscriptionsList = defineOperation("subscriptions_list_v1", {
  request: z.object({ status: subscription.shape.status.optional() }),
  response: listResponse(subscriptionRow),
})

/** Moves an organization to another plan, at once, from the next period's price. */
export const subscriptionPlanChange = defineOperation(
  "subscription_plan_change_v1",
  {
    request: z.object({ organizationId: id, planId, cycle: billingCycle }),
    response: subscriptionRow,
  }
)

export const subscriptionTrialExtend = defineOperation(
  "subscription_trial_extend_v1",
  {
    request: z.object({
      organizationId: id,
      days: z.union([z.literal(7), z.literal(14), z.literal(30)]),
    }),
    response: subscriptionRow,
  }
)

/**
 * Stops new bookings, sales and invitations; data stays readable. The reason is
 * shown to the organization (T43).
 */
export const organizationSuspend = defineOperation("organization_suspend_v1", {
  request: z.object({ organizationId: id, reason: suspension.shape.reason }),
  response: tenant,
})

export const organizationResume = defineOperation("organization_resume_v1", {
  request: z.object({ organizationId: id }),
  response: tenant,
})

/** Sends the owner's invitation of a new organization again. */
export const ownerInviteResend = defineOperation("owner_invite_resend_v1", {
  request: z.object({ organizationId: id }),
  response: z.object({ email: z.email() }),
})

/** Grace in all, per late renewal; more needs a payment. */
export const graceLimitDays = 30

/** Keeps a late organization working for a few days while its renewal is awaited. */
export const subscriptionGraceGrant = defineOperation(
  "subscription_grace_grant_v1",
  {
    request: z.object({
      organizationId: id,
      days: z.union([z.literal(3), z.literal(7), z.literal(14)]),
      reason: z.string().trim().min(1).max(500),
    }),
    response: subscriptionRow,
  }
)

/** Who published a plan version, when, and why (ADR-010: plan changes are versioned). */
export const planRelease = z.object({
  planId,
  version: z.number().int().positive(),
  publishedAt: utcDateTime,
  byName: z.string().min(1),
  note: z.string().trim().max(200),
})
export type PlanRelease = z.infer<typeof planRelease>

export const planReleasesList = defineOperation("plan_releases_list_v1", {
  request: noInput,
  response: listResponse(planRelease),
})

/**
 * Publishes the next version of a plan. It applies to new subscriptions and
 * renewals; running periods keep the version they pay for (ADR-010).
 */
export const planVersionPublish = defineOperation("plan_version_publish_v1", {
  request: z.object({
    planId,
    /** The version the edit started from; a newer one refuses the publish. */
    baseVersion: z.number().int().positive(),
    limits: z.record(limitKey, limit),
    features: z.array(planFeature),
    priceMonthly: money,
    priceYearly: money,
    note: planRelease.shape.note,
  }),
  response: plan,
})

/** A question an organization sent to the platform team. */
export const supportTicket = z.object({
  id,
  organizationId: id,
  organizationName: z.string().min(1),
  subject: z.string().min(1),
  body: z.string().min(1),
  status: z.enum(["open", "answered", "closed"]),
  openedByName: z.string().min(1),
  openedAt: utcDateTime,
})
export type SupportTicket = z.infer<typeof supportTicket>

export const supportTicketsList = defineOperation("support_tickets_list_v1", {
  request: z.object({ status: supportTicket.shape.status.optional() }),
  response: listResponse(supportTicket),
})

/**
 * The platform team inside a tenant's Yönetim shell (ADR-001): read only, until
 * the platform owner opens writing with a second reason. Every session is kept
 * and written to the tenant's audit log.
 */
export const supportSession = z.object({
  id,
  organizationId: id,
  organizationName: z.string().min(1),
  operatorId: id,
  operatorName: z.string().min(1),
  reason: z.string().trim().min(1).max(500),
  access: z.enum(["read", "write"]),
  writeReason: z.string().nullable(),
  ticketId: id.nullable(),
  startedAt: utcDateTime,
  expiresAt: utcDateTime,
  endedAt: utcDateTime.nullable(),
})
export type SupportSession = z.infer<typeof supportSession>

export const supportSessionsList = defineOperation("support_sessions_list_v1", {
  request: noInput,
  response: listResponse(supportSession),
})

/** The signed-in person's running support session, if any. */
export const supportSessionCurrent = defineOperation(
  "support_session_current_v1",
  { request: noInput, response: supportSession.nullable() }
)

/**
 * Opens a tenant's Yönetim shell as support. The answer carries the binding the
 * shell opens with while the session runs.
 */
export const supportSessionStart = defineOperation("support_session_start_v1", {
  request: z.object({
    organizationId: id,
    reason: supportSession.shape.reason,
    ticketId: id.optional(),
  }),
  response: z.object({ session: supportSession, binding }),
})

/** Opens writing for a running session; the platform owner's alone (ADR-003). */
export const supportSessionElevate = defineOperation(
  "support_session_elevate_v1",
  {
    request: z.object({ sessionId: id, reason: supportSession.shape.reason }),
    response: supportSession,
  }
)

export const supportSessionEnd = defineOperation("support_session_end_v1", {
  request: z.object({ sessionId: id }),
  response: supportSession,
})

/** What the platform team did; each one leaves a line in the platform audit log. */
export const platformAuditAction = z.enum([
  "organization_create",
  "organization_suspend",
  "organization_resume",
  "owner_invite_resend",
  "trial_extend",
  "grace_grant",
  "plan_change",
  "plan_publish",
  "support_start",
  "support_elevate",
  "team_invite",
  "team_role_change",
  "team_remove",
  "announcement_publish",
  "settings_change",
])
export type PlatformAuditAction = z.infer<typeof platformAuditAction>

/** One line of the platform audit log: who did what, to which organization. */
export const platformAuditEntry = z.object({
  id,
  at: utcDateTime,
  actorName: z.string().min(1),
  action: platformAuditAction,
  organizationId: id.nullable(),
  organizationName: z.string().nullable(),
  /** The reason, note or address the person wrote, or the plan they chose. */
  detail: z.string().nullable(),
  /** Days given, for a trial extension or grace. */
  days: z.number().int().positive().nullable(),
})
export type PlatformAuditEntry = z.infer<typeof platformAuditEntry>

/** The platform audit log, newest first. */
export const platformAuditList = defineOperation("platform_audit_list_v1", {
  request: z.object({ action: platformAuditAction.optional() }),
  response: listResponse(platformAuditEntry),
})

/** One person of the platform team, by their platform binding. */
export const platformMember = z.object({
  bindingId: id,
  personId: id,
  name: z.string().min(1),
  email: z.email(),
  role: platformRole,
  /** Invited: the person has no account yet and opens it from the invitation. */
  status: z.enum(["active", "invited"]),
  since: utcDateTime,
})
export type PlatformMember = z.infer<typeof platformMember>

export const platformTeamList = defineOperation("platform_team_list_v1", {
  request: noInput,
  response: listResponse(platformMember),
})

/**
 * Adds a person to the platform team; the platform owner's alone. A known e-mail
 * binds that account (one person, one account); a new one is invited.
 */
export const platformMemberInvite = defineOperation(
  "platform_member_invite_v1",
  {
    request: z.object({
      firstName: z.string().trim().min(1),
      lastName: z.string().trim().min(1),
      email: z.email(),
      role: platformRole,
    }),
    response: platformMember,
  }
)

/** The team keeps at least one active owner: the last one is not demoted. */
export const platformMemberRoleChange = defineOperation(
  "platform_member_role_change_v1",
  {
    request: z.object({ bindingId: id, role: platformRole }),
    response: platformMember,
  }
)

/** The team keeps at least one active owner: the last one is not removed. */
export const platformMemberRemove = defineOperation(
  "platform_member_remove_v1",
  {
    request: z.object({ bindingId: id }),
    response: z.object({ bindingId: id }),
  }
)

/**
 * A notice from the platform to organizations, by plan or to all of them. A
 * draft can change or go; a published one stays as it was sent.
 */
export const announcement = z.object({
  id,
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(2000),
  /** Empty: every organization. */
  planIds: z.array(planId),
  status: z.enum(["draft", "published"]),
  authorName: z.string().min(1),
  updatedAt: utcDateTime,
  publishedAt: utcDateTime.nullable(),
})
export type Announcement = z.infer<typeof announcement>

export const announcementsList = defineOperation("announcements_list_v1", {
  request: noInput,
  response: listResponse(announcement),
})

/** Creates a draft, or changes one when `id` is given. */
export const announcementSave = defineOperation("announcement_save_v1", {
  request: z.object({
    id: id.optional(),
    title: announcement.shape.title,
    body: announcement.shape.body,
    planIds: announcement.shape.planIds,
  }),
  response: announcement,
})

export const announcementPublish = defineOperation("announcement_publish_v1", {
  request: z.object({ id }),
  response: announcement,
})

/** Deletes a draft; a published announcement is not taken back. */
export const announcementDelete = defineOperation("announcement_delete_v1", {
  request: z.object({ id }),
  response: z.object({ id }),
})

/**
 * Platform › Sistem › Ayarlar: the defaults the platform runs with. Everyone
 * signed in reads them (the help page shows the support e-mail); only the
 * platform owner changes them (ADR-003).
 */
export const platformSettings = z.object({
  /** Length of a new organization's trial. */
  trialDays: z.int().min(1).max(90),
  /** How long a support session lasts before it closes by itself (ADR-001). */
  supportSessionMinutes: z.int().min(5).max(240),
  supportEmail: z.email(),
  updatedAt: utcDateTime.nullable(),
  updatedByName: z.string().nullable(),
})
export type PlatformSettings = z.infer<typeof platformSettings>

export const platformSettingsGet = defineOperation("platform_settings_get_v1", {
  request: noInput,
  response: platformSettings,
})

export const platformSettingsSave = defineOperation(
  "platform_settings_save_v1",
  {
    request: platformSettings.pick({
      trialDays: true,
      supportSessionMinutes: true,
      supportEmail: true,
    }),
    response: platformSettings,
  }
)
