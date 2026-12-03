import { apiBasePath } from "@workspace/contracts/operation"
import {
  applicationClose,
  applicationRoute,
  applicationsList,
  assignmentRequestDecide,
  billingProfileSave,
  centerCreate,
  centerManagerAssign,
  centerRowsList,
  centerStatusSet,
  orgManagerInvite,
  organizationBillingGet,
  organizationClose,
  organizationOverviewGet,
  organizationProfileGet,
  organizationProfileSave,
  organizationReopen,
  organizationTeamGet,
  ownershipGet,
  ownershipTransferCancel,
  ownershipTransferStart,
  securitySettingsGet,
  securitySettingsSave,
  setupComplete,
  teamMemberRemove,
  type OrganizationInvoice,
  type TeamMember,
} from "@workspace/contracts/organization-admin"
import type { Binding, Person } from "@workspace/contracts/person"
import { http } from "msw"

import type { MockDb } from "../store"
import { organizationUsage } from "../usage"
import { accountEmail } from "../account"
import type { Lookups } from "./lookups"
import {
  ensureOrganizationRecords,
  type OrganizationAccess,
} from "./org-access"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

const dayMs = 86_400_000

function listOf<Item>(items: Item[]) {
  return { items, total: items.length }
}

function slugOf(text: string) {
  return text
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

const has = (items: readonly unknown[]) => items.length > 0

const fullName = (p: Person) => `${p.firstName} ${p.lastName}`

/** Team rows of an organization: org. roles first, then center managers. */
function teamOf(db: MockDb, organizationId: string): TeamMember[] {
  const owner = db.organizations.findFirst((q) =>
    q.where({ id: organizationId })
  )?.ownerPersonId
  const rows = db.bindings
    .findMany((q) => q.where({ organizationId }))
    .flatMap((b): TeamMember[] => {
      const role =
        b.scope === "organization"
          ? b.role
          : b.scope === "center" && b.role === "center_manager"
            ? "center_manager"
            : null
      if (role === null) return []
      const person = db.people.findFirst((q) => q.where({ id: b.personId }))
      if (!person) return []
      return [
        {
          bindingId: b.id,
          personId: person.id,
          name: fullName(person),
          email: accountEmail(person),
          role,
          centerId: b.scope === "center" ? b.centerId : null,
          status: b.status,
          selfAssigned:
            b.scope === "center" &&
            b.personId === owner &&
            b.id.startsWith("bnd_self"),
          since: b.createdAt,
        },
      ]
    })
  const order = { owner: 0, org_manager: 1, center_manager: 2 }
  return rows.toSorted(
    (a, b) =>
      order[a.role] - order[b.role] || a.name.localeCompare(b.name, "tr")
  )
}

/** Yönetim › Organizasyon › Organizasyon and Başvurular (T36–T38, T41). */
export function orgAdministrationHandlers(
  context: MockContext,
  lookups: Lookups,
  access: OrganizationAccess,
  write: WriteQueue,
  ids: Ids
) {
  const { db, now, scenario } = context
  const empty = () => scenario() === "empty"
  const organizationOf = (id: string) =>
    db.organizations.findFirst((q) => q.where({ id }))
  const centersOf = (organizationId: string) =>
    db.centers.findMany((q) => q.where({ organizationId }))
  const profileOf = (organizationId: string) =>
    db.profiles.findFirst((q) => q.where({ organizationId }))
  const ownershipOf = (organizationId: string) =>
    db.ownership.findFirst((q) => q.where({ organizationId }))

  const upcomingSessions = (organizationId: string) => {
    const centerIds = new Set(centersOf(organizationId).map((c) => c.id))
    const from = now().getTime()
    return db.sessions.findMany((q) =>
      q.where({
        centerId: (id) => centerIds.has(id),
        status: "scheduled",
        startsAt: (s) => Date.parse(s) >= from,
      })
    ).length
  }

  const overviewOf = (organizationId: string) => {
    const org = organizationOf(organizationId)
    if (!org) return undefined
    const profile = profileOf(organizationId)
    const usage = organizationUsage(db, organizationId)
    return {
      organizationId,
      name: org.name,
      planId: org.planId,
      status: org.status,
      trialEndsAt: org.trialEndsAt,
      setupCompleted: org.setupCompleted,
      steps: [
        {
          key: "profile" as const,
          done: Boolean(profile && profile.phone && profile.about),
        },
        { key: "center" as const, done: usage.centers > 0 },
        { key: "disciplines" as const, done: usage.disciplines > 0 },
        {
          key: "templates" as const,
          done: has(
            db.packageTemplates.findMany((q) =>
              q.where({ organizationId, status: "active" })
            )
          ),
        },
        {
          key: "documents" as const,
          done: db.documents
            .findMany((q) => q.where({ organizationId }))
            .some((d) => d.versions.length > 0),
        },
      ],
      activeCenters: usage.centers,
      activeMembers: usage.activeStudents,
      upcomingSessions: upcomingSessions(organizationId),
      openApplications: db.applications.findMany((q) =>
        q.where({ organizationId, status: "new" })
      ).length,
      pendingRequests: db.assignmentRequests.findMany((q) =>
        q.where({ organizationId, status: "pending" })
      ).length,
    }
  }

  const ownershipStateOf = (organizationId: string) => {
    const org = organizationOf(organizationId)
    const record = ownershipOf(organizationId)
    if (!org || !record) return undefined
    const owner = db.people.findFirst((q) => q.where({ id: org.ownerPersonId }))
    const centerIds = new Set(centersOf(organizationId).map((c) => c.id))
    const bindings = db.bindings.findMany((q) =>
      q.where({ organizationId, status: "active" })
    )
    const candidates = bindings
      .filter((b) => b.scope === "organization" && b.role === "org_manager")
      .flatMap((b) => {
        const p = db.people.findFirst((q) => q.where({ id: b.personId }))
        return p ? [{ personId: p.id, name: fullName(p) }] : []
      })
    return {
      organizationId,
      ownerName: owner ? fullName(owner) : org.name,
      transfer: record.transfer,
      closure: record.closure,
      preview: {
        activeMembers: bindings.filter((b) => b.scope === "member").length,
        upcomingSessions: db.sessions.findMany((q) =>
          q.where({
            centerId: (id) => centerIds.has(id),
            status: "scheduled",
            startsAt: (s) => Date.parse(s) >= now().getTime(),
          })
        ).length,
        openPackages: db.packages
          .findMany((q) => q.where({ organizationId }))
          .filter((p) => p.status === "active" || p.status === "frozen").length,
        openDebts: db.debts.findMany((q) =>
          q.where({ organizationId, status: "open" })
        ).length,
      },
      candidates,
    }
  }

  const invoicesOf = (organizationId: string): OrganizationInvoice[] => {
    const sub = db.subscriptions.findFirst((q) => q.where({ organizationId }))
    if (!sub || sub.status === "trialing") return []
    const months = sub.cycle === "yearly" ? 12 : 1
    const started = Date.parse(sub.startedAt)
    const out: OrganizationInvoice[] = []
    let end = Date.parse(sub.periodEndsAt)
    for (let n = 0; out.length < 6; n++) {
      const start = new Date(end)
      start.setUTCMonth(start.getUTCMonth() - months)
      if (start.getTime() < started - dayMs) break
      // The current period is open only when the renewal is late.
      const current = n === 0
      if (!current || sub.status === "past_due") {
        out.push({
          id: `inv_${organizationId}_${String(n)}`,
          number: `ST-${new Date(start).getUTCFullYear()}-${String(
            1000 + n
          )}-${organizationId.slice(4, 7).toUpperCase()}`,
          periodStart: start.toISOString().slice(0, 10),
          periodEnd: new Date(end - dayMs).toISOString().slice(0, 10),
          total: sub.price,
          status: current ? "open" : "paid",
          issuedAt: start.toISOString(),
        })
      }
      end = start.getTime()
    }
    return out
  }

  return [
    // Organizations the platform opened during the session get their records here.
    http.all(`*${apiBasePath}/*`, async ({ request }) => {
      if (request.method !== "POST") return undefined
      try {
        const body: unknown = await request.clone().json()
        if (
          typeof body === "object" &&
          body !== null &&
          "organizationId" in body &&
          typeof body.organizationId === "string"
        ) {
          await ensureOrganizationRecords(context, body.organizationId)
        }
      } catch {
        // Not JSON: the operation itself answers.
      }
      return undefined
    }),

    // --- Overview and setup --------------------------------------------------
    handle(organizationOverviewGet, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      return overviewOf(organizationId) ?? problem("not_found")
    }),

    handle(setupComplete, ({ organizationId }) =>
      write(async () => {
        const actor = access.writer(organizationId, "owner")
        if (actor instanceof Response) return actor
        await db.organizations.update((q) => q.where({ id: organizationId }), {
          data(draft) {
            draft.setupCompleted = true
          },
        })
        return overviewOf(organizationId) ?? problem("not_found")
      })
    ),

    // --- Profile and brand ---------------------------------------------------
    handle(organizationProfileGet, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      return profileOf(organizationId) ?? problem("not_found")
    }),

    handle(organizationProfileSave, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId)
        if (actor instanceof Response) return actor
        const current = profileOf(input.organizationId)
        if (!current) return problem("not_found")
        const slug = input.publicPage.slug
        const taken =
          db.profiles
            .findMany((q) =>
              q.where({ organizationId: (id) => id !== input.organizationId })
            )
            .some((p) => p.publicPage.slug === slug) ||
          db.organizations
            .findMany((q) =>
              q.where({ id: (id) => id !== input.organizationId })
            )
            .some((o) => o.slug === slug)
        if (taken) return refuse("slug_taken")
        const plan = lookups.planOf(input.organizationId)
        const consentChanged =
          input.publicPage.consentText !== current.publicPage.consentText
        const saved = await db.profiles.update(
          (q) => q.where({ organizationId: input.organizationId }),
          {
            data(draft) {
              Object.assign(draft, input)
              draft.publicPage = {
                ...input.publicPage,
                showEvents:
                  input.publicPage.showEvents &&
                  (plan?.features.includes("events") ?? false),
                consentVersion:
                  current.publicPage.consentVersion + (consentChanged ? 1 : 0),
              }
              draft.updatedAt = now().toISOString()
              draft.updatedByName = actor.name
            },
          }
        )
        return saved ?? problem("internal")
      })
    ),

    // --- Centers ---------------------------------------------------------------
    handle(centerRowsList, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      if (empty()) return listOf([])
      const bindings = db.bindings.findMany((q) =>
        q.where({ organizationId, status: "active" })
      )
      return listOf(
        centersOf(organizationId)
          .toSorted(
            (a, b) =>
              a.status.localeCompare(b.status) ||
              a.name.localeCompare(b.name, "tr")
          )
          .map((c) => {
            const manager = bindings.find(
              (b) =>
                b.scope === "center" &&
                b.centerId === c.id &&
                b.role === "center_manager"
            )
            const person = manager
              ? db.people.findFirst((q) => q.where({ id: manager.personId }))
              : undefined
            return Object.assign({}, c, {
              rooms: db.rooms.findMany((q) =>
                q.where({ centerId: c.id, status: "active" })
              ).length,
              activeMembers: bindings.filter(
                (b) => b.scope === "member" && b.homeCenterId === c.id
              ).length,
              managerName: person ? fullName(person) : null,
            })
          })
      )
    }),

    handle(centerCreate, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId)
        if (actor instanceof Response) return actor
        const limit = lookups.planOf(input.organizationId)?.limits.centers
        const used = organizationUsage(db, input.organizationId).centers
        if (limit?.kind === "limited" && used >= limit.max)
          return refuse("plan_limit")
        const centers = centersOf(input.organizationId)
        if (
          centers.some(
            (c) =>
              c.name.toLocaleLowerCase("tr") ===
              input.name.toLocaleLowerCase("tr")
          )
        )
          return refuse("name_taken")
        let slug = slugOf(input.name) || "merkez"
        for (let n = 2; centers.some((c) => c.slug === slug); n++)
          slug = `${slugOf(input.name)}-${String(n)}`
        return db.centers.create({
          id: ids("ctr"),
          organizationId: input.organizationId,
          slug,
          name: input.name,
          city: input.city,
          timeZone: input.timeZone,
          currency: input.currency,
          status: "active",
        })
      })
    ),

    handle(centerStatusSet, ({ id, status }) =>
      write(async () => {
        const center = db.centers.findFirst((q) => q.where({ id }))
        if (!center) return problem("not_found")
        const actor = access.writer(center.organizationId)
        if (actor instanceof Response) return actor
        if (center.status === status) return center
        if (status === "active") {
          const limit = lookups.planOf(center.organizationId)?.limits.centers
          const used = organizationUsage(db, center.organizationId).centers
          if (limit?.kind === "limited" && used >= limit.max)
            return refuse("plan_limit")
        } else if (
          centersOf(center.organizationId).filter((c) => c.status === "active")
            .length === 1
        ) {
          // The last active center keeps the organization running.
          return refuse("in_use")
        }
        const saved = await db.centers.update((q) => q.where({ id }), {
          data(draft) {
            draft.status = status
          },
        })
        return saved ?? problem("internal")
      })
    ),

    // --- Team ------------------------------------------------------------------
    handle(organizationTeamGet, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      return {
        members: teamOf(db, organizationId),
        requests: db.assignmentRequests.findMany(
          (q) => q.where({ organizationId }),
          { orderBy: { requestedAt: "desc" } }
        ),
      }
    }),

    handle(orgManagerInvite, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId, "owner")
        if (actor instanceof Response) return actor
        const address = input.email.toLowerCase()
        const createdAt = now().toISOString()
        const existing = db.people.findFirst((q) =>
          q.where({ email: (e) => e?.toLowerCase() === address })
        )
        if (
          existing &&
          db.bindings
            .findMany((q) =>
              q.where({
                personId: existing.id,
                organizationId: input.organizationId,
              })
            )
            .some((b) => b.scope === "organization")
        )
          return refuse("already_assigned")
        const person: Person = existing ?? {
          id: ids("per"),
          firstName: input.firstName,
          lastName: input.lastName,
          email: address,
          phone: null,
          locale: "tr",
          accountStatus: "invited",
          createdAt,
        }
        if (!existing) await db.people.create(person)
        const binding: Binding = {
          id: ids("bnd"),
          personId: person.id,
          status: "invited",
          createdAt,
          scope: "organization",
          organizationId: input.organizationId,
          role: "org_manager",
        }
        await db.bindings.create(binding)
        const row = teamOf(db, input.organizationId).find(
          (m) => m.bindingId === binding.id
        )
        return row ?? problem("internal")
      })
    ),

    handle(centerManagerAssign, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId)
        if (actor instanceof Response) return actor
        const center = db.centers.findFirst((q) =>
          q.where({ id: input.centerId, organizationId: input.organizationId })
        )
        if (!center) return problem("not_found")
        if (center.status !== "active") return refuse("center_archived")
        const self = input.personId === actor.person.id
        if (actor.role !== "owner" && !self) return problem("forbidden")
        const managerNow = db.bindings
          .findMany((q) => q.where({ centerId: center.id }))
          .find((b) => b.scope === "center" && b.role === "center_manager")
        if (managerNow?.personId === input.personId)
          return refuse("already_assigned")

        // An org. manager cannot appoint themselves: the owner decides (ADR-003).
        if (actor.role === "org_manager") {
          const open = db.assignmentRequests.findFirst((q) =>
            q.where({
              personId: actor.person.id,
              centerId: center.id,
              status: "pending",
            })
          )
          if (open) return refuse("already_requested")
          const request = await db.assignmentRequests.create({
            id: ids("asg"),
            organizationId: input.organizationId,
            personId: actor.person.id,
            personName: actor.name,
            centerId: center.id,
            note: input.note,
            status: "pending",
            requestedAt: now().toISOString(),
            decidedAt: null,
          })
          return { outcome: "requested" as const, request }
        }

        const person = db.people.findFirst((q) =>
          q.where({ id: input.personId })
        )
        if (!person) return problem("not_found")
        const bindingId = await appoint(
          input.organizationId,
          center.id,
          person.id,
          input.previous,
          self
        )
        const member = teamOf(db, input.organizationId).find(
          (m) => m.bindingId === bindingId
        )
        return member
          ? { outcome: "assigned" as const, member }
          : problem("internal")
      })
    ),

    handle(teamMemberRemove, ({ bindingId }) =>
      write(async () => {
        const binding = db.bindings.findFirst((q) => q.where({ id: bindingId }))
        if (!binding || !("organizationId" in binding))
          return problem("not_found")
        const actor = access.writer(binding.organizationId, "owner")
        if (actor instanceof Response) return actor
        if (binding.scope === "organization" && binding.role === "owner")
          return refuse("is_owner")
        db.bindings.delete((q) => q.where({ id: bindingId }))
        return { bindingId }
      })
    ),

    handle(assignmentRequestDecide, ({ id, decision }) =>
      write(async () => {
        const request = db.assignmentRequests.findFirst((q) => q.where({ id }))
        if (!request) return problem("not_found")
        const actor = access.writer(request.organizationId, "owner")
        if (actor instanceof Response) return actor
        if (request.status !== "pending") return refuse("request_decided")
        if (decision === "approved") {
          const center = db.centers.findFirst((q) =>
            q.where({ id: request.centerId })
          )
          if (center?.status !== "active") return refuse("center_archived")
          await appoint(
            request.organizationId,
            request.centerId,
            request.personId,
            "staff",
            false
          )
        }
        const saved = await db.assignmentRequests.update(
          (q) => q.where({ id }),
          {
            data(draft) {
              draft.status = decision
              draft.decidedAt = now().toISOString()
            },
          }
        )
        return saved ?? problem("internal")
      })
    ),

    // --- Security (owner only) ---------------------------------------------------
    handle(securitySettingsGet, ({ organizationId }) => {
      const actor = access.reader(organizationId)
      if (actor instanceof Response) return actor
      if (actor.role !== "owner") return problem("forbidden")
      return (
        db.securitySettings.findFirst((q) => q.where({ organizationId })) ??
        problem("not_found")
      )
    }),

    handle(securitySettingsSave, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId, "owner")
        if (actor instanceof Response) return actor
        const saved = await db.securitySettings.update(
          (q) => q.where({ organizationId: input.organizationId }),
          {
            data(draft) {
              Object.assign(draft, input)
              draft.updatedAt = now().toISOString()
              draft.updatedByName = actor.name
            },
          }
        )
        return saved ?? problem("not_found")
      })
    ),

    // --- Subscription and invoices -------------------------------------------------
    handle(organizationBillingGet, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      const sub = db.subscriptions.findFirst((q) => q.where({ organizationId }))
      const profile = db.billingProfiles.findFirst((q) =>
        q.where({ organizationId })
      )
      if (!sub || !profile) return problem("not_found")
      return {
        profile,
        cycle: sub.cycle,
        price: sub.price,
        status: sub.status,
        periodEndsAt: sub.periodEndsAt,
        invoices: empty() ? [] : invoicesOf(organizationId),
      }
    }),

    handle(billingProfileSave, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId, "owner")
        if (actor instanceof Response) return actor
        const saved = await db.billingProfiles.update(
          (q) => q.where({ organizationId: input.organizationId }),
          {
            data(draft) {
              Object.assign(draft, input)
            },
          }
        )
        return saved ?? problem("not_found")
      })
    ),

    // --- Ownership and closing (owner only) ------------------------------------------
    handle(ownershipGet, ({ organizationId }) => {
      const actor = access.reader(organizationId)
      if (actor instanceof Response) return actor
      if (actor.role !== "owner") return problem("forbidden")
      return ownershipStateOf(organizationId) ?? problem("not_found")
    }),

    handle(ownershipTransferStart, ({ organizationId, toPersonId }) =>
      write(async () => {
        const actor = access.writer(organizationId, "owner")
        if (actor instanceof Response) return actor
        const state = ownershipStateOf(organizationId)
        if (!state) return problem("not_found")
        if (state.transfer) return refuse("transfer_pending")
        if (state.closure) return refuse("already_closing")
        const to = state.candidates.find((c) => c.personId === toPersonId)
        if (!to) return problem("invalid")
        await db.ownership.update((q) => q.where({ organizationId }), {
          data(draft) {
            draft.transfer = {
              id: ids("own"),
              organizationId,
              toPersonId,
              toName: to.name,
              status: "awaiting_acceptance",
              startedAt: now().toISOString(),
            }
          },
        })
        return ownershipStateOf(organizationId) ?? problem("internal")
      })
    ),

    handle(ownershipTransferCancel, ({ organizationId }) =>
      write(async () => {
        const actor = access.writer(organizationId, "owner")
        if (actor instanceof Response) return actor
        if (!ownershipOf(organizationId)?.transfer) return refuse("no_transfer")
        await db.ownership.update((q) => q.where({ organizationId }), {
          data(draft) {
            draft.transfer = null
          },
        })
        return ownershipStateOf(organizationId) ?? problem("internal")
      })
    ),

    handle(organizationClose, ({ organizationId, confirmName, reason }) =>
      write(async () => {
        const actor = access.writer(organizationId, "owner")
        if (actor instanceof Response) return actor
        const org = organizationOf(organizationId)
        const record = ownershipOf(organizationId)
        if (!org || !record) return problem("not_found")
        if (record.closure) return refuse("already_closing")
        if (record.transfer) return refuse("transfer_pending")
        if (confirmName.trim() !== org.name) return refuse("name_mismatch")
        const sub = db.subscriptions.findFirst((q) =>
          q.where({ organizationId })
        )
        const ends = sub ? Date.parse(sub.periodEndsAt) : now().getTime()
        await db.ownership.update((q) => q.where({ organizationId }), {
          data(draft) {
            draft.closure = {
              effectiveOn: new Date(Math.max(ends, now().getTime()))
                .toISOString()
                .slice(0, 10),
              requestedAt: now().toISOString(),
              reason,
            }
          },
        })
        return ownershipStateOf(organizationId) ?? problem("internal")
      })
    ),

    handle(organizationReopen, ({ organizationId }) =>
      write(async () => {
        const actor = access.writer(organizationId, "owner")
        if (actor instanceof Response) return actor
        if (!ownershipOf(organizationId)?.closure) return refuse("not_closing")
        await db.ownership.update((q) => q.where({ organizationId }), {
          data(draft) {
            draft.closure = null
          },
        })
        return ownershipStateOf(organizationId) ?? problem("internal")
      })
    ),

    // --- Applications ------------------------------------------------------------
    handle(applicationsList, ({ organizationId, status }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      if (empty()) return listOf([])
      return listOf(
        db.applications.findMany(
          (q) =>
            q.where(
              status === undefined
                ? { organizationId }
                : { organizationId, status }
            ),
          { orderBy: { receivedAt: "desc" } }
        )
      )
    }),

    handle(applicationRoute, ({ id, centerId }) =>
      write(async () => {
        const current = db.applications.findFirst((q) => q.where({ id }))
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        if (current.status !== "new") return refuse("already_handled")
        const center = db.centers.findFirst((q) =>
          q.where({ id: centerId, organizationId: current.organizationId })
        )
        if (!center) return problem("not_found")
        if (center.status !== "active") return refuse("center_archived")
        const saved = await db.applications.update((q) => q.where({ id }), {
          data(draft) {
            draft.status = "routed"
            draft.centerId = centerId
            draft.routing = "manual"
            draft.handledAt = now().toISOString()
            draft.handledByName = actor.name
          },
        })
        return saved ?? problem("internal")
      })
    ),

    handle(applicationClose, ({ id, reason }) =>
      write(async () => {
        const current = db.applications.findFirst((q) => q.where({ id }))
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        if (current.status !== "new") return refuse("already_handled")
        const saved = await db.applications.update((q) => q.where({ id }), {
          data(draft) {
            draft.status = "closed"
            draft.closeReason = reason
            draft.handledAt = now().toISOString()
            draft.handledByName = actor.name
          },
        })
        return saved ?? problem("internal")
      })
    ),
  ]

  /**
   * Gives a center its manager. The one replaced stays as staff with every
   * module, or leaves the center (handover preview in the screen).
   */
  async function appoint(
    organizationId: string,
    centerId: string,
    personId: string,
    previous: "staff" | "remove",
    self: boolean
  ) {
    const managerNow = db.bindings
      .findMany((q) => q.where({ centerId }))
      .find((b) => b.scope === "center" && b.role === "center_manager")
    if (managerNow) {
      if (previous === "remove") {
        db.bindings.delete((q) => q.where({ id: managerNow.id }))
      } else {
        await db.bindings.update((q) => q.where({ id: managerNow.id }), {
          data(draft) {
            if (draft.scope === "center") {
              draft.role = "staff"
              draft.modules = ["program", "people", "sales", "centers"]
            }
          },
        })
      }
    }
    // Someone already on the staff of this center moves up.
    const staff = db.bindings
      .findMany((q) => q.where({ centerId, personId }))
      .find((b) => b.scope === "center")
    if (staff) db.bindings.delete((q) => q.where({ id: staff.id }))
    const id = self ? ids("bnd_self") : ids("bnd")
    await db.bindings.create({
      id,
      personId,
      status: "active",
      createdAt: now().toISOString(),
      scope: "center",
      organizationId,
      centerId,
      role: "center_manager",
      modules: [],
    })
    return id
  }
}
