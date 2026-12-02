import { Collection } from "@msw/data"
import {
  debt,
  packageTemplate,
  payment,
  soldPackage,
} from "@workspace/contracts/commerce"
import {
  center,
  discipline,
  organization,
  room,
} from "@workspace/contracts/organization"
import { exceptionEvent } from "@workspace/contracts/exception"
import { auditEntry } from "@workspace/contracts/oversight"
import { storedPrice } from "@workspace/contracts/finance"
import { binding, lead, person } from "@workspace/contracts/person"
import { plan } from "@workspace/contracts/plan"
import {
  planRelease,
  supportSession,
  platformAuditEntry,
  announcement,
  platformSettings,
  supportTicket,
  setupRequest,
  subscription,
  suspension,
  tenantNote,
} from "@workspace/contracts/platform"
import {
  booking,
  instructorSchedule,
  session,
  studioEvent,
  eventRegistration,
  eventAttendance,
} from "@workspace/contracts/schedule"
import {
  inboxMessage,
  privateRequest,
  waitlistOffer,
} from "@workspace/contracts/desk"
import type { z } from "zod"

import type { Dataset } from "./seed/generate"
import {
  attendanceRecord,
  overbooking,
  personRole,
  waitlistOutcome,
} from "./seed/session-detail"
import { organizationAdminSchemas } from "./seed/organization-admin"
import { pendingDocument } from "./seed/requests"

/** One `@msw/data` collection per contract schema; records are validated on the way in. */
function collection<Schema extends z.ZodType>(schema: Schema) {
  return new Collection({ schema })
}

async function fill<Schema extends z.ZodType>(
  target: Collection<Schema>,
  records: readonly z.input<Schema>[]
) {
  await Promise.all(records.map((record) => target.create(record)))
}

/**
 * The typed in-memory store (ADR-007), filled from a dataset. It lives in memory only:
 * changes last for the page's lifetime and a reload starts from the seed again.
 */
export async function createDb(dataset: Dataset) {
  const db = {
    plans: collection(plan),
    organizations: collection(organization),
    centers: collection(center),
    rooms: collection(room),
    disciplines: collection(discipline),
    people: collection(person),
    bindings: collection(binding),
    leads: collection(lead),
    packageTemplates: collection(packageTemplate),
    packages: collection(soldPackage),
    payments: collection(payment),
    debts: collection(debt),
    sessions: collection(session),
    bookings: collection(booking),
    exceptions: collection(exceptionEvent),
    // Gözetim › Denetim (T35).
    auditEntries: collection(auditEntry),
    centerPrices: collection(storedPrice),
    tenantNotes: collection(tenantNote),
    subscriptions: collection(subscription),
    suspensions: collection(suspension),
    setupRequests: collection(setupRequest),
    planReleases: collection(planRelease),
    supportTickets: collection(supportTicket),
    supportSessions: collection(supportSession),
    platformAudit: collection(platformAuditEntry),
    announcements: collection(announcement),
    // One record: the platform's defaults.
    platformSettings: collection(platformSettings),
    // Yönetim › Organizasyon (T30, T32, T36–T38, T41).
    workSchedules: collection(organizationAdminSchemas.workSchedules),
    messageTemplates: collection(organizationAdminSchemas.messageTemplates),
    reminderSettings: collection(organizationAdminSchemas.reminderSettings),
    documents: collection(organizationAdminSchemas.documents),
    policies: collection(organizationAdminSchemas.policies),
    profiles: collection(organizationAdminSchemas.profiles),
    securitySettings: collection(organizationAdminSchemas.securitySettings),
    billingProfiles: collection(organizationAdminSchemas.billingProfiles),
    ownership: collection(organizationAdminSchemas.ownership),
    assignmentRequests: collection(organizationAdminSchemas.assignmentRequests),
    applications: collection(organizationAdminSchemas.applications),
    privateRequests: collection(privateRequest),
    pendingDocuments: collection(pendingDocument),
    instructorSchedules: collection(instructorSchedule),
    events: collection(studioEvent),
    eventRegistrations: collection(eventRegistration),
    eventAttendances: collection(eventAttendance),
    inboxMessages: collection(inboxMessage),
    waitlistOffers: collection(waitlistOffer),
    // Seans detayı: offer outcomes, bookings past the capacity, members' categories.
    waitlistOutcomes: collection(waitlistOutcome),
    overbookings: collection(overbooking),
    personRoles: collection(personRole),
    attendances: collection(attendanceRecord),
  }
  await Promise.all([
    fill(db.plans, dataset.plans),
    fill(db.organizations, dataset.organizations),
    fill(db.centers, dataset.centers),
    fill(db.rooms, dataset.rooms),
    fill(db.disciplines, dataset.disciplines),
    fill(db.people, dataset.people),
    fill(db.bindings, dataset.bindings),
    fill(db.leads, dataset.leads),
    fill(db.packageTemplates, dataset.packageTemplates),
    fill(db.packages, dataset.packages),
    fill(db.payments, dataset.payments),
    fill(db.debts, dataset.debts),
    fill(db.sessions, dataset.sessions),
    fill(db.bookings, dataset.bookings),
    fill(db.exceptions, dataset.exceptions),
    fill(db.auditEntries, dataset.auditEntries),
    fill(db.centerPrices, dataset.centerPrices),
    fill(db.tenantNotes, dataset.tenantNotes),
    fill(db.subscriptions, dataset.subscriptions),
    fill(db.suspensions, dataset.suspensions),
    fill(db.setupRequests, dataset.setupRequests),
    fill(db.planReleases, dataset.planReleases),
    fill(db.supportTickets, dataset.supportTickets),
    fill(db.supportSessions, dataset.supportSessions),
    fill(db.platformAudit, dataset.platformAudit),
    fill(db.announcements, dataset.announcements),
    fill(db.platformSettings, dataset.platformSettings),
    fill(db.workSchedules, dataset.workSchedules),
    fill(db.messageTemplates, dataset.messageTemplates),
    fill(db.reminderSettings, dataset.reminderSettings),
    fill(db.documents, dataset.documents),
    fill(db.policies, dataset.policies),
    fill(db.profiles, dataset.profiles),
    fill(db.securitySettings, dataset.securitySettings),
    fill(db.billingProfiles, dataset.billingProfiles),
    fill(db.ownership, dataset.ownership),
    fill(db.assignmentRequests, dataset.assignmentRequests),
    fill(db.applications, dataset.applications),
    fill(db.privateRequests, dataset.privateRequests),
    fill(db.pendingDocuments, dataset.pendingDocuments),
    fill(db.instructorSchedules, dataset.instructorSchedules),
    fill(db.events, dataset.events),
    fill(db.eventRegistrations, dataset.eventRegistrations),
    fill(db.eventAttendances, dataset.eventAttendances),
    fill(db.inboxMessages, dataset.inboxMessages),
    fill(db.waitlistOffers, dataset.waitlistOffers),
    fill(db.waitlistOutcomes, dataset.waitlistOutcomes),
    fill(db.overbookings, dataset.overbookings),
    fill(db.personRoles, dataset.personRoles),
    fill(db.attendances, dataset.attendances),
  ])
  return db
}

export type MockDb = Awaited<ReturnType<typeof createDb>>
