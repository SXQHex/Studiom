import type { PlatformAuditAction } from "@workspace/contracts/platform"

import type { Ids, MockContext } from "./respond"

/**
 * Writes one line of the platform audit log for the signed-in person. Handlers
 * call it once their change is made, so a refused request leaves no line.
 */
export function createPlatformAudit(context: MockContext, ids: Ids) {
  const { db, auth, now } = context
  return async (
    action: PlatformAuditAction,
    organizationId: string | null,
    detail: string | null,
    days: number | null = null
  ) => {
    const personId = auth.get()
    const actor = personId
      ? db.people.findFirst((q) => q.where({ id: personId }))
      : undefined
    if (!actor) return
    const organization = organizationId
      ? db.organizations.findFirst((q) => q.where({ id: organizationId }))
      : undefined
    await db.platformAudit.create({
      id: ids("pau"),
      at: now().toISOString(),
      actorName: `${actor.firstName} ${actor.lastName}`,
      action,
      organizationId,
      organizationName: organization?.name ?? null,
      detail,
      days,
    })
  }
}
