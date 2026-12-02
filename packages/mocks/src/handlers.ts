import { packageTemplatesList } from "@workspace/contracts/commerce"
import { apiBasePath, type Operation } from "@workspace/contracts/operation"
import {
  centersList,
  disciplinesList,
  organizationsList,
  roomsList,
} from "@workspace/contracts/organization"
import {
  leadsList,
  peopleList,
  sampleUsersList,
  sessionCurrent,
  signInAs,
  type Binding,
} from "@workspace/contracts/person"
import { capabilitiesGet, plansList } from "@workspace/contracts/plan"
import {
  planReleasesList,
  setupRequestsList,
  platformAuditList,
  supportSessionsList,
  supportTicketsList,
  subscriptionsList,
  tenantsList,
} from "@workspace/contracts/platform"
import {
  bookingsList,
  eventsList,
  instructorSchedulesList,
  sessionsList,
} from "@workspace/contracts/schedule"
import { systemHealth } from "@workspace/contracts/system"
import { delay, http, type RequestHandler } from "msw"
import { z } from "zod"

import { authHandlers } from "./handlers/auth"
import { bookingHandlers } from "./handlers/bookings"
import { financeHandlers } from "./handlers/finance"
import { eventHandlers } from "./handlers/events"
import { privateRequestHandlers } from "./handlers/private-requests"
import { deskHandlers } from "./handlers/desk"
import { createLookups } from "./handlers/lookups"
import { peopleHandlers } from "./handlers/people"
import { listTenants, platformHandlers } from "./handlers/platform"
import {
  runningSupportOf,
  targetOrganizations,
  supportBindingOf,
  supportHandlers,
  writesTenant,
} from "./handlers/support"
import {
  createIds,
  createWriteQueue,
  handle,
  problem,
  refuse,
  respond,
  type MockContext,
} from "./handlers/respond"
import { sessionHandlers } from "./handlers/sessions"
import {
  createSessionPeople,
  sessionDeskHandlers,
} from "./handlers/session-desk"
import {
  subscriptionHandlers,
  subscriptionRowOf,
} from "./handlers/subscriptions"
import { teamHandlers } from "./handlers/team"
import { announcementHandlers } from "./handlers/announcements"
import { settingsHandlers } from "./handlers/settings"
import { createOrganizationAccess } from "./handlers/org-access"
import { orgAdministrationHandlers } from "./handlers/org-administration"
import { orgDefinitionHandlers } from "./handlers/org-definitions"
import { orgPackageHandlers } from "./handlers/org-packages"
import { oversightHandlers } from "./handlers/oversight"
import { slowDelayMs } from "./scenario"
import { people as namedPeople, sampleUsers } from "./seed/catalog"
import { countPlaces, isActive } from "./rules/booking"
import { organizationUsage } from "./usage"

/** The shell needs these to draw itself, so scenarios never touch them. */
const scenarioExempt = new Set(
  [sessionCurrent, sampleUsersList, signInAs, capabilitiesGet].map(
    (op) => op.name
  )
)

const paging = z.object({ page: z.number(), pageSize: z.number() })

function touchesCenter(b: Binding, centerId: string) {
  return (
    (b.scope === "member" && b.homeCenterId === centerId) ||
    ((b.scope === "center" || b.scope === "instructor") &&
      b.centerId === centerId)
  )
}

export function createHandlers(context: MockContext): RequestHandler[] {
  const { db, scenario, auth } = context
  const lookups = createLookups(db)
  const sessionPeople = createSessionPeople(context, lookups)
  const write = createWriteQueue()
  const ids = createIds()

  /** A list operation: the `empty` scenario empties it; paged inputs are paged. */
  function list<Request extends z.ZodType>(
    op: Operation<Request>,
    items: (input: z.output<Request>) => readonly unknown[]
  ) {
    return respond(op, (input) => {
      const all = scenario() === "empty" ? [] : items(input)
      const page = paging.safeParse(input)
      const slice = page.success
        ? all.slice(
            (page.data.page - 1) * page.data.pageSize,
            page.data.page * page.data.pageSize
          )
        : all
      return { items: slice, total: all.length }
    })
  }

  const currentSession = () => {
    const personId = auth.get()
    if (personId === null) return null
    const person = db.people.findFirst((q) => q.where({ id: personId }))
    if (!person) return null
    const support = runningSupportOf(db, personId, context.now())
    const bindings = db.bindings.findMany((q) =>
      q.where({ personId, status: "active" })
    )
    return {
      person,
      // A running support session opens the tenant's Yönetim shell (ADR-001).
      bindings: support
        ? [...bindings, supportBindingOf(support, personId)]
        : bindings,
      platformVerified: auth.platformVerified(),
    }
  }

  const bindingsOf = (organizationId: string) =>
    db.bindings.findMany((q) => q.where({ organizationId }))

  return [
    // Scenario switch (ADR-007): runs first and falls through when there is nothing to do.
    http.all(`*${apiBasePath}/*`, async ({ request }) => {
      const name = new URL(request.url).pathname.split("/").at(-1) ?? ""
      if (scenarioExempt.has(name)) return undefined
      switch (scenario()) {
        case "slow":
          await delay(slowDelayMs)
          return undefined
        case "error":
          return problem("internal")
        case "forbidden":
          return problem("forbidden")
        default:
          return undefined
      }
    }),

    // A read-only support session refuses every change to that tenant (ADR-001);
    // the person's own organizations and Ben stay as they are.
    http.all(`*${apiBasePath}/*`, async ({ request }) => {
      const name = new URL(request.url).pathname.split("/").at(-1) ?? ""
      const personId = auth.get()
      if (personId === null || !writesTenant(name)) return undefined
      const support = runningSupportOf(db, personId, context.now())
      if (support?.access !== "read") return undefined
      let body: unknown = null
      try {
        body = await request.clone().json()
      } catch {
        return undefined
      }
      return targetOrganizations(db, body).has(support.organizationId)
        ? refuse("support_read_only")
        : undefined
    }),

    handle(systemHealth, () => ({ status: "ok" as const })),

    handle(sessionCurrent, () => currentSession()),
    handle(sampleUsersList, () => ({
      items: sampleUsers.map(({ person, label }) => {
        const named = typeof person === "string" ? namedPeople[person] : person
        return {
          personId: named.id,
          label,
          name: `${named.firstName} ${named.lastName}`,
        }
      }),
    })),
    handle(signInAs, ({ personId }) => {
      const exists = db.people.findFirst((q) =>
        q.where({ id: personId, accountStatus: "active" })
      )
      if (!exists) return problem("not_found")
      auth.set(personId)
      return currentSession() ?? problem("internal")
    }),

    list(plansList, () => db.plans.all()),
    handle(capabilitiesGet, ({ organizationId }) => {
      const org = db.organizations.findFirst((q) =>
        q.where({ id: organizationId })
      )
      if (!org) return problem("not_found")
      const plan = db.plans.findFirst((q) =>
        q.where({ id: org.planId, version: org.planVersion })
      )
      if (!plan) return problem("internal", "Plan version missing")
      return {
        organizationId,
        plan,
        usage: organizationUsage(db, organizationId),
      }
    }),

    list(organizationsList, () =>
      db.organizations.findMany(undefined, { orderBy: { name: "asc" } })
    ),
    list(tenantsList, (input) => listTenants(context, lookups, input)),
    list(planReleasesList, () =>
      db.planReleases.findMany(undefined, {
        orderBy: { publishedAt: "desc" },
      })
    ),
    list(supportTicketsList, ({ status }) =>
      db.supportTickets.findMany(
        (q) => q.where(status === undefined ? {} : { status }),
        { orderBy: { openedAt: "desc" } }
      )
    ),
    list(platformAuditList, ({ action }) =>
      db.platformAudit.findMany(
        (q) => q.where(action === undefined ? {} : { action }),
        { orderBy: { at: "desc" } }
      )
    ),
    list(supportSessionsList, () =>
      db.supportSessions.findMany(undefined, {
        orderBy: { startedAt: "desc" },
      })
    ),
    list(setupRequestsList, () =>
      db.setupRequests.findMany(undefined, {
        orderBy: { requestedAt: "asc" },
      })
    ),
    list(subscriptionsList, ({ status }) =>
      db.subscriptions
        .findMany((q) => q.where(status === undefined ? {} : { status }), {
          orderBy: { periodEndsAt: "asc" },
        })
        .flatMap((s) => subscriptionRowOf(db, s) ?? [])
    ),
    list(centersList, ({ organizationId }) =>
      db.centers.findMany((q) => q.where({ organizationId }))
    ),
    list(roomsList, ({ centerId }) =>
      db.rooms.findMany((q) => q.where({ centerId }))
    ),
    list(disciplinesList, ({ organizationId }) =>
      db.disciplines.findMany((q) => q.where({ organizationId }))
    ),

    list(peopleList, (input) => {
      const { organizationId, centerId, scope, query, accountStatus } = input
      const matching = new Set(
        bindingsOf(organizationId)
          .filter((b) => scope === undefined || b.scope === scope)
          .filter((b) => centerId === undefined || touchesCenter(b, centerId))
          .map((b) => b.personId)
      )
      const needle = query?.trim().toLocaleLowerCase("tr") ?? ""
      return db.people
        .findMany((q) => q.where({ id: (id) => matching.has(id) }), {
          orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        })
        .filter(
          (p) =>
            accountStatus === undefined || p.accountStatus === accountStatus
        )
        .filter((p) =>
          `${p.firstName} ${p.lastName} ${p.email}`
            .toLocaleLowerCase("tr")
            .includes(needle)
        )
    }),
    list(leadsList, ({ organizationId, centerId }) =>
      db.leads.findMany((q) =>
        q.where(
          centerId === undefined
            ? { organizationId }
            : { organizationId, centerId }
        )
      )
    ),

    list(sessionsList, ({ centerId, instructorId, personId, from, to }) => {
      const booked =
        personId === undefined
          ? null
          : new Set(
              db.bookings
                .findMany((q) => q.where({ personId }))
                .filter(isActive)
                .map((b) => b.sessionId)
            )
      // Compared as instants: bounds may be written with another precision (`…:00Z`).
      const fromTime = Date.parse(from)
      const toTime = Date.parse(to)
      return db.sessions
        .findMany(
          (q) =>
            q.where({
              startsAt: (startsAt) => {
                const time = Date.parse(startsAt)
                return time >= fromTime && time < toTime
              },
            }),
          { orderBy: { startsAt: "asc" } }
        )
        .filter((s) => centerId === undefined || s.centerId === centerId)
        .filter(
          (s) =>
            instructorId === undefined ||
            s.instructorId === instructorId ||
            s.assistantIds.includes(instructorId)
        )
        .filter(
          (s) =>
            booked === null ||
            booked.has(s.id) ||
            s.instructorId === personId ||
            s.assistantIds.includes(personId ?? "")
        )
        .map((s) => {
          const bookings = lookups.bookingsOfSession(s.id)
          const counts = countPlaces(bookings)
          const started = Date.parse(s.startsAt) <= context.now().getTime()
          const sole =
            s.capacity === 1 ? bookings.find(isActive)?.personId : undefined
          const attendee =
            sole === undefined
              ? null
              : db.people.findFirst((q) => q.where({ id: sole }))
          return Object.assign({}, s, {
            attendeeName: attendee
              ? `${attendee.firstName} ${attendee.lastName}`
              : null,
            booked: counts.booked,
            waitlisted: counts.waitlisted,
            unmarked:
              started && s.status === "scheduled"
                ? bookings.filter((b) => b.status === "booked").length
                : 0,
          })
        })
    }),
    list(eventsList, ({ centerId, from, to }) =>
      db.events
        .findMany((q) => q.where({ centerId }), {
          orderBy: { startsAt: "asc" },
        })
        .filter(
          (e) =>
            Date.parse(e.startsAt) < Date.parse(to) &&
            Date.parse(e.endsAt) > Date.parse(from)
        )
    ),

    list(instructorSchedulesList, ({ centerId }) =>
      db.instructorSchedules.findMany((q) => q.where({ centerId }))
    ),

    list(bookingsList, ({ sessionId, personId }) =>
      db.bookings.findMany((q) =>
        q.where({
          ...(sessionId === undefined ? {} : { sessionId }),
          ...(personId === undefined ? {} : { personId }),
        })
      )
    ),

    list(packageTemplatesList, ({ organizationId }) =>
      db.packageTemplates.findMany((q) => q.where({ organizationId }))
    ),
    ...authHandlers(context, ids, currentSession),
    ...sessionHandlers(context, lookups, write, ids, sessionPeople),
    ...bookingHandlers(context, lookups, write, ids, sessionPeople),
    ...sessionDeskHandlers(context, lookups, write, sessionPeople),
    ...peopleHandlers(context, lookups, write, ids),
    ...deskHandlers(context, lookups, write, list),
    ...privateRequestHandlers(context, lookups, write, ids, list),
    ...eventHandlers(context, lookups, write, ids, list),
    ...financeHandlers(context, lookups, write, ids),
    ...platformHandlers(context, lookups, write, ids),
    ...subscriptionHandlers(context, write, ids),
    ...supportHandlers(context, write, ids),
    ...teamHandlers(context, write, ids),
    ...announcementHandlers(context, write, ids),
    ...settingsHandlers(context, write, ids),
    ...orgAdministrationHandlers(
      context,
      lookups,
      createOrganizationAccess(context),
      write,
      ids
    ),
    ...orgDefinitionHandlers(
      context,
      lookups,
      createOrganizationAccess(context),
      write,
      ids
    ),
    ...orgPackageHandlers(
      context,
      lookups,
      createOrganizationAccess(context),
      write,
      ids
    ),
    ...oversightHandlers(context, lookups, createOrganizationAccess(context)),
  ]
}
