import type { Session, SessionChanges } from "@workspace/contracts/schedule"

import { localParts } from "./center-day"

/** A moved or resized session that is not saved yet. */
export interface SessionDraft {
  startsAt: string
  endsAt: string
}

export type SessionDrafts = ReadonlyMap<string, SessionDraft>

/** Where a session stands on the calendar: its draft if it has one. */
export function placed(session: Session, drafts: SessionDrafts): SessionDraft {
  return (
    drafts.get(session.id) ?? {
      startsAt: session.startsAt,
      endsAt: session.endsAt,
    }
  )
}

/**
 * Drafts that overlap another scheduled session in the same room. They cannot
 * be saved until the overlap is gone, as in the prototype.
 */
export function clashingDrafts(
  sessions: readonly Session[],
  drafts: SessionDrafts
): Set<string> {
  const clashing = new Set<string>()
  const live = sessions.filter((s) => s.status === "scheduled")
  for (const id of drafts.keys()) {
    const session = live.find((s) => s.id === id)
    if (!session) continue
    const mine = placed(session, drafts)
    const overlaps = live.some((other) => {
      if (other.id === id || other.roomId !== session.roomId) return false
      const theirs = placed(other, drafts)
      return theirs.startsAt < mine.endsAt && mine.startsAt < theirs.endsAt
    })
    if (overlaps) clashing.add(id)
  }
  return clashing
}

/** The changes that save a draft, in the center's local date and time. */
export function draftChanges(
  draft: SessionDraft,
  timeZone: string
): SessionChanges {
  const { date, time } = localParts(draft.startsAt, timeZone)
  return {
    date,
    startTime: time,
    durationMinutes: Math.round(
      (Date.parse(draft.endsAt) - Date.parse(draft.startsAt)) / 60_000
    ),
  }
}
