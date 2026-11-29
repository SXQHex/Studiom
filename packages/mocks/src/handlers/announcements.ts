import {
  announcementDelete,
  announcementPublish,
  announcementSave,
  announcementsList,
} from "@workspace/contracts/platform"

import { createPlatformAudit } from "./platform-audit"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

/**
 * Platform › Destek › Duyurular: the whole platform team writes and sends them
 * (ADR-003). Who the backend lets in is its own check (ADR-024).
 */
export function announcementHandlers(
  context: MockContext,
  write: WriteQueue,
  ids: Ids
) {
  const { db, auth, now } = context
  const record = createPlatformAudit(context, ids)
  const authorName = () => {
    const personId = auth.get()
    const person = personId
      ? db.people.findFirst((q) => q.where({ id: personId }))
      : undefined
    return person ? `${person.firstName} ${person.lastName}` : null
  }
  const noticeOf = (id: string) =>
    db.announcements.findFirst((q) => q.where({ id }))

  return [
    handle(announcementsList, () => {
      // Drafts first, then the sent ones, newest first in each.
      const items = db.announcements
        .findMany()
        .toSorted(
          (a, b) =>
            Number(a.status === "published") -
              Number(b.status === "published") ||
            b.updatedAt.localeCompare(a.updatedAt)
        )
      return { items, total: items.length }
    }),

    handle(announcementSave, ({ id, title, body, planIds }) =>
      write(async () => {
        const by = authorName()
        if (!by) return problem("forbidden")
        const at = now().toISOString()
        if (id === undefined) {
          return db.announcements.create({
            id: ids("ann"),
            title,
            body,
            planIds,
            status: "draft",
            authorName: by,
            updatedAt: at,
            publishedAt: null,
          })
        }
        const notice = noticeOf(id)
        if (!notice) return problem("not_found")
        if (notice.status === "published") return refuse("already_published")
        const updated = await db.announcements.update((q) => q.where({ id }), {
          data(draft) {
            draft.title = title
            draft.body = body
            draft.planIds = planIds
            draft.authorName = by
            draft.updatedAt = at
          },
        })
        return updated ?? problem("internal")
      })
    ),

    handle(announcementPublish, ({ id }) =>
      write(async () => {
        const notice = noticeOf(id)
        if (!notice) return problem("not_found")
        if (notice.status === "published") return refuse("already_published")
        const at = now().toISOString()
        const updated = await db.announcements.update((q) => q.where({ id }), {
          data(draft) {
            draft.status = "published"
            draft.updatedAt = at
            draft.publishedAt = at
          },
        })
        if (!updated) return problem("internal")
        await record("announcement_publish", null, updated.title)
        return updated
      })
    ),

    handle(announcementDelete, ({ id }) =>
      write(async () => {
        const notice = noticeOf(id)
        if (!notice) return problem("not_found")
        if (notice.status === "published") return refuse("already_published")
        db.announcements.delete((q) => q.where({ id }))
        return { id }
      })
    ),
  ]
}
