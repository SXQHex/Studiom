import type { Money } from "@workspace/contracts/primitives"
import {
  auditList,
  exceptionRowsList,
  financeOverviewGet,
  reportGet,
  type ActingRole,
  type Report,
  type ReportTier,
} from "@workspace/contracts/oversight"
import type { Session } from "@workspace/contracts/schedule"

import type { Lookups } from "./lookups"
import type { OrganizationAccess } from "./org-access"
import { localToday } from "../seed/clock"
import { handle, problem, type MockContext } from "./respond"

const dayMs = 86_400_000

/** Sums kept apart per currency: a Berlin center sells in euros. */
function sumOf(values: readonly Money[]): Money[] {
  const sums = new Map<Money["currency"], number>()
  for (const v of values)
    sums.set(v.currency, (sums.get(v.currency) ?? 0) + v.amountMinor)
  return [...sums.entries()]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([currency, amountMinor]) => ({ amountMinor, currency }))
}

const ratio = (part: number, whole: number) =>
  whole === 0 ? 0 : Math.min(1, part / whole)

/** Monday of the UTC week an instant falls in, as YYYY-MM-DD. */
function weekStartOf(time: number) {
  const day = new Date(time)
  const offset = (day.getUTCDay() + 6) % 7
  return new Date(time - offset * dayMs).toISOString().slice(0, 10)
}

const inCenter =
  (centerId: string | undefined) => (record: { centerId: string | null }) =>
    centerId === undefined || record.centerId === centerId

/**
 * Gözetim and the center's Raporlar and Denetim (T33, T35). The records are
 * ready sample data (ADR-024); these handlers only read and filter them.
 */
export function oversightHandlers(
  context: MockContext,
  lookups: Lookups,
  access: OrganizationAccess
) {
  const { db, now, auth, scenario } = context
  const empty = () => scenario() === "empty"

  const personName = (id: string) => {
    const p = db.people.findFirst((q) => q.where({ id }))
    return p ? `${p.firstName} ${p.lastName}` : ""
  }
  const centerName = (id: string) => lookups.centerOf(id)?.name ?? ""

  /** The role and the scope a binding acted with; no binding is a support session. */
  const actingWith = (
    bindingId: string | null,
    organizationId: string
  ): { actorRole: ActingRole; actorScopeName: string } => {
    const organization =
      db.organizations.findFirst((q) => q.where({ id: organizationId }))
        ?.name ?? ""
    const binding =
      bindingId === null
        ? undefined
        : db.bindings.findFirst((q) => q.where({ id: bindingId }))
    switch (binding?.scope) {
      case "organization":
        return { actorRole: binding.role, actorScopeName: organization }
      case "center":
      case "instructor":
        return {
          actorRole: binding.role,
          actorScopeName: centerName(binding.centerId),
        }
      default:
        return { actorRole: "support", actorScopeName: organization }
    }
  }

  /**
   * Organization views need an organization binding; a center's own Raporlar
   * and Denetim also open for its manager and for staff with the Merkez module.
   */
  const reader = (organizationId: string, centerId: string | undefined) => {
    const asOrganization = access.actorOf(organizationId)
    if (asOrganization) return null
    const personId = auth.get()
    if (personId === null || centerId === undefined) return problem("forbidden")
    const atCenter = lookups
      .bindingsOfPerson(personId)
      .some(
        (b) =>
          b.scope === "center" &&
          b.centerId === centerId &&
          (b.role === "center_manager" || b.modules.includes("centers"))
      )
    return atCenter ? null : problem("forbidden")
  }

  return [
    handle(exceptionRowsList, (input) => {
      const { organizationId, centerId, kind, person, from } = input
      const refused = reader(organizationId, centerId)
      if (refused) return refused
      if (empty()) return { items: [], total: 0 }
      const needle = person?.toLocaleLowerCase("tr") ?? ""
      const since = from === undefined ? 0 : Date.parse(from)
      const items = db.exceptions
        .findMany((q) => q.where({ organizationId }), {
          orderBy: { createdAt: "desc" },
        })
        .filter(inCenter(centerId))
        .filter((e) => kind === undefined || e.kind === kind)
        .filter((e) => Date.parse(e.createdAt) >= since)
        .map((e) => {
          const pkg =
            e.packageId === null
              ? undefined
              : db.packages.findFirst((q) => q.where({ id: e.packageId ?? "" }))
          const template = pkg
            ? db.packageTemplates.findFirst((q) =>
                q.where({ id: pkg.templateId, version: pkg.templateVersion })
              )
            : undefined
          const priced =
            (e.kind === "discount" || e.kind === "price_deviation") &&
            pkg &&
            template
          return Object.assign({}, e, {
            actorName: personName(e.actorPersonId),
            ...actingWith(e.actorBindingId, organizationId),
            centerName: centerName(e.centerId),
            subjectName:
              e.subjectPersonId === null ? null : personName(e.subjectPersonId),
            packageName: template?.name ?? null,
            deviationPercent: priced
              ? Math.round(
                  (pkg.price.amountMinor / template.suggestedPrice.amountMinor -
                    1) *
                    100
                )
              : null,
          })
        })
        .filter(
          (row) =>
            needle === "" ||
            `${row.actorName} ${row.subjectName ?? ""}`
              .toLocaleLowerCase("tr")
              .includes(needle)
        )
      return { items, total: items.length }
    }),

    handle(auditList, (input) => {
      const { organizationId, centerId, page, pageSize } = input
      const refused = reader(organizationId, centerId)
      if (refused) return refused
      if (empty()) return { items: [], total: 0 }
      const needle = input.query?.toLocaleLowerCase("tr") ?? ""
      const since = input.from === undefined ? 0 : Date.parse(input.from)
      // Access records are the organization's; a center reader sees actions only (ADR-003).
      const asOrganization = access.actorOf(organizationId) !== null
      const kind = asOrganization ? input.kind : "action"
      const rows = db.auditEntries
        .findMany((q) => q.where({ organizationId }), {
          orderBy: { at: "desc" },
        })
        .filter(inCenter(centerId))
        .filter((e) => kind === undefined || e.kind === kind)
        .filter((e) => input.module === undefined || e.module === input.module)
        .filter((e) => input.result === undefined || e.result === input.result)
        .filter((e) => Date.parse(e.at) >= since)
        .map((e) =>
          Object.assign({}, e, {
            actorName: personName(e.actorPersonId),
            ...actingWith(e.actorBindingId, organizationId),
            centerName: e.centerId === null ? null : centerName(e.centerId),
          })
        )
        .filter(
          (row) =>
            needle === "" ||
            `${row.actorName} ${row.target} ${row.detail ?? ""}`
              .toLocaleLowerCase("tr")
              .includes(needle)
        )
      return {
        items: rows.slice((page - 1) * pageSize, page * pageSize),
        total: rows.length,
      }
    }),

    handle(financeOverviewGet, ({ organizationId, centerId, days }) => {
      if (!access.actorOf(organizationId)) return problem("forbidden")
      const center = lookups.centerOf(centerId)
      if (center?.organizationId !== organizationId) return problem("not_found")
      if (empty()) return { payments: [], debts: [] }
      const since = now().getTime() - days * dayMs
      const today = localToday(now(), center.timeZone).toString()
      const packageName = (packageId: string) => {
        const pkg = db.packages.findFirst((q) => q.where({ id: packageId }))
        return pkg
          ? (db.packageTemplates.findFirst((q) =>
              q.where({ id: pkg.templateId, version: pkg.templateVersion })
            )?.name ?? "")
          : ""
      }
      return {
        payments: db.payments
          .findMany((q) => q.where({ centerId }), {
            orderBy: { paidAt: "desc" },
          })
          .filter((p) => Date.parse(p.paidAt) >= since)
          .map((p) =>
            Object.assign({}, p, {
              personName: personName(p.personId),
              packageName: packageName(p.packageId),
            })
          ),
        debts: db.debts
          .findMany((q) => q.where({ centerId, status: "open" }), {
            orderBy: { dueOn: "asc" },
          })
          .map((d) =>
            Object.assign({}, d, {
              personName: personName(d.personId),
              packageName: packageName(d.packageId),
              overdue: d.dueOn < today,
            })
          ),
      }
    }),

    handle(reportGet, ({ organizationId, centerId, days }) => {
      const refused = reader(organizationId, centerId)
      if (refused) return refused
      const plan = lookups.planOf(organizationId)
      if (!plan) return problem("not_found")
      const tier: ReportTier = plan.features.includes("consolidatedReports")
        ? "consolidated"
        : plan.features.includes("advancedReports")
          ? "advanced"
          : "basic"
      const end = now().getTime()
      const start = end - days * dayMs
      const centers = db.centers
        .findMany((q) => q.where({ organizationId, status: "active" }))
        .filter((c) => centerId === undefined || c.id === centerId)
      const ids = new Set(centers.map((c) => c.id))
      const within = (utc: string) => {
        const time = Date.parse(utc)
        return time >= start && time <= end
      }
      const sold = empty()
        ? []
        : db.packages
            .findMany((q) => q.where({ organizationId }))
            .filter((p) => ids.has(p.centerId) && within(p.soldAt))
      const payments = empty()
        ? []
        : db.payments
            .findMany((q) => q.where({ organizationId }))
            .filter((p) => ids.has(p.centerId) && within(p.paidAt))
      const debts = empty()
        ? []
        : db.debts
            .findMany((q) => q.where({ organizationId, status: "open" }))
            .filter((d) => ids.has(d.centerId))
      const sessions = empty()
        ? []
        : db.sessions
            .findMany((q) => q.where({ status: "scheduled" }))
            .filter(
              (s) =>
                ids.has(s.centerId) &&
                within(s.startsAt) &&
                Date.parse(s.endsAt) <= end
            )
      const members = db.bindings
        .findMany((q) => q.where({ organizationId, status: "active" }))
        .filter((b) => b.scope === "member" && ids.has(b.homeCenterId))

      const collectedOf = (list: typeof payments) =>
        sumOf(
          list.map((p) =>
            p.kind === "refund"
              ? { ...p.amount, amountMinor: -p.amount.amountMinor }
              : p.amount
          )
        )
      /** Places taken over places offered; arrivals over marked places. */
      const rates = (list: readonly Session[]) => {
        let taken = 0
        let offered = 0
        let came = 0
        let marked = 0
        for (const s of list) {
          const bookings = lookups.bookingsOfSession(s.id)
          offered += s.capacity
          taken += bookings.filter(
            (b) => b.status !== "cancelled" && b.status !== "waitlisted"
          ).length
          came += bookings.filter((b) => b.status === "attended").length
          marked += bookings.filter(
            (b) => b.status === "attended" || b.status === "no_show"
          ).length
        }
        return {
          occupancy: ratio(taken, offered),
          attendance: ratio(came, marked),
        }
      }
      const templateName = (id: string) =>
        db.packageTemplates
          .findMany((q) => q.where({ id }))
          .toSorted((a, b) => b.version - a.version)
          .at(0)?.name ?? ""

      const weeks: Report["weeks"] = []
      for (
        let week = Date.parse(weekStartOf(start));
        week <= end;
        week += 7 * dayMs
      ) {
        const key = new Date(week).toISOString().slice(0, 10)
        const inWeek = sold.filter(
          (p) => weekStartOf(Date.parse(p.soldAt)) === key
        )
        weeks.push({
          weekStart: key,
          sales: sumOf(inWeek.map((p) => p.price)),
          count: inWeek.length,
        })
      }

      const byTemplate = new Map<string, typeof sold>()
      for (const p of sold)
        byTemplate.set(p.templateId, [
          ...(byTemplate.get(p.templateId) ?? []),
          p,
        ])
      const packages = [...byTemplate.entries()]
        .map(([templateId, list]) => ({
          templateId,
          name: templateName(templateId),
          count: list.length,
          sales: sumOf(list.map((p) => p.price)),
        }))
        .toSorted((a, b) => b.count - a.count)

      const disciplines = db.disciplines
        .findMany((q) => q.where({ organizationId }))
        .map((d) => {
          const list = sessions.filter((s) => s.disciplineId === d.id)
          return Object.assign(
            { disciplineId: d.id, name: d.name, sessions: list.length },
            rates(list)
          )
        })
        .filter((d) => d.sessions > 0)
        .toSorted((a, b) => b.occupancy - a.occupancy)

      const advanced = tier !== "basic"
      const teachers = [...new Set(sessions.map((s) => s.instructorId))]
      const leads = db.leads
        .findMany((q) => q.where({ organizationId }))
        .filter((l) => ids.has(l.centerId))

      const report: Report = {
        tier,
        from: new Date(start).toISOString().slice(0, 10),
        to: new Date(end).toISOString().slice(0, 10),
        totals: {
          sales: sumOf(sold.map((p) => p.price)),
          salesCount: sold.length,
          collected: collectedOf(payments),
          openDebt: sumOf(debts.map((d) => d.amount)),
          openDebtCount: debts.length,
          sessions: sessions.length,
          ...rates(sessions),
          activeMembers: members.length,
        },
        weeks,
        packages,
        disciplines,
        instructors: advanced
          ? teachers
              .map((personId) => {
                const list = sessions.filter((s) => s.instructorId === personId)
                return Object.assign(
                  {
                    personId,
                    name: personName(personId),
                    sessions: list.length,
                  },
                  rates(list)
                )
              })
              .toSorted((a, b) => b.sessions - a.sessions)
          : null,
        leads: advanced
          ? {
              total: leads.length,
              open: leads.filter((l) => l.status === "new").length,
              trialOffered: leads.filter((l) => l.status === "trial_offered")
                .length,
              converted: leads.filter((l) => l.status === "converted").length,
              lost: leads.filter((l) => l.status === "lost").length,
              publicForm: leads.filter((l) => l.source === "public_form")
                .length,
              manual: leads.filter((l) => l.source === "manual").length,
            }
          : null,
        centers:
          tier === "consolidated" && centerId === undefined
            ? centers.map((c) => {
                const here = (r: { centerId: string }) => r.centerId === c.id
                return Object.assign(
                  {
                    centerId: c.id,
                    name: c.name,
                    sales: sumOf(sold.filter(here).map((p) => p.price)),
                    collected: collectedOf(payments.filter(here)),
                    openDebt: sumOf(debts.filter(here).map((d) => d.amount)),
                    activeMembers: members.filter(
                      (b) => b.scope === "member" && b.homeCenterId === c.id
                    ).length,
                  },
                  rates(sessions.filter(here))
                )
              })
            : null,
      }
      return report
    }),
  ]
}
