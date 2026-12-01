import { useQuery } from "@tanstack/react-query"

import {
  instructorSchedulesQuery,
  sessionQuery,
  sessionsQuery,
} from "../api/queries"
import type { SessionSheetContext } from "./session-sheet-context"

const halfYear = 26 * 7 * 24 * 60 * 60_000

/**
 * What the session sheet's steps work with: the session's series and its neighbours half
 * a year around it, its bookings and the teachers' schedules. The program's sheet and the
 * session page share it.
 */
export function useSessionSheetContext(
  base: Omit<SessionSheetContext, "series" | "nearby" | "roster" | "schedules">
): SessionSheetContext {
  const { session, center } = base
  const detail = useQuery(sessionQuery(session.id))
  const at = Date.parse(session.startsAt)
  const around = useQuery(
    sessionsQuery({
      centerId: center.id,
      from: new Date(at - halfYear).toISOString(),
      to: new Date(at + halfYear).toISOString(),
    })
  )
  const nearby = around.data?.items ?? []
  const schedules =
    useQuery(instructorSchedulesQuery(center.id)).data?.items ?? []
  return {
    ...base,
    series:
      session.seriesId === null
        ? [session]
        : nearby
            .filter((s) => s.seriesId === session.seriesId)
            .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt)),
    nearby,
    roster: detail.data?.roster ?? [],
    schedules,
  }
}
