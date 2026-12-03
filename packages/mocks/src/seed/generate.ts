import {
  fromDate,
  getDayOfWeek,
  parseDate,
  toCalendarDate,
  type CalendarDate,
} from "@internationalized/date"
import { base, de, Faker, tr } from "@faker-js/faker"
import type {
  Booking,
  BookingStatus,
  DanceRole,
  InstructorSchedule,
  Session,
  EventAttendance,
  EventRegistration,
  StudioEvent,
} from "@workspace/contracts/schedule"
import type {
  Debt,
  PackageTemplate,
  Payment,
  SoldPackage,
} from "@workspace/contracts/commerce"
import type {
  Center,
  Discipline,
  Organization,
  Room,
} from "@workspace/contracts/organization"
import type { StoredPrice } from "@workspace/contracts/finance"
import type { ExceptionEvent } from "@workspace/contracts/exception"
import type { AuditEntry } from "@workspace/contracts/oversight"
import type { Binding, Lead, Person } from "@workspace/contracts/person"
import type { Plan } from "@workspace/contracts/plan"
import type {
  Announcement,
  PlatformSettings,
  PlanRelease,
  PlatformAuditEntry,
  SupportSession,
  SupportTicket,
  SetupRequest,
  Subscription,
  Suspension,
  TenantNote,
} from "@workspace/contracts/platform"
import type { Money } from "@workspace/contracts/primitives"
import type {
  InboxMessage,
  PrivateRequest,
  WaitlistOffer,
} from "@workspace/contracts/desk"

import {
  crossMembers,
  invitedAccounts,
  invitee,
  organizations as organizationSeeds,
  people as namedPeople,
  plans,
  platformTeam,
  announcementSeeds,
  planReleaseSeeds,
  supportSessionSeeds,
  supportTicketSeeds,
  setupRequestSeeds,
  subscriptionSeeds,
  suspensionSeeds,
  tenantNotes,
  type CenterSeed,
  type OrganizationSeed,
  type PersonRef,
  type TemplateSeed,
} from "./catalog"
import { seriesHorizonWeeks } from "../rules/schedule"
import { addMinutes, localTimeToUtc, localToday } from "./clock"
import {
  emptyOrganizationAdmin,
  seedOrganizationAdmin,
  type OrganizationAdminDataset,
} from "./organization-admin"
import { seedDesk } from "./desk"
import { seedOversight } from "./oversight"
import type { PendingDocument } from "./requests"
import type {
  AttendanceRecord,
  Overbooking,
  PersonRole,
  WaitlistOutcome,
} from "./session-detail"
import {
  studioDuplicates,
  studioPeople,
  type DetailSeed,
  type StudioMember,
  type TargetMoment,
} from "./target/studio"

/** Every record of the mock world. The store loads it; tests check it. */
export interface Dataset extends OrganizationAdminDataset {
  plans: Plan[]
  organizations: Organization[]
  centers: Center[]
  rooms: Room[]
  disciplines: Discipline[]
  people: Person[]
  bindings: Binding[]
  leads: Lead[]
  packageTemplates: PackageTemplate[]
  packages: SoldPackage[]
  payments: Payment[]
  debts: Debt[]
  sessions: Session[]
  bookings: Booking[]
  /** Seeded discounts and Gözetim's sample records of the other kinds. */
  exceptions: ExceptionEvent[]
  /** The tenants' audit and access log, ready sample data (ADR-024). */
  auditEntries: AuditEntry[]
  /** Prices a center set itself; none means the suggested price. */
  centerPrices: StoredPrice[]
  tenantNotes: TenantNote[]
  subscriptions: Subscription[]
  suspensions: Suspension[]
  setupRequests: SetupRequest[]
  planReleases: PlanRelease[]
  platformAudit: PlatformAuditEntry[]
  announcements: Announcement[]
  platformSettings: PlatformSettings[]
  supportTickets: SupportTicket[]
  supportSessions: SupportSession[]
  privateRequests: PrivateRequest[]
  /** Documents members of the target studio still have to accept before booking. */
  pendingDocuments: PendingDocument[]
  /** Workshops and practice nights (Ö1). */
  events: StudioEvent[]
  eventRegistrations: EventRegistration[]
  eventAttendances: EventAttendance[]
  /** When and what instructors teach at a center (Ö3). */
  instructorSchedules: InstructorSchedule[]
  inboxMessages: InboxMessage[]
  waitlistOffers: WaitlistOffer[]
  /** Seans detayı: outcomes of waiting list offers, bookings past the capacity. */
  waitlistOutcomes: WaitlistOutcome[]
  overbookings: Overbooking[]
  /** The dance category of the members the target names. */
  personRoles: PersonRole[]
  /** Attendances closed by their teacher: every session that ended three hours ago. */
  attendances: AttendanceRecord[]
}

export interface GenerateOptions {
  /** The instant the world is built around; the seed is relative to it (ADR-007). */
  now: Date
  /** Faker seed: the same seed gives the same names and the same choices. */
  seed?: number
}

/** Days of sessions generated before and after today. */
const scheduleWindow = { pastDays: 14, futureDays: 14 } as const

const defaultSeed = 20_261_128
const dayMs = 86_400_000

/** The smallest room of a center: where its private lessons are held. */
function privateRoomOf(center: CenterSeed) {
  return center.rooms.toSorted((a, b) => a.capacity - b.capacity)[0]
}

export function generateDataset({
  now,
  seed = defaultSeed,
}: GenerateOptions): Dataset {
  const faker = new Faker({ locale: [tr, base] })
  faker.seed(seed)
  const fakerDe = new Faker({ locale: [de, base] })
  fakerDe.seed(seed)
  // The target studio draws from its own stream, so the other tenants stay as they were.
  const fakerStudio = new Faker({ locale: [tr, base] })
  fakerStudio.seed(seed)
  const rngFor = (organizationId: string) =>
    organizationId === "org_business" ? fakerStudio : faker

  const nowIso = now.toISOString()
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * dayMs).toISOString()

  const data: Dataset = {
    plans: structuredClone(plans),
    organizations: [],
    centers: [],
    rooms: [],
    disciplines: [],
    people: [],
    bindings: [],
    leads: [],
    packageTemplates: [],
    packages: [],
    payments: [],
    debts: [],
    sessions: [],
    bookings: [],
    exceptions: [],
    auditEntries: [],
    centerPrices: [],
    tenantNotes: [],
    subscriptions: [],
    suspensions: [],
    setupRequests: [],
    planReleases: [],
    platformAudit: [],
    announcements: [],
    platformSettings: [
      {
        trialDays: 14,
        supportSessionMinutes: 30,
        supportEmail: "destek@example.com",
        updatedAt: null,
        updatedByName: null,
      },
    ],
    supportTickets: [],
    supportSessions: [],
    ...emptyOrganizationAdmin(),
    privateRequests: [],
    pendingDocuments: [],
    instructorSchedules: [],
    events: [],
    eventRegistrations: [],
    eventAttendances: [],
    inboxMessages: [],
    waitlistOffers: [],
    waitlistOutcomes: [],
    overbookings: [],
    personRoles: [],
    attendances: [],
  }

  const counters = new Map<string, number>()
  const nextId = (prefix: string) => {
    const value = (counters.get(prefix) ?? 0) + 1
    counters.set(prefix, value)
    return `${prefix}_${String(value).padStart(4, "0")}`
  }

  const emails = new Set<string>()
  const emailFor = (firstName: string, lastName: string) => {
    const stem = `${slug(firstName)}.${slug(lastName)}`
    let email = `${stem}@example.com`
    for (let n = 2; emails.has(email); n++) email = `${stem}${n}@example.com`
    emails.add(email)
    return email
  }

  const addPerson = (
    values: Pick<Person, "id" | "firstName" | "lastName" | "locale"> & {
      email?: string
      phone?: string
    },
    accountStatus: Person["accountStatus"],
    createdAt: string,
    source: Faker
  ): Person => {
    // The target's own address and number, where it gives them.
    const email = values.email || emailFor(values.firstName, values.lastName)
    emails.add(email)
    const person: Person = {
      id: values.id,
      firstName: values.firstName,
      lastName: values.lastName,
      locale: values.locale,
      email,
      phone: values.phone || source.phone.number(),
      accountStatus,
      createdAt,
    }
    data.people.push(person)
    return person
  }

  const addBinding = (values: DistributiveOmit<Binding, "id" | "status">) => {
    const created = {
      ...values,
      id: nextId("bnd"),
      status: "active",
    } as Binding
    data.bindings.push(created)
    return created
  }

  // Named people first, so their ids and e-mails stay stable.
  for (const value of Object.values(namedPeople)) {
    addPerson(value, "active", daysAgo(600), faker)
  }
  // The target studio's people; members without an account are added with their center.
  for (const value of studioPeople()) {
    if (isNamedMember(value.id)) continue
    addPerson(value, "active", daysAgo(540), fakerStudio)
  }

  for (const member of platformTeam) {
    addBinding({
      personId: personId(member.person),
      scope: "platform",
      role: member.role,
      createdAt: daysAgo(700),
    })
  }

  const namedMembers = new Map(
    organizationSeeds.flatMap((o) =>
      o.centers.flatMap((c) =>
        (c.namedMembers ?? []).map((m) => [m.person.id, m] as const)
      )
    )
  )

  for (const org of organizationSeeds) {
    seedOrganization(org)
  }

  for (const cross of crossMembers) {
    for (const centerId of cross.centerIds) {
      const center = data.centers.find((c) => c.id === centerId)
      if (!center) throw new Error(`Unknown center ${centerId}`)
      addBinding({
        personId: personId(cross.person),
        scope: "member",
        organizationId: center.organizationId,
        homeCenterId: center.id,
        createdAt: daysAgo(90),
      })
    }
  }

  const templatesById = new Map(data.packageTemplates.map((t) => [t.id, t]))
  /** Sessions filled to the target's count, with the members that go first. */
  const plannedFill = new Map<
    string,
    { count: number; first: string[]; only: boolean }
  >()
  /** Members of a session's fixed group (ADR-021): booked first, with priority. */
  const fixedGroups = new Map<string, string[]>()
  /** The session of Seans detayı, with its people and waiting list (target `seans`). */
  const detailSessions = new Map<string, DetailSeed>()
  /** Members the target names with their category book in it everywhere. */
  const roles = new Map<string, DanceRole>()
  for (const org of organizationSeeds)
    for (const c of org.centers)
      for (const slot of c.schedule) {
        if (!slot.detail) continue
        for (const r of slot.detail.roster) roles.set(r.person.id, r.role)
        for (const w of slot.detail.waitlist)
          if (w.person) roles.set(w.person.id, w.role)
      }
  for (const [memberId, role] of roles)
    data.personRoles.push({ personId: memberId, role })
  /** The documents events ask for, made with the organization's other documents. */
  const eventDocuments = new Map<
    string,
    { id: string; organizationId: string; title: string }
  >()

  /** The private lesson of each accepted target request, by `centerId:index`. */
  const requestLessons = new Map<
    string,
    { sessionId: string; roomId: string }
  >()

  /** A start at the center, as days from today and a wall-clock time. */
  const atCenter = (center: CenterSeed, dayOffset: number, time: string) =>
    localTimeToUtc(
      localToday(now, center.timeZone).add({ days: dayOffset }),
      time,
      center.timeZone
    )

  /**
   * Private lessons first, then the counted sessions with a fixed group, so their members'
   * credits reach them, then the other counted sessions, then the rest.
   */
  const order = (id: string) => {
    const planned = plannedFill.get(id)
    if (!planned) return 3
    if (planned.only) return 0
    return fixedGroups.has(id) ? 1 : 2
  }

  const centersById = new Map(data.centers.map((c) => [c.id, c]))

  // One package per active membership, sold at the home center.
  const namedPackages = new Map<string, StudioMember>()
  for (const binding of data.bindings) {
    if (binding.scope !== "member" || binding.status !== "active") continue
    const center = centersById.get(binding.homeCenterId)
    if (!center) throw new Error(`Unknown center ${binding.homeCenterId}`)
    const named = namedMembers.get(binding.personId)
    if (named) {
      const template = templatesById.get(named.templateId)
      if (!template) throw new Error(`Unknown template ${named.templateId}`)
      namedPackages.set(sellNamedPackage(named, center, template).id, named)
      continue
    }
    const options = data.packageTemplates.filter(
      (t) => t.kind !== "trial" && t.centerIds.includes(center.id)
    )
    const template = rngFor(center.organizationId).helpers.arrayElement(options)
    sellPackage(binding.personId, center, template)
  }

  // A participant of Seans detayı whose package starts after that day held the
  // previous period of it (the target lists Ece Mutlu, renewed from 15 Kas).
  for (const org of organizationSeeds)
    for (const c of org.centers)
      for (const slot of c.schedule) {
        if (!slot.detail) continue
        const center = centersById.get(c.id)
        if (!center) continue
        const today = localToday(now, center.timeZone)
        const dayOffset = (slot.weekdays[0] ?? 1) - isoWeekday(today)
        for (const r of slot.detail.roster) {
          const named = namedMembers.get(r.person.id)
          const template = named && templatesById.get(named.templateId)
          if (!named || !template || named.startOffset <= dayOffset) continue
          const days = named.endOffset - named.startOffset + 1
          sellNamedPackage(
            {
              ...named,
              startOffset: named.startOffset - days,
              endOffset: named.startOffset - 1,
              debt: 0,
              creditsUsed: null,
            },
            center,
            template
          )
        }
      }

  // Freeze a few packages where the plan offers it.
  for (const org of data.organizations) {
    const plan = data.plans.find((p) => p.id === org.planId)
    if (!plan?.features.includes("freeze")) continue
    const candidates = data.packages.filter(
      (p) => p.organizationId === org.id && p.creditsTotal !== null
    )
    const freezable = candidates.filter(
      (p) =>
        !namedPackages.has(p.id) &&
        (templatesById.get(p.templateId)?.freezeDays ?? 0) >= 7
    )
    for (const pkg of rngFor(org.id).helpers.arrayElements(freezable, 2)) {
      freezeForAWeek(pkg)
    }
  }

  for (const org of organizationSeeds) {
    for (const center of org.centers) {
      seedSessions(org, center)
      seedTeaching(center)
      seedEvents(org, center)
      seedRequestLessons(org, center)
    }
  }

  seedBookings()
  settlePackages()
  // The target's members keep the rights the target shows (Üyeler › Hak).
  for (const pkg of data.packages) {
    const named = namedPackages.get(pkg.id)
    if (!named) continue
    if (named.creditsUsed !== null) pkg.creditsUsed = named.creditsUsed
    const usedUp =
      pkg.creditsTotal !== null && pkg.creditsUsed >= pkg.creditsTotal
    pkg.status = named.active ? "active" : usedUp ? "used_up" : "expired"
  }

  // Last, so the generated records above keep their ids.
  for (const invited of invitedAccounts) {
    const center = centersById.get(invited.centerId)
    if (!center) throw new Error(`Unknown center ${invited.centerId}`)
    const binding = addBinding({
      personId: personId(invited.person),
      scope: "member",
      organizationId: center.organizationId,
      homeCenterId: center.id,
      createdAt: daysAgo(1),
    })
    binding.status = "invited"
  }

  for (const org of data.organizations) {
    const plan = data.plans.find(
      (p) => p.id === org.planId && p.version === org.planVersion
    )
    if (!plan) throw new Error(`Unknown plan ${org.planId}`)
    const billing = subscriptionSeeds.find((s) => s.organizationId === org.id)
    const cycle = billing?.cycle ?? "monthly"
    data.subscriptions.push({
      organizationId: org.id,
      planId: org.planId,
      planVersion: org.planVersion,
      cycle,
      status: billing?.status ?? "trialing",
      price: cycle === "yearly" ? plan.priceYearly : plan.priceMonthly,
      startedAt: org.createdAt,
      periodEndsAt:
        org.trialEndsAt ??
        new Date(
          now.getTime() + (billing?.periodEndsInDays ?? 0) * dayMs
        ).toISOString(),
      graceDays: 0,
    })
  }

  for (const note of tenantNotes) {
    const author = namedPeople[note.author]
    data.tenantNotes.push({
      id: nextId("note"),
      organizationId: note.organizationId,
      authorName: `${author.firstName} ${author.lastName}`,
      body: note.body,
      createdAt: daysAgo(note.daysAgo),
    })
  }

  const organizationName = (organizationId: string) =>
    data.organizations.find((o) => o.id === organizationId)?.name ??
    organizationId
  const hoursAgo = (hours: number) =>
    new Date(now.getTime() - hours * 3_600_000).toISOString()

  for (const ticket of supportTicketSeeds) {
    const by = namedPeople[ticket.openedBy]
    data.supportTickets.push({
      id: nextId("tkt"),
      organizationId: ticket.organizationId,
      organizationName: organizationName(ticket.organizationId),
      subject: ticket.subject,
      body: ticket.body,
      status: ticket.status,
      openedByName: `${by.firstName} ${by.lastName}`,
      openedAt: hoursAgo(ticket.hoursAgo),
    })
  }

  for (const visit of supportSessionSeeds) {
    const by = namedPeople[visit.operator]
    const startedAt = hoursAgo(visit.hoursAgo)
    const at = (minutes: number) =>
      new Date(Date.parse(startedAt) + minutes * 60_000).toISOString()
    data.supportSessions.push({
      id: nextId("sup"),
      organizationId: visit.organizationId,
      organizationName: organizationName(visit.organizationId),
      operatorId: by.id,
      operatorName: `${by.firstName} ${by.lastName}`,
      reason: visit.reason,
      access: visit.writeReason === null ? "read" : "write",
      writeReason: visit.writeReason,
      ticketId: null,
      startedAt,
      expiresAt: at(30),
      endedAt: at(visit.minutes),
    })
  }

  for (const release of planReleaseSeeds) {
    const by = namedPeople[release.by]
    data.planReleases.push({
      planId: release.planId,
      version: release.version,
      publishedAt: daysAgo(release.daysAgo),
      byName: `${by.firstName} ${by.lastName}`,
      note: release.note,
    })
  }

  for (const held of suspensionSeeds) {
    const by = namedPeople[held.by]
    data.suspensions.push({
      organizationId: held.organizationId,
      reason: held.reason,
      byName: `${by.firstName} ${by.lastName}`,
      at: daysAgo(held.daysAgo),
      previousStatus: held.previousStatus,
    })
  }

  for (const notice of announcementSeeds) {
    const by = namedPeople[notice.by]
    const at = daysAgo(notice.daysAgo)
    data.announcements.push({
      id: nextId("ann"),
      title: notice.title,
      body: notice.body,
      planIds: notice.planIds,
      status: notice.published ? "published" : "draft",
      authorName: `${by.firstName} ${by.lastName}`,
      updatedAt: at,
      publishedAt: notice.published ? at : null,
    })
  }

  // The platform audit log starts with what the seeds above already did.
  const audit = (entry: Omit<PlatformAuditEntry, "id" | "days">) => {
    data.platformAudit.push({ id: nextId("pau"), days: null, ...entry })
  }
  for (const release of planReleaseSeeds) {
    const by = namedPeople[release.by]
    audit({
      at: daysAgo(release.daysAgo),
      actorName: `${by.firstName} ${by.lastName}`,
      action: "plan_publish",
      organizationId: null,
      organizationName: null,
      detail: `${
        data.plans.find((p) => p.id === release.planId)?.name ?? release.planId
      } v${release.version}: ${release.note}`,
    })
  }
  for (const visit of data.supportSessions) {
    audit({
      at: visit.startedAt,
      actorName: visit.operatorName,
      action: "support_start",
      organizationId: visit.organizationId,
      organizationName: visit.organizationName,
      detail: visit.reason,
    })
    if (visit.writeReason !== null) {
      audit({
        at: visit.startedAt,
        actorName: visit.operatorName,
        action: "support_elevate",
        organizationId: visit.organizationId,
        organizationName: visit.organizationName,
        detail: visit.writeReason,
      })
    }
  }
  for (const notice of data.announcements) {
    if (notice.publishedAt === null) continue
    audit({
      at: notice.publishedAt,
      actorName: notice.authorName,
      action: "announcement_publish",
      organizationId: null,
      organizationName: null,
      detail: notice.title,
    })
  }
  for (const held of data.suspensions) {
    audit({
      at: held.at,
      actorName: held.byName,
      action: "organization_suspend",
      organizationId: held.organizationId,
      organizationName: organizationName(held.organizationId),
      detail: held.reason,
    })
  }

  for (const asked of setupRequestSeeds) {
    data.setupRequests.push({
      id: nextId("setup"),
      organizationName: asked.organizationName,
      city: asked.city,
      firstName: asked.firstName,
      lastName: asked.lastName,
      email: asked.email,
      requestedAt: daysAgo(asked.daysAgo),
    })
  }

  // Last of all, so the draws above stay as they were.
  Object.assign(data, seedDesk({ faker, now, ...data }))
  for (const org of organizationSeeds) {
    for (const center of org.centers) seedRequests(org.id, center)
  }
  Object.assign(
    data,
    seedOrganizationAdmin({
      now,
      organizations: data.organizations,
      centerIds: (organizationId) =>
        data.centers
          .filter((c) => c.organizationId === organizationId)
          .map((c) => c.id),
      members: (organizationId) =>
        data.bindings.filter(
          (b) =>
            b.scope === "member" &&
            b.organizationId === organizationId &&
            b.status === "active"
        ).length,
    })
  )
  for (const doc of eventDocuments.values()) {
    data.documents.push({
      id: doc.id,
      organizationId: doc.organizationId,
      title: doc.title,
      kind: "rules",
      requiresAcceptance: true,
      draft: null,
      versions: [
        {
          version: 1,
          body: `${doc.title}: kayıt, iptal ve katılım kuralları.`,
          note: "İlk sürüm.",
          publishedAt: new Date(now.getTime() - 30 * dayMs).toISOString(),
          publishedByName: "Stüdyo",
          acceptances: 0,
        },
      ],
      updatedAt: null,
      updatedByName: null,
    })
  }
  // Gözetim's sample exceptions and audit log read the finished world (T33, T35).
  const oversight = seedOversight({ now, ...data })
  data.exceptions.push(...oversight.exceptions)
  data.auditEntries = oversight.auditEntries

  // The records a manager entered twice (Kişileri birleştir), each with a used trial.
  // Last, so every record seeded above keeps its id and its random draws.
  for (const [index, duplicate] of studioDuplicates.entries()) {
    const originalId = duplicate.person.id.replace(/_2$/, "")
    const home = organizationSeeds
      .flatMap((o) => o.centers)
      .find((c) => c.namedMembers?.some((m) => m.person.id === originalId))
    const center = home && centersById.get(home.id)
    if (!center) throw new Error(`No home center for ${originalId}`)
    const today = localToday(now, center.timeZone)
    const createdAt = localTimeToUtc(
      today.add({ days: duplicate.createdOffset }),
      "10:00",
      center.timeZone
    )
    data.people.push({
      id: duplicate.person.id,
      firstName: duplicate.person.firstName,
      lastName: duplicate.person.lastName,
      locale: duplicate.person.locale,
      email: duplicate.person.email,
      phone: duplicate.person.phone,
      accountStatus: duplicate.account ? "active" : "none",
      createdAt,
    })
    addBinding({
      personId: duplicate.person.id,
      scope: "member",
      organizationId: center.organizationId,
      homeCenterId: center.id,
      // The target lists them as joined on 2 Kas, in the order of its suggestions.
      createdAt: localTimeToUtc(
        today.add({ days: -2 }),
        `12:0${index}`,
        center.timeZone
      ),
    })
    const template = templatesById.get(duplicate.member.templateId)
    if (!template)
      throw new Error(`Unknown template ${duplicate.member.templateId}`)
    const pkg = sellNamedPackage(duplicate.member, center, template)
    pkg.creditsUsed = duplicate.member.creditsUsed ?? 0
    pkg.status = "used_up"
  }

  return data

  /** A freeze that started three days ago and ends in four. */
  function freezeForAWeek(pkg: SoldPackage) {
    const center = centersById.get(pkg.centerId)
    if (!center) throw new Error(`Unknown center ${pkg.centerId}`)
    const today = localToday(now, center.timeZone)
    pkg.status = "frozen"
    pkg.freeze = {
      from: today.subtract({ days: 3 }).toString(),
      until: today.add({ days: 4 }).toString(),
    }
    pkg.freezeDaysUsed = 7
    pkg.expiresOn = today
      .add({ days: daysFrom(today, pkg.expiresOn) + 7 })
      .toString()
  }

  function seedOrganization(org: OrganizationSeed) {
    const createdAt = daysAgo(org.ageDays)
    data.organizations.push({
      id: org.id,
      slug: org.slug,
      name: org.name,
      planId: org.planId,
      planVersion: 1,
      status: org.status,
      trialEndsAt:
        org.trialDays === null
          ? null
          : new Date(now.getTime() + org.trialDays * dayMs).toISOString(),
      ownerPersonId: personId(org.owner),
      setupCompleted: org.setupCompleted,
      createdAt,
    })
    addBinding({
      personId: personId(org.owner),
      scope: "organization",
      organizationId: org.id,
      role: "owner",
      createdAt,
    })
    for (const manager of org.managers) {
      addBinding({
        personId: personId(manager),
        scope: "organization",
        organizationId: org.id,
        role: "org_manager",
        createdAt,
      })
    }

    for (const d of org.disciplines) {
      data.disciplines.push({
        id: d.id,
        organizationId: org.id,
        name: d.name,
        kind: d.kind,
        defaults: {
          enrollment: d.enrollment,
          roleBalance: d.roleBalance,
          seatSelection: d.seatSelection,
        },
        status: "active",
      })
    }
    for (const t of org.templates)
      data.packageTemplates.push(toTemplate(org, t))

    for (const center of org.centers) {
      data.centers.push({
        id: center.id,
        organizationId: org.id,
        slug: center.slug,
        name: center.name,
        city: center.city,
        timeZone: center.timeZone,
        currency: center.currency,
        status: center.status,
      })
      for (const room of center.rooms) {
        data.rooms.push({
          id: room.id,
          centerId: center.id,
          name: room.name,
          capacity: room.capacity,
          equipment: room.reformers
            ? { kind: "reformer", units: room.reformers }
            : null,
          status: "active",
        })
      }
      seedCenterPeople(org, center, createdAt)
    }

    seedLeads(org)
  }

  function seedCenterPeople(
    org: OrganizationSeed,
    center: CenterSeed,
    createdAt: string
  ) {
    addBinding({
      personId: personId(center.manager),
      scope: "center",
      organizationId: org.id,
      centerId: center.id,
      role: "center_manager",
      modules: ["program", "people", "sales", "centers"],
      createdAt,
    })
    for (const staff of center.staff) {
      addBinding({
        personId: personId(staff.person),
        scope: "center",
        organizationId: org.id,
        centerId: center.id,
        role: "staff",
        modules: staff.modules,
        createdAt,
      })
    }
    for (const [list, role] of [
      [center.instructors, "instructor"],
      [center.assistants, "assistant"],
    ] as const) {
      for (const key of list) {
        addBinding({
          personId: personId(key),
          scope: "instructor",
          organizationId: org.id,
          centerId: center.id,
          role,
          createdAt,
        })
      }
    }

    for (const member of center.namedMembers ?? []) {
      const person = addPerson(
        member.person,
        "active",
        daysAgo(org.ageDays),
        fakerStudio
      )
      addBinding({
        personId: person.id,
        scope: "member",
        organizationId: org.id,
        homeCenterId: center.id,
        createdAt: person.createdAt,
      })
    }

    const source =
      center.timeZone === "Europe/Berlin" ? fakerDe : rngFor(org.id)
    const crossCount = crossMembers.filter((c) =>
      c.centerIds.includes(center.id)
    ).length
    const generated = center.members - crossCount
    for (let i = 0; i < generated; i++) {
      const person = addPerson(
        {
          id: nextId(`per_${center.slug}`),
          firstName: source.person.firstName(),
          lastName: source.person.lastName(),
          locale: source === fakerDe ? "en" : "tr",
        },
        "active",
        daysAgo(rngFor(org.id).number.int({ min: 10, max: org.ageDays })),
        source
      )
      addBinding({
        personId: person.id,
        scope: "member",
        organizationId: org.id,
        homeCenterId: center.id,
        createdAt: person.createdAt,
      })
    }
    // Invitations that are not accepted yet do not count as active students.
    if (center.members > 0) {
      for (let i = 0; i < 2; i++) {
        // The sample invitation of an address without an account is one of the two.
        const sample = i === 0 && center.id === invitee.centerId
        const person = addPerson(
          sample
            ? invitee
            : {
                id: nextId(`per_${center.slug}_inv`),
                firstName: source.person.firstName(),
                lastName: source.person.lastName(),
                locale: source === fakerDe ? "en" : "tr",
              },
          "invited",
          daysAgo(i + 1),
          source
        )
        const binding = addBinding({
          personId: person.id,
          scope: "member",
          organizationId: org.id,
          homeCenterId: center.id,
          createdAt: person.createdAt,
        })
        binding.status = "invited"
      }
    }
  }

  function seedLeads(org: OrganizationSeed) {
    const trialOffers = plans
      .find((p) => p.id === org.planId)
      ?.features.includes("advancedCrm")
    const statuses: Lead["status"][] = trialOffers
      ? ["new", "trial_offered", "converted", "lost"]
      : ["new", "lost"]
    for (let i = 0; i < org.leads; i++) {
      const center = org.centers[i % org.centers.length]
      if (!center) continue
      const source =
        center.timeZone === "Europe/Berlin" ? fakerDe : rngFor(org.id)
      const created = daysAgo(rngFor(org.id).number.int({ min: 0, max: 20 }))
      const person = addPerson(
        {
          id: nextId(`per_lead_${org.slug}`),
          firstName: source.person.firstName(),
          lastName: source.person.lastName(),
          locale: "tr",
        },
        "none",
        created,
        source
      )
      const status = statuses[i % statuses.length] ?? "new"
      data.leads.push({
        id: nextId("lead"),
        organizationId: org.id,
        centerId: center.id,
        personId: person.id,
        source: i % 3 === 0 ? "manual" : "public_form",
        interest: i % 2 === 0 ? "trial" : "info",
        status,
        note: status === "lost" ? "Saatler uymadı." : null,
        followUpOn:
          status === "new" || status === "trial_offered"
            ? localToday(now, center.timeZone)
                .add({ days: 1 + i })
                .toString()
            : null,
        createdAt: created,
      })
    }
  }

  function sellPackage(
    buyerId: string,
    center: Center,
    template: PackageTemplate
  ) {
    const rng = rngFor(center.organizationId)
    const today = localToday(now, center.timeZone)
    // About one in ten packages ends in three days ("3 gün sonra biten paket").
    const endsSoon = rng.datatype.boolean({ probability: 0.1 })
    const startOffset = endsSoon
      ? template.validityDays - 3
      : rng.number.int({
          min: 1,
          max: Math.min(25, template.validityDays - 4),
        })
    const startsOn = today.subtract({ days: startOffset })
    const expiresOn = startsOn.add({ days: template.validityDays })
    const drawn = rng.helpers.weightedArrayElement([
      { weight: 80, value: 0 },
      { weight: 17, value: rng.number.int({ min: 5, max: 10 }) },
      // Over 15% off the suggested price lands in Exceptions (ADR-004).
      { weight: 3, value: 20 },
    ])
    // Only plans with discounts give them (ADR-010).
    const discounts = plans
      .find(
        (p) =>
          p.id ===
          data.organizations.find((o) => o.id === center.organizationId)?.planId
      )
      ?.features.includes("advancedCrm")
    const discount = discounts ? drawn : 0
    const price: Money = {
      amountMinor:
        Math.round(
          (template.suggestedPrice.amountMinor * (100 - discount)) / 10_000
        ) * 100,
      currency: template.suggestedPrice.currency,
    }
    const soldAt = localTimeToUtc(startsOn, "11:00", center.timeZone)
    const pkg: SoldPackage = {
      id: nextId("pkg"),
      organizationId: center.organizationId,
      centerId: center.id,
      personId: buyerId,
      templateId: template.id,
      templateVersion: template.version,
      soldAt,
      startsOn: startsOn.toString(),
      expiresOn: expiresOn.toString(),
      creditsTotal:
        template.credits.kind === "limited" ? template.credits.count : null,
      creditsUsed: 0,
      makeupsUsed: 0,
      price,
      freezeDaysUsed: 0,
      freeze: null,
      status: "active",
    }
    data.packages.push(pkg)
    if (price.amountMinor < template.suggestedPrice.amountMinor) {
      recordDiscount(pkg, center)
    }

    const paid = rng.helpers.weightedArrayElement([
      { weight: 80, value: 1 },
      { weight: 15, value: 0.5 },
      { weight: 5, value: 0 },
    ])
    const paidMinor = Math.round((price.amountMinor * paid) / 100) * 100
    if (paidMinor > 0) {
      data.payments.push({
        id: nextId("pay"),
        organizationId: pkg.organizationId,
        centerId: pkg.centerId,
        personId: buyerId,
        packageId: pkg.id,
        kind: "payment",
        method: rng.helpers.arrayElement(["cash", "card", "transfer"]),
        amount: { amountMinor: paidMinor, currency: price.currency },
        paidAt: soldAt,
        reason: null,
      })
    }
    const unpaid = price.amountMinor - paidMinor
    if (unpaid > 0) {
      data.debts.push({
        id: nextId("debt"),
        organizationId: pkg.organizationId,
        centerId: pkg.centerId,
        personId: buyerId,
        packageId: pkg.id,
        amount: { amountMinor: unpaid, currency: price.currency },
        dueOn: startsOn.add({ days: 14 }).toString(),
        status: "open",
      })
    }
  }

  /** The package a target member holds: its period, price and open debt. */
  function sellNamedPackage(
    member: StudioMember,
    center: Center,
    template: PackageTemplate
  ) {
    const today = localToday(now, center.timeZone)
    const startsOn = today.add({ days: member.startOffset })
    const soldAt = localTimeToUtc(startsOn, "11:00", center.timeZone)
    const price = template.suggestedPrice
    const pkg: SoldPackage = {
      id: nextId("pkg"),
      organizationId: center.organizationId,
      centerId: center.id,
      personId: member.person.id,
      templateId: template.id,
      templateVersion: template.version,
      soldAt,
      startsOn: startsOn.toString(),
      // The target gives the last day; the package ends the day after it.
      expiresOn: today.add({ days: member.endOffset + 1 }).toString(),
      creditsTotal:
        template.credits.kind === "limited" ? template.credits.count : null,
      creditsUsed: 0,
      makeupsUsed: 0,
      price,
      freezeDaysUsed: 0,
      freeze: null,
      status: "active",
    }
    data.packages.push(pkg)
    const debtMinor = member.debt * 100
    if (price.amountMinor > debtMinor) {
      data.payments.push({
        id: nextId("pay"),
        organizationId: pkg.organizationId,
        centerId: pkg.centerId,
        personId: pkg.personId,
        packageId: pkg.id,
        kind: "payment",
        method: "cash",
        amount: {
          amountMinor: price.amountMinor - debtMinor,
          currency: price.currency,
        },
        paidAt: soldAt,
        reason: null,
      })
    }
    if (debtMinor > 0) {
      data.debts.push({
        id: nextId("debt"),
        organizationId: pkg.organizationId,
        centerId: pkg.centerId,
        personId: pkg.personId,
        packageId: pkg.id,
        amount: { amountMinor: debtMinor, currency: price.currency },
        dueOn: startsOn.toString(),
        status: "open",
      })
    }
    return pkg
  }

  /** A seeded discount is on record like any other (ADR-003). */
  function recordDiscount(pkg: SoldPackage, center: Center) {
    const manager = data.bindings.find(
      (b) =>
        b.scope === "center" &&
        b.centerId === center.id &&
        b.role === "center_manager"
    )
    if (!manager) throw new Error(`No manager at ${center.id}`)
    data.exceptions.push({
      id: nextId("exc"),
      organizationId: center.organizationId,
      centerId: center.id,
      kind: "discount",
      actorPersonId: manager.personId,
      actorBindingId: manager.id,
      subjectPersonId: pkg.personId,
      packageId: pkg.id,
      amount: pkg.price,
      reason: "Kayıt dönemi indirimi",
      createdAt: pkg.soldAt,
    })
  }

  function seedTeaching(center: CenterSeed) {
    const today = localToday(now, center.timeZone)
    for (const teaching of center.teaching ?? []) {
      data.instructorSchedules.push({
        personId: personId(teaching.person),
        centerId: center.id,
        classes: teaching.classes,
        week: teaching.week,
        leaves: teaching.leaves.map((leave) => ({
          from: today.add({ days: leave.fromOffset }).toString(),
          to: today.add({ days: leave.toOffset }).toString(),
          reason: leave.reason,
        })),
      })
    }
  }

  /**
   * The lessons of accepted target requests, with the program's sessions, so the bookings
   * below book their member into them and count the lesson on the package.
   */
  function seedRequestLessons(org: OrganizationSeed, center: CenterSeed) {
    const room = privateRoomOf(center)
    const disciplineId = org.disciplines[0]?.id
    ;(center.requests ?? []).forEach((r, index) => {
      if (r.status !== "accepted") return
      if (!room || disciplineId === undefined)
        throw new Error(`No room or discipline for lessons in ${center.id}`)
      const sessionId = nextId(`ses_${center.slug}`)
      const startsAt = atCenter(center, r.dayOffset, r.time)
      requestLessons.set(`${center.id}:${String(index)}`, {
        sessionId,
        roomId: room.id,
      })
      plannedFill.set(sessionId, {
        count: 1,
        first: [personId(r.person)],
        only: true,
      })
      data.sessions.push({
        id: sessionId,
        centerId: center.id,
        roomId: room.id,
        disciplineId,
        title: "Özel ders",
        instructorId: personId(r.instructor),
        assistantIds: [],
        startsAt,
        endsAt: addMinutes(startsAt, r.minutes),
        capacity: 1,
        level: "all",
        options: {
          enrollment: "session",
          roleCapacity: null,
          seatSelection: false,
          levelPrerequisite: null,
        },
        seriesId: null,
        seriesEndsOn: null,
        sales: "open",
        status: "scheduled",
        cancelReason: null,
      })
    })
  }

  /**
   * Özel ders talepleri (target `talepler`): the target's requests replace the generated
   * ones of its center, and the documents its members have not accepted are written.
   */
  function seedRequests(organizationId: string, center: CenterSeed) {
    for (const owed of center.documents ?? []) {
      for (const name of owed.documents)
        data.pendingDocuments.push({
          personId: personId(owed.person),
          organizationId,
          name,
        })
    }
    const requests = center.requests ?? []
    if (requests.length === 0) return
    data.privateRequests = data.privateRequests.filter(
      (r) => r.centerId !== center.id
    )
    const disciplineId =
      data.sessions.find(
        (s) => s.centerId === center.id && s.title === "Özel ders"
      )?.disciplineId ?? ""
    requests.forEach((r, index) => {
      const lesson = requestLessons.get(`${center.id}:${String(index)}`)
      data.privateRequests.push({
        id: `prq_${center.slug}_${String(index + 1).padStart(2, "0")}`,
        centerId: center.id,
        personId: personId(r.person),
        personName: `${r.person.firstName} ${r.person.lastName}`,
        instructorId: personId(r.instructor),
        disciplineId,
        startsAt: atCenter(center, r.dayOffset, r.time),
        durationMinutes: r.minutes,
        note: r.note,
        status: r.status,
        proposal: r.proposal
          ? {
              startsAt: atCenter(center, r.proposal.dayOffset, r.proposal.time),
              answerBy: atCenter(
                center,
                r.proposal.answerBy.dayOffset,
                r.proposal.answerBy.time
              ),
              message: null,
            }
          : null,
        reason: r.reason,
        withdrawnBy: r.status === "withdrawn" ? "member" : null,
        roomId: lesson?.roomId ?? null,
        sessionId: lesson?.sessionId ?? null,
        createdAt: atCenter(center, r.askedOffset, "09:00"),
      })
    })
  }

  function seedEvents(org: OrganizationSeed, center: CenterSeed) {
    const today = localToday(now, center.timeZone)
    const lira = (amount: number) => ({
      amountMinor: amount * 100,
      currency: center.currency,
    })
    for (const event of center.events ?? []) {
      const day = today.add({ days: event.dayOffset })
      const room = center.rooms.find((r) => r.name === event.room)
      if (event.room !== null && !room)
        throw new Error(`No room ${event.room} in ${center.id}`)
      const templateIds = event.products.map((name) => {
        const template = data.packageTemplates.find(
          (t) => t.organizationId === org.id && t.name === name
        )
        if (!template) throw new Error(`No package ${name} in ${org.id}`)
        return template.id
      })
      const documentId =
        event.document === null ? null : eventDocumentOf(org.id, event.document)
      const id = nextId(`evt_${center.slug}`)
      data.events.push({
        id,
        centerId: center.id,
        title: event.title,
        kind: event.kind,
        status: event.status,
        startsAt: localTimeToUtc(day, event.time, center.timeZone),
        endsAt: localTimeToUtc(day, event.endTime, center.timeZone),
        roomId: room?.id ?? null,
        capacity: event.capacity,
        fee: event.fee === null ? null : lira(event.fee),
        templateIds,
        instructorIds: event.duty.map(personId),
        documentId,
        cancelReason: event.cancelReason,
      })
      event.registrations.forEach((r, index) => {
        data.eventRegistrations.push({
          id: `${id}_reg_${String(index + 1).padStart(2, "0")}`,
          eventId: id,
          personId: personId(r.person),
          status: r.cancelled ? "cancelled" : "active",
          payment: r.payment,
          amount: r.payment === "free" ? null : lira(r.amount),
          method: r.method,
          warning: r.warning,
          mark: r.mark,
          cancelReason: null,
        })
      })
      data.eventAttendances.push({
        eventId: id,
        actualStart: event.attendance.actualStart,
        reason: event.attendance.reason,
        // Closed when the event ended, as the target keeps no closing time.
        closedAt: event.attendance.closed
          ? localTimeToUtc(day, event.endTime, center.timeZone)
          : null,
        verifiedInstructorIds: event.verified.map(personId),
      })
    }
  }

  /** The id of the document an event asks for; the document is made after the others. */
  function eventDocumentOf(organizationId: string, title: string) {
    const key = `${organizationId}:${title}`
    const known = eventDocuments.get(key)
    if (known) return known.id
    const id = `doc_${organizationId}_event_${String(eventDocuments.size + 1)}`
    eventDocuments.set(key, { id, organizationId, title })
    return id
  }

  function seedSessions(org: OrganizationSeed, center: CenterSeed) {
    const today = localToday(now, center.timeZone)
    const disciplines = new Map(org.disciplines.map((d) => [d.id, d]))
    const rooms = new Map(center.rooms.map((r) => [r.id, r]))
    center.schedule.forEach((slot, index) => {
      const discipline = disciplines.get(slot.disciplineId)
      const room = rooms.get(slot.roomId)
      if (!discipline || !room) throw new Error(`Bad slot in ${center.id}`)
      const seriesId = `ser_${center.slug}_${index + 1}`
      // A series with no end is made a rolling window ahead (ADR-004).
      const futureDays =
        slot.endless === true
          ? seriesHorizonWeeks * 7
          : scheduleWindow.futureDays
      for (
        let offset = -scheduleWindow.pastDays;
        offset <= futureDays;
        offset++
      ) {
        const date = today.add({ days: offset })
        if (!slot.weekdays.includes(isoWeekday(date))) continue
        // The program's week: Monday to Sunday of today, as the target's program shows it.
        const programWeek =
          offset > -isoWeekday(today) && offset <= 7 - isoWeekday(today)
        if (slot.once === true && !programWeek) continue
        const cancelled = slot.cancelled === true && programWeek
        const startsAt = localTimeToUtc(date, slot.time, center.timeZone)
        const sessionId = nextId(`ses_${center.slug}`)
        const group = (slot.group ?? []).map(personId)
        if (group.length > 0) fixedGroups.set(sessionId, group)
        if (slot.detail && programWeek) {
          detailSessions.set(sessionId, slot.detail)
          const roster = slot.detail.roster.filter((r) => !r.cancelled)
          plannedFill.set(sessionId, {
            count: roster.length,
            first: roster.map((r) => r.person.id),
            only: true,
          })
        } else if (slot.booked !== undefined && programWeek) {
          const next = (center.namedMembers ?? [])
            .filter((m) => m.next !== null && m.next === slot.label)
            .map((m) => m.person.id)
          const members = (slot.members ?? []).map(personId)
          plannedFill.set(sessionId, {
            count: slot.booked,
            // A private lesson is for its own members only; a fixed group comes first.
            first:
              members.length > 0
                ? members
                : [...group, ...next.filter((id) => !group.includes(id))],
            only: members.length > 0,
          })
        }
        const enrollment = slot.enrollment ?? discipline.enrollment
        data.sessions.push({
          id: sessionId,
          centerId: center.id,
          roomId: room.id,
          disciplineId: discipline.id,
          title: slot.title ?? null,
          instructorId: personId(slot.instructor),
          assistantIds: slot.assistant ? [personId(slot.assistant)] : [],
          startsAt,
          endsAt: addMinutes(startsAt, slot.minutes),
          capacity: slot.capacity ?? room.reformers ?? room.capacity,
          level: slot.level,
          options: {
            enrollment,
            roleCapacity:
              slot.detail && programWeek
                ? { ...slot.detail.roleCapacity }
                : discipline.roleBalance
                  ? halves(slot.capacity ?? room.reformers ?? room.capacity)
                  : null,
            seatSelection: discipline.seatSelection,
            levelPrerequisite:
              slot.level === "advanced" ? "intermediate" : null,
          },
          seriesId,
          seriesEndsOn: null,
          // One term session two days ahead is closed; the target's classes are all open.
          sales:
            enrollment === "series" && offset === 2 && slot.booked === undefined
              ? "closed"
              : "open",
          status: cancelled ? "cancelled" : "scheduled",
          cancelReason: cancelled
            ? "Eğitmen rahatsızlığı nedeniyle iptal edildi."
            : null,
        })
      }
      // A term ends with its last session; the target's weekly classes run on (ADR-004).
      if (slot.endless !== true) {
        const own = data.sessions.filter((s) => s.seriesId === seriesId)
        const last = own.at(-1)
        for (const s of own)
          s.seriesEndsOn = last
            ? toCalendarDate(
                fromDate(new Date(last.startsAt), center.timeZone)
              ).toString()
            : null
      }
    })
    // One upcoming session is cancelled, with its reason.
    const upcoming = data.sessions.find(
      (s) =>
        s.centerId === center.id && s.startsAt > addMinutes(nowIso, 24 * 60)
    )
    if (upcoming && center.id === "ctr_pro_kadikoy") {
      upcoming.status = "cancelled"
      upcoming.cancelReason = "Eğitmen rahatsızlığı nedeniyle iptal edildi."
    }
  }

  function seedBookings() {
    const orgFeatures = new Map(
      data.organizations.map((o) => [
        o.id,
        new Set(data.plans.find((p) => p.id === o.planId)?.features ?? []),
      ])
    )
    const packagesByCenter = new Map<string, SoldPackage[]>()
    for (const pkg of data.packages) {
      const list = packagesByCenter.get(pkg.centerId) ?? []
      list.push(pkg)
      packagesByCenter.set(pkg.centerId, list)
    }
    const used = new Map<string, number>()
    // How many credits each limited package spends in the seed. Most keep some, so
    // members can still book; a few are used up.
    const budget = new Map(
      data.packages.map((pkg) => {
        const total = pkg.creditsTotal ?? Number.POSITIVE_INFINITY
        // A target member books at most the lessons the target says are spent.
        const named = namedPackages.get(pkg.id)
        if (named) return [pkg.id, named.creditsUsed ?? total] as const
        if (pkg.creditsTotal === null) return [pkg.id, total] as const
        const spends = rngFor(pkg.organizationId).datatype.boolean({
          probability: 0.12,
        })
          ? total
          : rngFor(pkg.organizationId).number.int({
              min: Math.floor(total / 4),
              max: total - 2,
            })
        return [pkg.id, spends] as const
      })
    )
    const makeups = new Map<string, number>()

    // Sessions the target counts go first, so the members' credits reach them;
    // private lessons before the classes, so their member's credit is kept for them.
    const sessions = [...data.sessions].toSorted(
      (a, b) =>
        order(a.id) - order(b.id) || a.startsAt.localeCompare(b.startsAt)
    )
    for (const session of sessions) {
      // Closed sessions take no bookings (ADR-021).
      if (session.sales === "closed") continue
      const center = centersById.get(session.centerId)
      if (!center) continue
      const rng = rngFor(center.organizationId)
      const isPast = session.endsAt <= nowIso
      const sessionDay = toCalendarDate(
        fromDate(new Date(session.startsAt), center.timeZone)
      ).toString()
      const planned = plannedFill.get(session.id)
      // The program's week of the target studio is filled past the center's own members:
      // a package valid at this center is used here too, after them (ADR-004, Business).
      const visiting =
        planned && (!planned.only || detailSessions.has(session.id))
          ? data.packages.filter(
              (pkg) =>
                pkg.organizationId === center.organizationId &&
                pkg.centerId !== center.id &&
                templatesById.get(pkg.templateId)?.centerIds.includes(center.id)
            )
          : []
      const eligible = [
        ...(packagesByCenter.get(center.id) ?? []),
        ...visiting,
      ].filter((pkg) => {
        const template = templatesById.get(pkg.templateId)
        if (!template?.disciplineIds.includes(session.disciplineId))
          return false
        if (pkg.status === "frozen") return false
        if (sessionDay < pkg.startsOn || sessionDay >= pkg.expiresOn)
          return false
        return (used.get(pkg.id) ?? 0) < (budget.get(pkg.id) ?? 0)
      })
      const daysAhead = (Date.parse(session.startsAt) - now.getTime()) / dayMs
      const fill = isPast
        ? rng.number.float({ min: 0.55, max: 1 })
        : rng.number.float({
            min: Math.max(0.2, 0.9 - daysAhead * 0.05),
            max: 1,
          })
      const target = Math.min(
        session.capacity,
        planned?.count ?? Math.round(session.capacity * fill)
      )
      // Packages made for one discipline go first, so mixed ones last for the rest.
      const breadth = (pkg: SoldPackage) =>
        templatesById.get(pkg.templateId)?.disciplineIds.length ?? 0
      const shuffled = rng.helpers.shuffle(eligible)
      // A counted session takes its named members first, then the rest in list order;
      // any other session takes its fixed group first.
      const group = fixedGroups.get(session.id) ?? []
      const rank = (pkg: SoldPackage) => {
        const at = (planned?.first ?? group).indexOf(pkg.personId)
        return at === -1 ? Number.POSITIVE_INFINITY : at
      }
      const chosen = (
        planned
          ? eligible
              .filter(
                (pkg) => !planned.only || rank(pkg) !== Number.POSITIVE_INFINITY
              )
              // One place per person, from the package that ends first.
              .filter(
                (pkg, i, all) =>
                  all.findIndex((p) => p.personId === pkg.personId) === i
              )
              .toSorted((a, b) => rank(a) - rank(b))
          : shuffled.toSorted(
              (a, b) => rank(a) - rank(b) || breadth(a) - breadth(b)
            )
      ).slice(0, target)
      // A member the target names books in their category while it has places.
      const roleLeft = {
        ...(session.options.roleCapacity ?? { leader: 0, follower: 0 }),
      }
      const roleFor = (memberId: string, index: number): DanceRole => {
        const named = roles.get(memberId)
        const role =
          named && roleLeft[named] > 0
            ? named
            : index % 2 === 0
              ? "leader"
              : "follower"
        roleLeft[role] -= 1
        return role
      }
      chosen.forEach((pkg, index) => {
        const template = templatesById.get(pkg.templateId)
        let status: BookingStatus = "booked"
        if (session.status === "cancelled") status = "cancelled"
        else if (isPast) {
          // Drawn either way, so the draws after it stay the same.
          const came = rng.datatype.boolean({ probability: 0.9 })
          // A session that ended in the last three hours waits for its attendance.
          const waiting =
            Date.parse(session.endsAt) > now.getTime() - 3 * 60 * 60_000
          status = waiting ? "booked" : came ? "attended" : "no_show"
          // The target's counted sessions keep every booking they show.
        } else if (
          rng.datatype.boolean({ probability: 0.04 }) &&
          planned === undefined &&
          // A fixed group's place is kept for its member (ADR-021).
          !group.includes(pkg.personId)
        )
          status = "cancelled"
        const makeupMax =
          template?.makeup.allowed === true ? template.makeup.max : 0
        const isMakeup =
          status !== "cancelled" &&
          (makeups.get(pkg.id) ?? 0) < makeupMax &&
          rng.datatype.boolean({ probability: 0.03 })
        if (status !== "cancelled")
          used.set(pkg.id, (used.get(pkg.id) ?? 0) + 1)
        if (isMakeup) makeups.set(pkg.id, (makeups.get(pkg.id) ?? 0) + 1)
        data.bookings.push({
          id: nextId("bkg"),
          sessionId: session.id,
          personId: pkg.personId,
          packageId: pkg.id,
          status,
          role: session.options.roleCapacity
            ? roleFor(pkg.personId, index)
            : null,
          seat: session.options.seatSelection ? `R${index + 1}` : null,
          isMakeup,
          priority:
            group.includes(pkg.personId) ||
            (session.options.enrollment === "series" &&
              template?.kind === "course"),
          attendanceTakenBy:
            status === "attended" || status === "no_show"
              ? (session.assistantIds[0] ?? session.instructorId)
              : null,
          createdAt: addMinutes(
            session.startsAt,
            -rng.number.int({ min: 60, max: 7 * 24 * 60 })
          ),
        })
      })

      const detail = detailSessions.get(session.id)
      if (detail) {
        seedDetail(session, center.timeZone, detail, eligible, visiting, chosen)
        continue
      }

      // A full upcoming session gets a short waiting list where the plan offers one.
      const full =
        chosen.length >= session.capacity &&
        !isPast &&
        session.status === "scheduled"
      if (full && orgFeatures.get(center.organizationId)?.has("waitlist")) {
        const waiting = eligible.filter((p) => !chosen.includes(p)).slice(0, 2)
        for (const pkg of waiting) {
          data.bookings.push({
            id: nextId("bkg"),
            sessionId: session.id,
            personId: pkg.personId,
            packageId: pkg.id,
            status: "waitlisted",
            role: null,
            seat: null,
            isMakeup: false,
            priority: false,
            attendanceTakenBy: null,
            createdAt: addMinutes(
              session.startsAt,
              -rng.number.int({ min: 60, max: 3 * 24 * 60 })
            ),
          })
        }
      }
    }

    // The attendance of a session that ended three hours ago was closed by its teacher.
    for (const session of data.sessions) {
      if (session.status !== "scheduled") continue
      if (Date.parse(session.endsAt) > now.getTime() - 3 * 60 * 60_000) continue
      data.attendances.push({
        sessionId: session.id,
        startedAt: session.startsAt,
        startedBy: null,
        closedAt: addMinutes(session.endsAt, 15),
        closedBy: "teacher",
        correction: null,
      })
    }

    for (const pkg of data.packages) {
      pkg.creditsUsed = used.get(pkg.id) ?? 0
      pkg.makeupsUsed = makeups.get(pkg.id) ?? 0
    }
  }

  /**
   * Seans detayı (target `seans`): the cancelled bookings, the waiting list and the
   * outcomes of its offers. Times are the target's, from the session's day.
   */
  function seedDetail(
    session: Session,
    timeZone: string,
    detail: DetailSeed,
    eligible: readonly SoldPackage[],
    visiting: readonly SoldPackage[],
    chosen: readonly SoldPackage[]
  ) {
    const day = toCalendarDate(fromDate(new Date(session.startsAt), timeZone))
    const at = (moment: TargetMoment) =>
      localTimeToUtc(day.add({ days: moment.dayOffset }), moment.time, timeZone)
    // A package that does not cover the day (it ran out) is not written on the booking.
    const packageOf = (memberId: string) =>
      eligible.find((p) => p.personId === memberId)
    const taken = new Set(chosen.map((p) => p.personId))
    // People the target names who are not members here: visitors stand in, in order.
    const standIns = visiting.filter((p) => !taken.has(p.personId))
    const push = (
      memberId: string,
      pkg: SoldPackage | undefined,
      status: BookingStatus,
      role: DanceRole,
      createdAt: string
    ) => {
      const id = nextId("bkg")
      data.bookings.push({
        id,
        sessionId: session.id,
        personId: memberId,
        packageId: pkg?.id ?? null,
        status,
        role,
        seat: null,
        isMakeup: false,
        priority: false,
        attendanceTakenBy: null,
        createdAt,
      })
      return id
    }
    for (const r of detail.roster.filter((x) => x.cancelled)) {
      push(
        r.person.id,
        packageOf(r.person.id),
        "cancelled",
        r.role,
        addMinutes(session.startsAt, -2 * 24 * 60)
      )
    }
    for (const w of detail.waitlist) {
      const who = w.person?.id ?? standIns.shift()?.personId
      if (who === undefined) continue
      const joinedAt = at(w.joined)
      if (w.outcome === "waiting") {
        push(who, packageOf(who), "waitlisted", w.role, joinedAt)
        continue
      }
      const resolvedAt = w.resolved ? at(w.resolved) : joinedAt
      // An accepted offer is the place the person holds now.
      const bookingId =
        w.outcome === "accepted"
          ? data.bookings.find(
              (b) =>
                b.sessionId === session.id &&
                b.personId === who &&
                b.status === "booked"
            )?.id
          : push(who, packageOf(who), "cancelled", w.role, joinedAt)
      if (bookingId === undefined) continue
      data.waitlistOutcomes.push({
        bookingId,
        outcome: w.outcome,
        joinedAt,
        resolvedAt,
      })
    }
  }

  function settlePackages() {
    for (const pkg of data.packages) {
      if (pkg.status === "frozen") continue
      if (pkg.creditsTotal !== null && pkg.creditsUsed >= pkg.creditsTotal) {
        pkg.status = "used_up"
      }
    }
  }
}

function toTemplate(org: OrganizationSeed, t: TemplateSeed): PackageTemplate {
  return {
    id: t.id,
    organizationId: org.id,
    version: 1,
    name: t.name,
    kind: t.kind,
    disciplineIds: t.disciplineIds,
    credits:
      t.credits === null
        ? { kind: "unlimited" }
        : { kind: "limited", count: t.credits },
    validityDays: t.validityDays,
    freezeDays: t.freezeDays,
    cancelHours: t.cancelHours,
    centerIds: t.centerIds,
    suggestedPrice: { amountMinor: t.price * 100, currency: t.currency },
    makeup:
      t.makeupMax > 0
        ? { allowed: true, max: t.makeupMax }
        : { allowed: false },
    status: "active",
  }
}

function personId(ref: PersonRef) {
  return typeof ref === "string" ? namedPeople[ref].id : ref.id
}

/** Members the target names; their records come with their center. */
function isNamedMember(id: string) {
  return organizationSeeds.some((o) =>
    o.centers.some((c) => c.namedMembers?.some((m) => m.person.id === id))
  )
}

function slug(text: string) {
  return text
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]/g, "")
}

/** The seed splits the places between the two roles; managers change them by hand. */
function halves(capacity: number) {
  return { leader: Math.ceil(capacity / 2), follower: Math.floor(capacity / 2) }
}

function daysFrom(from: CalendarDate, to: string) {
  return parseDate(to).compare(from)
}

/** ISO weekday of a calendar date, 1 = Monday … 7 = Sunday. */
function isoWeekday(date: CalendarDate): number {
  // en-GB starts the week on Monday, so the zero-based index maps directly.
  return getDayOfWeek(date, "en-GB") + 1
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never
