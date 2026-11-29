import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { center, discipline } from "./organization"
import { planId } from "./plan"
import {
  calendarDate,
  currency,
  id,
  localTime,
  money,
  timeZone,
  utcDateTime,
} from "./primitives"

/**
 * Yönetim › Organizasyon: definitions (Tanımlar) and the organization's own
 * administration (Organizasyon). Owner and org. manager share most of it; the
 * owner-only parts are named on each operation (ADR-003).
 */

const organizationInput = { organizationId: id }

/** Who changed a record last, as the screens show it. */
const changedBy = {
  updatedAt: utcDateTime.nullable(),
  updatedByName: z.string().min(1).nullable(),
}

// ---------------------------------------------------------------------------
// Tanımlar › Disiplinler

export const disciplineName = z.string().trim().min(2).max(40)

/** A discipline with how much uses it, so the screen knows whether it can go. */
export const disciplineRow = discipline.extend({
  /** Package templates that sell it. */
  templates: z.number().int().nonnegative(),
  /** Sessions from today on. */
  upcomingSessions: z.number().int().nonnegative(),
})
export type DisciplineRow = z.infer<typeof disciplineRow>

export const disciplineRowsList = defineOperation("discipline_rows_list_v1", {
  request: z.object(organizationInput),
  response: listResponse(disciplineRow),
})

/** Creates a discipline (no `id`) or changes one. New sessions take the defaults. */
export const disciplineSave = defineOperation("discipline_save_v1", {
  request: z.object({
    ...organizationInput,
    id: id.optional(),
    name: disciplineName,
    kind: discipline.shape.kind,
    defaults: discipline.shape.defaults,
  }),
  response: discipline,
})

/** Archiving keeps history; a restored discipline counts against the plan limit again. */
export const disciplineStatusSet = defineOperation("discipline_status_set_v1", {
  request: z.object({ id, status: discipline.shape.status }),
  response: discipline,
})

/** Only a discipline nothing uses can be deleted; otherwise it is archived. */
export const disciplineDelete = defineOperation("discipline_delete_v1", {
  request: z.object({ id }),
  response: z.object({ id }),
})

// ---------------------------------------------------------------------------
// Tanımlar › Çalışma takvimi

/** Opening hours of one weekday; ISO weekday, 1 = Monday. */
export const weekdayHours = z.object({
  weekday: z.number().int().min(1).max(7),
  open: z.boolean(),
  opensAt: localTime,
  closesAt: localTime,
})
export type WeekdayHours = z.infer<typeof weekdayHours>

/** A day the organization closes every center, or a working day kept open. */
export const holiday = z.object({
  id,
  date: calendarDate,
  name: z.string().trim().min(2).max(60),
  kind: z.enum(["official", "custom"]),
  closed: z.boolean(),
})
export type Holiday = z.infer<typeof holiday>

/**
 * The organization's working calendar: the default week of every center and
 * the days it closes. Center closures add to it (T39). Sessions outside it are
 * warned about, never refused.
 */
export const workSchedule = z.object({
  organizationId: id,
  week: z.array(weekdayHours).length(7),
  holidays: z.array(holiday),
  ...changedBy,
})
export type WorkSchedule = z.infer<typeof workSchedule>

export const workScheduleGet = defineOperation("work_schedule_get_v1", {
  request: z.object(organizationInput),
  response: workSchedule,
})

export const workScheduleSave = defineOperation("work_schedule_save_v1", {
  request: z.object({
    ...organizationInput,
    week: workSchedule.shape.week,
    holidays: z.array(holiday.omit({ id: true }).extend({ id: id.optional() })),
  }),
  response: workSchedule,
})

// ---------------------------------------------------------------------------
// Tanımlar › Şablonlar ve hatırlatmalar

/** Fields a message may use; a template must keep the ones it requires. */
export const messageField = z.enum([
  "member_name",
  "organization_name",
  "session_name",
  "session_time",
  "credits_left",
  "expires_on",
  "debt_amount",
])
export type MessageField = z.infer<typeof messageField>

/**
 * An e-mail text. Transactional ones (booking confirmed, receipt) are always
 * sent and cannot be archived; reminders follow the reminder settings. There
 * are no campaign e-mails.
 */
export const messageTemplate = z.object({
  id,
  organizationId: id,
  key: z.enum([
    "booking_confirmed",
    "booking_cancelled",
    "spot_offered",
    "payment_receipt",
    "session_reminder",
    "credits_low",
    "package_expiring",
    "debt_reminder",
  ]),
  kind: z.enum(["transactional", "reminder"]),
  subject: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(2000),
  requiredFields: z.array(messageField),
  status: z.enum(["active", "archived"]),
  ...changedBy,
})
export type MessageTemplate = z.infer<typeof messageTemplate>

export const messageTemplatesList = defineOperation(
  "message_templates_list_v1",
  {
    request: z.object(organizationInput),
    response: listResponse(messageTemplate),
  }
)

export const messageTemplateSave = defineOperation("message_template_save_v1", {
  request: z.object({
    id,
    subject: messageTemplate.shape.subject,
    body: messageTemplate.shape.body,
  }),
  response: messageTemplate,
})

export const messageTemplateStatusSet = defineOperation(
  "message_template_status_set_v1",
  {
    request: z.object({ id, status: messageTemplate.shape.status }),
    response: messageTemplate,
  }
)

/** Member reminders; the plan's `reminders` feature opens them (ADR-010). */
export const reminderSettings = z.object({
  organizationId: id,
  sessionReminder: z.object({
    enabled: z.boolean(),
    hoursBefore: z.number().int().min(1).max(48),
  }),
  creditsLow: z.object({
    enabled: z.boolean(),
    threshold: z.number().int().min(1).max(5),
  }),
  packageExpiring: z.object({
    enabled: z.boolean(),
    daysBefore: z.number().int().min(1).max(14),
  }),
  debtReminder: z.object({ enabled: z.boolean() }),
  channels: z.object({ email: z.boolean(), inApp: z.boolean() }),
  quietHours: z.object({
    enabled: z.boolean(),
    start: localTime,
    end: localTime,
  }),
  ...changedBy,
})
export type ReminderSettings = z.infer<typeof reminderSettings>

export const reminderSettingsGet = defineOperation("reminder_settings_get_v1", {
  request: z.object(organizationInput),
  response: reminderSettings,
})

export const reminderSettingsSave = defineOperation(
  "reminder_settings_save_v1",
  {
    request: reminderSettings.omit({ updatedAt: true, updatedByName: true }),
    response: reminderSettings,
  }
)

// ---------------------------------------------------------------------------
// Tanımlar › Belgeler

/** One published version; members accept the version, not the document. */
export const documentVersion = z.object({
  version: z.number().int().positive(),
  body: z.string(),
  note: z.string().max(200),
  publishedAt: utcDateTime,
  publishedByName: z.string().min(1),
  /** Members who accepted this version. */
  acceptances: z.number().int().nonnegative(),
})
export type DocumentVersion = z.infer<typeof documentVersion>

/**
 * A member-facing document (contract, privacy notice, health statement). A
 * change is a draft until it is published as the next version; a document that
 * needs acceptance asks members to accept the new version at their next booking.
 */
export const memberDocument = z.object({
  id,
  organizationId: id,
  title: z.string().trim().min(3).max(80),
  kind: z.enum(["contract", "privacy", "health", "rules"]),
  requiresAcceptance: z.boolean(),
  /** Unpublished text; null when the live version is the latest text. */
  draft: z.string().nullable(),
  versions: z.array(documentVersion),
  ...changedBy,
})
export type MemberDocument = z.infer<typeof memberDocument>

export const documentsList = defineOperation("documents_list_v1", {
  request: z.object(organizationInput),
  response: listResponse(memberDocument),
})

export const documentCreate = defineOperation("document_create_v1", {
  request: z.object({
    ...organizationInput,
    title: memberDocument.shape.title,
    kind: memberDocument.shape.kind,
    requiresAcceptance: z.boolean(),
    draft: z.string().trim().min(20).max(10_000),
  }),
  response: memberDocument,
})

export const documentDraftSave = defineOperation("document_draft_save_v1", {
  request: z.object({
    id,
    draft: z.string().trim().min(20).max(10_000),
  }),
  response: memberDocument,
})

export const documentPublish = defineOperation("document_publish_v1", {
  request: z.object({ id, note: z.string().trim().max(200) }),
  response: memberDocument,
})

// ---------------------------------------------------------------------------
// Tanımlar › Politikalar

/** The booking defaults every center starts from; a change applies to new bookings only. */
export const bookingPolicy = z.object({
  bookingOpensDays: z.union([z.literal(7), z.literal(14), z.literal(30)]),
  freeCancelHours: z.union([
    z.literal(2),
    z.literal(6),
    z.literal(12),
    z.literal(24),
  ]),
  /** null: the instructor closes attendance by hand. */
  attendanceClosesHours: z.union([z.literal(1), z.literal(24)]).nullable(),
  offerMinutes: z.union([
    z.literal(15),
    z.literal(30),
    z.literal(60),
    z.literal(120),
  ]),
  lateCancelUsesCredit: z.boolean(),
  noShowUsesCredit: z.boolean(),
})
export type BookingPolicy = z.infer<typeof bookingPolicy>

/** What a new organization starts from, and what "reset to defaults" restores. */
export const defaultBookingPolicy: BookingPolicy = {
  bookingOpensDays: 14,
  freeCancelHours: 12,
  attendanceClosesHours: 1,
  offerMinutes: 30,
  lateCancelUsesCredit: true,
  noShowUsesCredit: true,
}

export const policyVersion = z.object({
  version: z.number().int().positive(),
  policy: bookingPolicy,
  publishedAt: utcDateTime,
  publishedByName: z.string().min(1),
})
export type PolicyVersion = z.infer<typeof policyVersion>

export const policies = z.object({
  organizationId: id,
  /** Newest first; the first one is in force. */
  versions: z.array(policyVersion).min(1),
})
export type Policies = z.infer<typeof policies>

export const policiesGet = defineOperation("policies_get_v1", {
  request: z.object(organizationInput),
  response: policies,
})

/** Publishes the next version; `baseVersion` refuses a save over someone else's. */
export const policiesPublish = defineOperation("policies_publish_v1", {
  request: z.object({
    ...organizationInput,
    baseVersion: z.number().int().positive(),
    policy: bookingPolicy,
  }),
  response: policies,
})

// ---------------------------------------------------------------------------
// Organizasyon › Genel bakış (kurulum)

/** One step of the setup checklist, derived from the records themselves. */
export const setupStep = z.object({
  key: z.enum(["profile", "center", "disciplines", "templates", "documents"]),
  done: z.boolean(),
})
export type SetupStep = z.infer<typeof setupStep>

export const organizationOverview = z.object({
  organizationId: id,
  name: z.string().min(1),
  planId,
  status: z.enum(["active", "trial", "suspended"]),
  trialEndsAt: utcDateTime.nullable(),
  setupCompleted: z.boolean(),
  steps: z.array(setupStep),
  activeCenters: z.number().int().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
  upcomingSessions: z.number().int().nonnegative(),
  openApplications: z.number().int().nonnegative(),
  pendingRequests: z.number().int().nonnegative(),
})
export type OrganizationOverview = z.infer<typeof organizationOverview>

export const organizationOverviewGet = defineOperation(
  "organization_overview_get_v1",
  {
    request: z.object(organizationInput),
    response: organizationOverview,
  }
)

/**
 * The setup wizard's last step: the owner closes setup. Its earlier steps
 * call the profile, center and discipline operations.
 */
export const setupComplete = defineOperation("organization_setup_complete_v1", {
  request: z.object(organizationInput),
  response: organizationOverview,
})

// ---------------------------------------------------------------------------
// Organizasyon › Profil ve marka

export const accentColor = z.enum([
  "graphite",
  "ocean",
  "forest",
  "plum",
  "ember",
])
export type AccentColor = z.infer<typeof accentColor>

export const organizationProfile = z.object({
  organizationId: id,
  displayName: z.string().trim().min(2).max(60),
  contactEmail: z.email(),
  phone: z.string().trim().max(30),
  website: z.string().trim().max(120),
  about: z.string().trim().max(600),
  accent: accentColor,
  /** File name of the uploaded logo; the mock keeps no bytes. */
  logoName: z.string().nullable(),
  publicPage: z.object({
    published: z.boolean(),
    slug: z
      .string()
      .min(3)
      .max(40)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    showSchedule: z.boolean(),
    showInstructors: z.boolean(),
    /** Only with the plan's `events` feature. */
    showEvents: z.boolean(),
    applicationsOpen: z.boolean(),
    availability: z.enum(["status", "count"]),
    consentText: z.string().trim().min(20).max(300),
    /** Rises when the consent sentence changes; applications keep the version they agreed to. */
    consentVersion: z.number().int().positive(),
  }),
  ...changedBy,
})
export type OrganizationProfile = z.infer<typeof organizationProfile>

export const organizationProfileGet = defineOperation(
  "organization_profile_get_v1",
  {
    request: z.object(organizationInput),
    response: organizationProfile,
  }
)

export const organizationProfileSave = defineOperation(
  "organization_profile_save_v1",
  {
    request: organizationProfile
      .omit({ updatedAt: true, updatedByName: true })
      .extend({
        publicPage: organizationProfile.shape.publicPage.omit({
          consentVersion: true,
        }),
      }),
    response: organizationProfile,
  }
)

// ---------------------------------------------------------------------------
// Organizasyon › Merkezler

export const centerRow = center.extend({
  rooms: z.number().int().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
  managerName: z.string().nullable(),
})
export type CenterRow = z.infer<typeof centerRow>

export const centerRowsList = defineOperation("center_rows_list_v1", {
  request: z.object(organizationInput),
  response: listResponse(centerRow),
})

/** Opens a center within the plan's `centers` limit; otherwise `plan_limit`. */
export const centerCreate = defineOperation("center_create_v1", {
  request: z.object({
    ...organizationInput,
    name: z.string().trim().min(2).max(40),
    city: z.string().trim().min(2).max(40),
    timeZone,
    currency,
  }),
  response: center,
})

/** Archiving stops new bookings and sales; history, credits and debts stay. */
export const centerStatusSet = defineOperation("center_status_set_v1", {
  request: z.object({ id, status: center.shape.status }),
  response: center,
})

// ---------------------------------------------------------------------------
// Organizasyon › Ekip

export const teamMember = z.object({
  bindingId: id,
  personId: id,
  name: z.string().min(1),
  email: z.email(),
  role: z.enum(["owner", "org_manager", "center_manager"]),
  /** Only for a center manager. */
  centerId: id.nullable(),
  status: z.enum(["active", "invited"]),
  /** The owner appointed themselves; the audit shows it as such (ADR-003). */
  selfAssigned: z.boolean(),
  since: utcDateTime,
})
export type TeamMember = z.infer<typeof teamMember>

/** An org. manager asks the owner to make them a center's manager (ADR-003). */
export const assignmentRequest = z.object({
  id,
  organizationId: id,
  personId: id,
  personName: z.string().min(1),
  centerId: id,
  note: z.string().max(300),
  status: z.enum(["pending", "approved", "declined"]),
  requestedAt: utcDateTime,
  decidedAt: utcDateTime.nullable(),
})
export type AssignmentRequest = z.infer<typeof assignmentRequest>

export const organizationTeam = z.object({
  members: z.array(teamMember),
  requests: z.array(assignmentRequest),
})
export type OrganizationTeam = z.infer<typeof organizationTeam>

export const organizationTeamGet = defineOperation("organization_team_get_v1", {
  request: z.object(organizationInput),
  response: organizationTeam,
})

/** Owner only: invites an org. manager by e-mail. */
export const orgManagerInvite = defineOperation("org_manager_invite_v1", {
  request: z.object({
    ...organizationInput,
    firstName: z.string().trim().min(1).max(40),
    lastName: z.string().trim().min(1).max(40),
    email: z.email(),
  }),
  response: teamMember,
})

/**
 * Makes someone a center's manager. The owner appoints anyone, themselves
 * included; an org. manager naming themselves opens a request instead.
 * `handoverTo` says what becomes of the manager being replaced.
 */
export const centerManagerAssign = defineOperation("center_manager_assign_v1", {
  request: z.object({
    ...organizationInput,
    centerId: id,
    personId: id,
    previous: z.enum(["staff", "remove"]),
    note: z.string().trim().max(300).default(""),
  }),
  response: z.discriminatedUnion("outcome", [
    z.object({ outcome: z.literal("assigned"), member: teamMember }),
    z.object({ outcome: z.literal("requested"), request: assignmentRequest }),
  ]),
})

/** Owner only, except that nobody removes the owner. */
export const teamMemberRemove = defineOperation("org_team_member_remove_v1", {
  request: z.object({ bindingId: id }),
  response: z.object({ bindingId: id }),
})

/** Owner only. */
export const assignmentRequestDecide = defineOperation(
  "assignment_request_decide_v1",
  {
    request: z.object({ id, decision: z.enum(["approved", "declined"]) }),
    response: assignmentRequest,
  }
)

// ---------------------------------------------------------------------------
// Organizasyon › Güvenlik (owner only)

export const securitySettings = z.object({
  organizationId: id,
  mfa: z.enum(["optional", "managers", "everyone"]),
  sessionHours: z.union([
    z.literal(8),
    z.literal(24),
    z.literal(168),
    z.literal(720),
  ]),
  /** At least one stays on. */
  methods: z.object({ password: z.boolean(), google: z.boolean() }),
  ...changedBy,
})
export type SecuritySettings = z.infer<typeof securitySettings>

export const securitySettingsGet = defineOperation("security_settings_get_v1", {
  request: z.object(organizationInput),
  response: securitySettings,
})

export const securitySettingsSave = defineOperation(
  "security_settings_save_v1",
  {
    request: securitySettings
      .omit({ updatedAt: true, updatedByName: true })
      .refine((s) => s.methods.password || s.methods.google, {
        path: ["methods"],
        message: "Keep at least one sign-in method",
      }),
    response: securitySettings,
  }
)

// ---------------------------------------------------------------------------
// Organizasyon › Abonelik ve faturalar

export const organizationInvoice = z.object({
  id,
  number: z.string().min(1),
  periodStart: calendarDate,
  periodEnd: calendarDate,
  total: money,
  status: z.enum(["paid", "open"]),
  issuedAt: utcDateTime,
})
export type OrganizationInvoice = z.infer<typeof organizationInvoice>

/** Where invoices go; the owner changes it, the org. manager reads it. */
export const billingProfile = z.object({
  organizationId: id,
  legalName: z.string().trim().min(2).max(120),
  taxOffice: z.string().trim().max(60),
  taxNumber: z.string().trim().max(20),
  address: z.string().trim().max(240),
  email: z.email(),
})
export type BillingProfile = z.infer<typeof billingProfile>

export const organizationBilling = z.object({
  profile: billingProfile,
  cycle: z.enum(["monthly", "yearly"]),
  price: money,
  status: z.enum(["trialing", "active", "past_due"]),
  periodEndsAt: utcDateTime,
  invoices: z.array(organizationInvoice),
})
export type OrganizationBilling = z.infer<typeof organizationBilling>

export const organizationBillingGet = defineOperation(
  "organization_billing_get_v1",
  {
    request: z.object(organizationInput),
    response: organizationBilling,
  }
)

export const billingProfileSave = defineOperation("billing_profile_save_v1", {
  request: billingProfile,
  response: billingProfile,
})

// ---------------------------------------------------------------------------
// Organizasyon › Sahiplik ve kapatma (owner only)

/** Owner starts → the new owner accepts → the platform approves (ADR-003). */
export const ownershipTransfer = z.object({
  id,
  organizationId: id,
  toPersonId: id,
  toName: z.string().min(1),
  status: z.enum(["awaiting_acceptance", "awaiting_platform"]),
  startedAt: utcDateTime,
})
export type OwnershipTransfer = z.infer<typeof ownershipTransfer>

/** What closing would stop, so the owner sees it before confirming. */
export const closurePreview = z.object({
  activeMembers: z.number().int().nonnegative(),
  upcomingSessions: z.number().int().nonnegative(),
  openPackages: z.number().int().nonnegative(),
  openDebts: z.number().int().nonnegative(),
})
export type ClosurePreview = z.infer<typeof closurePreview>

/** A closing takes effect at the end of the paid period and can be called off until then. */
export const organizationClosure = z.object({
  effectiveOn: calendarDate,
  requestedAt: utcDateTime,
  reason: z.string().max(300),
})
export type OrganizationClosure = z.infer<typeof organizationClosure>

export const ownershipState = z.object({
  organizationId: id,
  ownerName: z.string().min(1),
  transfer: ownershipTransfer.nullable(),
  closure: organizationClosure.nullable(),
  preview: closurePreview,
  /** People who can take over: the organization's active managers. */
  candidates: z.array(z.object({ personId: id, name: z.string().min(1) })),
})
export type OwnershipState = z.infer<typeof ownershipState>

export const ownershipGet = defineOperation("ownership_get_v1", {
  request: z.object(organizationInput),
  response: ownershipState,
})

export const ownershipTransferStart = defineOperation(
  "ownership_transfer_start_v1",
  {
    request: z.object({ ...organizationInput, toPersonId: id }),
    response: ownershipState,
  }
)

export const ownershipTransferCancel = defineOperation(
  "ownership_transfer_cancel_v1",
  {
    request: z.object(organizationInput),
    response: ownershipState,
  }
)

/** `confirmName` must repeat the organization's name. */
export const organizationClose = defineOperation("organization_close_v1", {
  request: z.object({
    ...organizationInput,
    confirmName: z.string(),
    reason: z.string().trim().max(300),
  }),
  response: ownershipState,
})

export const organizationReopen = defineOperation("organization_reopen_v1", {
  request: z.object(organizationInput),
  response: ownershipState,
})

// ---------------------------------------------------------------------------
// Organizasyon › Başvurular

/**
 * A request from the public page (ADR-004). It names no account; the center
 * matches it to a lead (T40). A session chosen on the form routes it to that
 * session's center by itself.
 */
export const application = z.object({
  id,
  organizationId: id,
  name: z.string().min(1),
  email: z.email(),
  phone: z.string().nullable(),
  interest: z.enum(["trial", "info"]),
  disciplineId: id.nullable(),
  /** The session picked on the public page, if any. */
  sessionLabel: z.string().nullable(),
  message: z.string().max(600),
  consentVersion: z.number().int().positive(),
  status: z.enum(["new", "routed", "closed"]),
  centerId: id.nullable(),
  routing: z.enum(["auto", "manual"]).nullable(),
  closeReason: z
    .enum(["duplicate", "spam", "not_interested", "other"])
    .nullable(),
  receivedAt: utcDateTime,
  handledAt: utcDateTime.nullable(),
  handledByName: z.string().nullable(),
})
export type Application = z.infer<typeof application>

export const applicationsList = defineOperation("applications_list_v1", {
  request: z.object({
    ...organizationInput,
    status: application.shape.status.optional(),
  }),
  response: listResponse(application),
})

export const applicationRoute = defineOperation("application_route_v1", {
  request: z.object({ id, centerId: id }),
  response: application,
})

export const applicationClose = defineOperation("application_close_v1", {
  request: z.object({
    id,
    reason: z.enum(["duplicate", "spam", "not_interested", "other"]),
  }),
  response: application,
})
