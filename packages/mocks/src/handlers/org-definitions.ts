import type { Discipline } from "@workspace/contracts/organization"
import {
  bookingPolicy,
  disciplineDelete,
  disciplineRowsList,
  disciplineSave,
  disciplineStatusSet,
  documentCreate,
  documentDraftSave,
  documentPublish,
  documentsList,
  messageTemplateSave,
  messageTemplateStatusSet,
  messageTemplatesList,
  policiesGet,
  policiesPublish,
  reminderSettingsGet,
  reminderSettingsSave,
  workScheduleGet,
  workScheduleSave,
  type MessageField,
} from "@workspace/contracts/organization-admin"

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

function listOf<Item>(items: Item[]) {
  return { items, total: items.length }
}

/** Fields a text names, such as `{member_name}`. */
function fieldsIn(text: string): Set<string> {
  return new Set([...text.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1] ?? ""))
}

/** Whether the plan lets the organization keep one more active discipline. */
function underDisciplineLimit(
  lookups: Lookups,
  organizationId: string,
  active: number
) {
  const limit = lookups.planOf(organizationId)?.limits.disciplines
  return limit === undefined || limit.kind === "unlimited" || active < limit.max
}

/** Yönetim › Organizasyon › Tanımlar (T30, T32). Owner and org. manager both write (ADR-003). */
export function orgDefinitionHandlers(
  context: MockContext,
  lookups: Lookups,
  access: OrganizationAccess,
  write: WriteQueue,
  ids: Ids
) {
  const { db, now, scenario } = context
  const empty = () => scenario() === "empty"

  const usageOf = (discipline: Discipline) => {
    const from = now().getTime()
    return {
      templates: db.packageTemplates
        .findMany((q) =>
          q.where({
            organizationId: discipline.organizationId,
            status: "active",
          })
        )
        .filter((t) => t.disciplineIds.includes(discipline.id)).length,
      upcomingSessions: db.sessions.findMany((q) =>
        q.where({
          disciplineId: discipline.id,
          status: "scheduled",
          startsAt: (s) => Date.parse(s) >= from,
        })
      ).length,
    }
  }
  const disciplineById = (id: string) =>
    db.disciplines.findFirst((q) => q.where({ id }))
  const activeDisciplines = (organizationId: string) =>
    db.disciplines.findMany((q) =>
      q.where({ organizationId, status: "active" })
    ).length

  const scheduleOf = (organizationId: string) =>
    db.workSchedules.findFirst((q) => q.where({ organizationId }))
  const remindersOf = (organizationId: string) =>
    db.reminderSettings.findFirst((q) => q.where({ organizationId }))
  const policiesOf = (organizationId: string) =>
    db.policies.findFirst((q) => q.where({ organizationId }))
  const templateById = (id: string) =>
    db.messageTemplates.findFirst((q) => q.where({ id }))
  const documentById = (id: string) =>
    db.documents.findFirst((q) => q.where({ id }))

  return [
    // --- Disciplines -------------------------------------------------------
    handle(disciplineRowsList, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      if (empty()) return listOf([])
      return listOf(
        db.disciplines
          .findMany((q) => q.where({ organizationId }), {
            orderBy: { name: "asc" },
          })
          .map((d) => Object.assign({}, d, usageOf(d)))
      )
    }),

    handle(disciplineSave, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId)
        if (actor instanceof Response) return actor
        const name = input.name.trim()
        const clash = db.disciplines
          .findMany((q) => q.where({ organizationId: input.organizationId }))
          .some(
            (d) =>
              d.id !== input.id &&
              d.name.toLocaleLowerCase("tr") === name.toLocaleLowerCase("tr")
          )
        if (clash) return refuse("name_taken")
        if (input.id === undefined) {
          if (
            !underDisciplineLimit(
              lookups,
              input.organizationId,
              activeDisciplines(input.organizationId)
            )
          )
            return refuse("plan_limit")
          return db.disciplines.create({
            id: ids("dis"),
            organizationId: input.organizationId,
            name,
            kind: input.kind,
            defaults: input.defaults,
            status: "active",
          })
        }
        const current = disciplineById(input.id)
        if (current?.organizationId !== input.organizationId)
          return problem("not_found")
        const saved = await db.disciplines.update(
          (q) => q.where({ id: current.id }),
          {
            data(draft) {
              draft.name = name
              draft.kind = input.kind
              draft.defaults = input.defaults
            },
          }
        )
        return saved ?? problem("internal")
      })
    ),

    handle(disciplineStatusSet, ({ id, status }) =>
      write(async () => {
        const current = disciplineById(id)
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        if (current.status === status) return current
        if (
          status === "active" &&
          !underDisciplineLimit(
            lookups,
            current.organizationId,
            activeDisciplines(current.organizationId)
          )
        )
          return refuse("plan_limit")
        const saved = await db.disciplines.update((q) => q.where({ id }), {
          data(draft) {
            draft.status = status
          },
        })
        return saved ?? problem("internal")
      })
    ),

    handle(disciplineDelete, ({ id }) =>
      write(async () => {
        const current = disciplineById(id)
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        // Any session, past ones included, keeps the discipline for history.
        const used =
          db.sessions.findFirst((q) => q.where({ disciplineId: id })) !==
            undefined ||
          db.packageTemplates
            .findMany((q) =>
              q.where({ organizationId: current.organizationId })
            )
            .some((t) => t.disciplineIds.includes(id))
        if (used) return refuse("in_use")
        db.disciplines.delete((q) => q.where({ id }))
        return { id }
      })
    ),

    // --- Work schedule -----------------------------------------------------
    handle(workScheduleGet, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      return scheduleOf(organizationId) ?? problem("not_found")
    }),

    handle(workScheduleSave, ({ organizationId, week, holidays }) =>
      write(async () => {
        const actor = access.writer(organizationId)
        if (actor instanceof Response) return actor
        const weekdays = new Set(week.map((d) => d.weekday))
        const ordered =
          weekdays.size === 7 &&
          week.every((d) => !d.open || d.opensAt < d.closesAt)
        const dates = new Set(holidays.map((h) => h.date))
        if (!ordered || dates.size !== holidays.length)
          return problem("invalid")
        const saved = await db.workSchedules.update(
          (q) => q.where({ organizationId }),
          {
            data(draft) {
              draft.week = week.toSorted((a, b) => a.weekday - b.weekday)
              draft.holidays = holidays
                .map((h) => Object.assign({}, h, { id: h.id ?? ids("hol") }))
                .toSorted((a, b) => a.date.localeCompare(b.date))
              draft.updatedAt = now().toISOString()
              draft.updatedByName = actor.name
            },
          }
        )
        return saved ?? problem("not_found")
      })
    ),

    // --- Message templates and reminders -------------------------------------
    handle(messageTemplatesList, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      if (empty()) return listOf([])
      return listOf(
        db.messageTemplates.findMany((q) => q.where({ organizationId }))
      )
    }),

    handle(messageTemplateSave, ({ id, subject, body }) =>
      write(async () => {
        const current = templateById(id)
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        const used = fieldsIn(`${subject} ${body}`)
        const missing = current.requiredFields.some(
          (f: MessageField) => !used.has(f)
        )
        if (missing) return refuse("missing_field")
        const saved = await db.messageTemplates.update((q) => q.where({ id }), {
          data(draft) {
            draft.subject = subject
            draft.body = body
            draft.updatedAt = now().toISOString()
            draft.updatedByName = actor.name
          },
        })
        return saved ?? problem("internal")
      })
    ),

    handle(messageTemplateStatusSet, ({ id, status }) =>
      write(async () => {
        const current = templateById(id)
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        // Transactional texts always go out (booking confirmations, receipts).
        if (current.kind === "transactional" && status === "archived")
          return refuse("required_template")
        const saved = await db.messageTemplates.update((q) => q.where({ id }), {
          data(draft) {
            draft.status = status
            draft.updatedAt = now().toISOString()
            draft.updatedByName = actor.name
          },
        })
        return saved ?? problem("internal")
      })
    ),

    handle(reminderSettingsGet, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      return remindersOf(organizationId) ?? problem("not_found")
    }),

    handle(reminderSettingsSave, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId)
        if (actor instanceof Response) return actor
        const plan = lookups.planOf(input.organizationId)
        if (!plan?.features.includes("reminders")) return refuse("plan_feature")
        const anyOn =
          input.sessionReminder.enabled ||
          input.creditsLow.enabled ||
          input.packageExpiring.enabled ||
          input.debtReminder.enabled
        const quiet = input.quietHours
        if (
          (anyOn && !input.channels.email && !input.channels.inApp) ||
          (quiet.enabled && quiet.start === quiet.end)
        )
          return problem("invalid")
        const saved = await db.reminderSettings.update(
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

    // --- Documents ---------------------------------------------------------
    handle(documentsList, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      if (empty()) return listOf([])
      return listOf(
        db.documents.findMany((q) => q.where({ organizationId }), {
          orderBy: { title: "asc" },
        })
      )
    }),

    handle(documentCreate, (input) =>
      write(async () => {
        const actor = access.writer(input.organizationId)
        if (actor instanceof Response) return actor
        return db.documents.create({
          id: ids("doc"),
          organizationId: input.organizationId,
          title: input.title,
          kind: input.kind,
          requiresAcceptance: input.requiresAcceptance,
          draft: input.draft,
          versions: [],
          updatedAt: now().toISOString(),
          updatedByName: actor.name,
        })
      })
    ),

    handle(documentDraftSave, ({ id, draft }) =>
      write(async () => {
        const current = documentById(id)
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        const live = current.versions[0]?.body
        const saved = await db.documents.update((q) => q.where({ id }), {
          data(record) {
            // Back to the live text: nothing is left to publish.
            record.draft = draft === live ? null : draft
            record.updatedAt = now().toISOString()
            record.updatedByName = actor.name
          },
        })
        return saved ?? problem("internal")
      })
    ),

    handle(documentPublish, ({ id, note }) =>
      write(async () => {
        const current = documentById(id)
        if (!current) return problem("not_found")
        const actor = access.writer(current.organizationId)
        if (actor instanceof Response) return actor
        const draft = current.draft
        if (draft === null) return refuse("no_draft")
        const next = (current.versions[0]?.version ?? 0) + 1
        const saved = await db.documents.update((q) => q.where({ id }), {
          data(record) {
            record.versions = [
              {
                version: next,
                body: draft,
                note,
                publishedAt: now().toISOString(),
                publishedByName: actor.name,
                acceptances: 0,
              },
              ...record.versions,
            ]
            record.draft = null
            record.updatedAt = now().toISOString()
            record.updatedByName = actor.name
          },
        })
        return saved ?? problem("internal")
      })
    ),

    // --- Policies ----------------------------------------------------------
    handle(policiesGet, ({ organizationId }) => {
      const reader = access.reader(organizationId)
      if (reader instanceof Response) return reader
      return policiesOf(organizationId) ?? problem("not_found")
    }),

    handle(policiesPublish, ({ organizationId, baseVersion, policy }) =>
      write(async () => {
        const actor = access.writer(organizationId)
        if (actor instanceof Response) return actor
        const current = policiesOf(organizationId)
        const live = current?.versions[0]
        if (!current || !live) return problem("not_found")
        if (live.version !== baseVersion) return refuse("stale_version")
        const same = bookingPolicy
          .keyof()
          .options.every((k) => policy[k] === live.policy[k])
        if (same) return refuse("no_change")
        const saved = await db.policies.update(
          (q) => q.where({ organizationId }),
          {
            data(record) {
              record.versions = [
                {
                  version: live.version + 1,
                  policy,
                  publishedAt: now().toISOString(),
                  publishedByName: actor.name,
                },
                ...record.versions,
              ]
            },
          }
        )
        return saved ?? problem("internal")
      })
    ),
  ]
}
