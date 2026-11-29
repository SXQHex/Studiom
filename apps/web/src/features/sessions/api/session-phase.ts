import type { Session } from "@workspace/contracts/schedule"

/** Where a session stands at an instant; the screens badge and sort by it. */
export type SessionPhase = "cancelled" | "upcoming" | "live" | "ended"

export function sessionPhase(session: Session, now: Date): SessionPhase {
  if (session.status === "cancelled") return "cancelled"
  const at = now.getTime()
  if (at < Date.parse(session.startsAt)) return "upcoming"
  return at < Date.parse(session.endsAt) ? "live" : "ended"
}

/** Whole minutes from now until the session starts; 0 once it started. */
export function minutesUntil(session: Session, now: Date): number {
  return Math.max(
    0,
    Math.ceil((Date.parse(session.startsAt) - now.getTime()) / 60_000)
  )
}

/** Length of a session in minutes. */
export function durationOf(session: Session): number {
  return Math.round(
    (Date.parse(session.endsAt) - Date.parse(session.startsAt)) / 60_000
  )
}

/**
 * The next session that has not ended: the one running now, otherwise the
 * soonest to start. Cancelled sessions are skipped.
 */
export function nextSession<S extends Session>(
  sessions: readonly S[],
  now: Date
): S | undefined {
  return sessions
    .filter((s) => {
      const phase = sessionPhase(s, now)
      return phase === "live" || phase === "upcoming"
    })
    .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt))[0]
}
