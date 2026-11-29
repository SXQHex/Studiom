import type { PackageTemplate } from "@workspace/contracts/commerce"
import {
  packageTemplateRowsList,
  packageTemplateSave,
  packageTemplateStatusSet,
} from "@workspace/contracts/package-templates"

import type { Lookups } from "./lookups"
import type { OrganizationAccess } from "./org-access"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

const dayMs = 86_400_000

/** The rules a sale copies from a template; a change to any of them is a new version. */
function rulesOf(t: Omit<PackageTemplate, "id" | "organizationId">) {
  return JSON.stringify([
    t.name,
    t.kind,
    t.disciplineIds.toSorted(),
    t.credits,
    t.validityDays,
    t.freezeDays,
    t.cancelHours,
    t.centerIds.toSorted(),
    t.suggestedPrice,
    t.makeup,
  ])
}

/**
 * Organizasyon › Tanımlar › Paketler (T31). Owner and org. manager both write
 * (ADR-003). Every save is a new version, so sold rights keep the version they
 * were bought with (ADR-004).
 */
export function orgPackageHandlers(
  context: MockContext,
  lookups: Lookups,
  access: OrganizationAccess,
  write: WriteQueue,
  ids: Ids
) {
  const { db, now, scenario } = context

  /** The newest version of each template of the organization. */
  const latestOf = (organizationId: string) => {
    const latest = new Map<string, PackageTemplate>()
    for (const t of db.packageTemplates.findMany((q) =>
      q.where({ organizationId })
    )) {
      const seen = latest.get(t.id)
      if (!seen || seen.version < t.version) latest.set(t.id, t)
    }
    return [...latest.values()]
  }
  const latestById = (id: string) =>
    db.packageTemplates
      .findMany((q) => q.where({ id }))
      .toSorted((a, b) => b.version - a.version)
      .at(0)

  return [
    handle(packageTemplateRowsList, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      if (scenario() === "empty") return { items: [], total: 0 }
      const since = now().getTime() - 30 * dayMs
      const sold = db.packages.findMany((q) => q.where({ organizationId }))
      const items = latestOf(organizationId)
        .toSorted(
          (a, b) =>
            Number(a.status === "archived") - Number(b.status === "archived") ||
            a.name.localeCompare(b.name, "tr")
        )
        .map((t) => {
          const mine = sold.filter((p) => p.templateId === t.id)
          const running = mine.filter(
            (p) => p.status === "active" || p.status === "frozen"
          )
          return Object.assign({}, t, {
            activeRights: running.length,
            olderVersionRights: running.filter(
              (p) => p.templateVersion < t.version
            ).length,
            recentSales: mine.filter((p) => Date.parse(p.soldAt) >= since)
              .length,
          })
        })
      return { items, total: items.length }
    }),

    handle(packageTemplateSave, (input) =>
      write(async () => {
        const { organizationId } = input
        const actor = access.writer(organizationId)
        if (actor instanceof Response) return actor
        const name = input.name.trim()
        const disciplines = new Set(
          db.disciplines
            .findMany((q) => q.where({ organizationId, status: "active" }))
            .map((d) => d.id)
        )
        if (!input.disciplineIds.every((id) => disciplines.has(id)))
          return problem("invalid", "Unknown or archived discipline")
        const centers = db.centers.findMany((q) =>
          q.where({ organizationId, status: "active" })
        )
        const chosen = input.centerIds.map((id) =>
          centers.find((c) => c.id === id)
        )
        if (chosen.some((c) => c === undefined))
          return refuse("center_archived")
        if (chosen.some((c) => c?.currency !== input.suggestedPrice.currency))
          return refuse("invalid_currency")
        const features = lookups.planOf(organizationId)?.features ?? []
        if (input.freezeDays > 0 && !features.includes("freeze"))
          return refuse("plan_feature")
        const clash = latestOf(organizationId).some(
          (t) =>
            t.id !== input.id &&
            t.status === "active" &&
            t.name.toLocaleLowerCase("tr") === name.toLocaleLowerCase("tr")
        )
        if (clash) return refuse("name_taken")

        const rules = {
          name,
          kind: input.kind,
          disciplineIds: input.disciplineIds,
          credits: input.credits,
          validityDays: input.validityDays,
          freezeDays: input.freezeDays,
          cancelHours: input.cancelHours,
          centerIds: input.centerIds,
          suggestedPrice: input.suggestedPrice,
          makeup: input.makeup,
        }
        if (input.id === undefined) {
          return db.packageTemplates.create({
            ...rules,
            id: ids("tpl"),
            organizationId,
            version: 1,
            status: "active",
          })
        }
        const current = latestById(input.id)
        if (current?.organizationId !== organizationId)
          return problem("not_found")
        if (
          rulesOf({ ...rules, version: 0, status: "active" }) ===
          rulesOf({ ...current, version: 0, status: "active" })
        )
          return refuse("no_change")
        // The old version stops selling; rights sold on it keep reading it.
        await db.packageTemplates.update(
          (q) => q.where({ id: current.id, version: current.version }),
          {
            data(draft) {
              draft.status = "archived"
            },
          }
        )
        return db.packageTemplates.create({
          ...rules,
          id: current.id,
          organizationId,
          version: current.version + 1,
          status: current.status,
        })
      })
    ),

    handle(packageTemplateStatusSet, ({ id, status }) =>
      write(async () => {
        const current = latestById(id)
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        if (current.status === status) return refuse("no_change")
        const saved = await db.packageTemplates.update(
          (q) => q.where({ id, version: current.version }),
          {
            data(draft) {
              draft.status = status
            },
          }
        )
        return saved ?? problem("internal")
      })
    ),
  ]
}
