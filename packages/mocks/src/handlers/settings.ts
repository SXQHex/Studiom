import {
  platformSettingsGet,
  platformSettingsSave,
  type PlatformSettings,
} from "@workspace/contracts/platform"

import type { MockDb } from "../store"
import { createPlatformAudit } from "./platform-audit"
import {
  handle,
  problem,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

/** The platform's defaults; the seed always holds the one record. */
export function settingsOf(db: MockDb): PlatformSettings {
  const settings = db.platformSettings.findFirst()
  if (!settings) throw new Error("The seed holds no platform settings.")
  return settings
}

/**
 * Platform › Sistem › Ayarlar: everyone signed in reads them, only the platform
 * owner saves (ADR-003). Who the backend lets in is its own check (ADR-024).
 */
export function settingsHandlers(
  context: MockContext,
  write: WriteQueue,
  ids: Ids
) {
  const { db, auth, now } = context
  const record = createPlatformAudit(context, ids)
  const owner = () => {
    const personId = auth.get()
    const isOwner = db.bindings
      .findMany((q) => q.where({ personId: personId ?? "" }))
      .some(
        (b) =>
          b.scope === "platform" &&
          b.status === "active" &&
          b.role === "platform_owner"
      )
    return isOwner
      ? db.people.findFirst((q) => q.where({ id: personId ?? "" }))
      : undefined
  }

  return [
    handle(platformSettingsGet, () => settingsOf(db)),

    handle(
      platformSettingsSave,
      ({ trialDays, supportSessionMinutes, supportEmail }) =>
        write(async () => {
          const by = owner()
          if (!by) return problem("forbidden")
          const before = settingsOf(db)
          const changed =
            before.trialDays !== trialDays ||
            before.supportSessionMinutes !== supportSessionMinutes ||
            before.supportEmail !== supportEmail
          if (!changed) return before
          const saved = await db.platformSettings.update((q) => q.where({}), {
            data(draft) {
              draft.trialDays = trialDays
              draft.supportSessionMinutes = supportSessionMinutes
              draft.supportEmail = supportEmail
              draft.updatedAt = now().toISOString()
              draft.updatedByName = `${by.firstName} ${by.lastName}`
            },
          })
          await record("settings_change", null, null)
          return saved ?? problem("internal")
        })
    ),
  ]
}
