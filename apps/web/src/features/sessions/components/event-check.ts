import { useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type { EventListItem } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { roomsQuery, useSessionNames } from "../api/lookups"
import { atCenter, clockOf } from "../api/program-format"
import { sessionsQuery } from "../api/queries"

const dayMs = 86_400_000

/** An event as the checks read it, whether typed in the sheet or saved (target `draft()`). */
export type EventDraft = {
  title: string
  kind: "workshop" | "practice"
  /** The center's day, "2026-11-21"; "" when not a valid day. */
  date: string
  startMin: number
  endMin: number
  inside: boolean
  /** The room picked inside; ignored outside. */
  roomId: string | null
  /** null when the places are unlimited. */
  places: number | null
  /** The fee in whole units; 0 when none. */
  fee: number
  templateIds: readonly string[]
  instructorIds: readonly string[]
  /** Places already taken: the capacity may not drop below them. */
  registered: number
  /** The event itself, left out of the clash check; null for a new draft. */
  eventId: string | null
}

/**
 * The event's checks in the target's order (`chk`): the add and edit sheet runs them as
 * the fields change, and publishing runs them again on the saved draft (`val(e, true)`),
 * so a room taken since the draft was saved stops the publish before it is asked for.
 */
export function useEventCheck({
  center,
  organizationId,
  events,
  now,
  draft,
}: {
  center: Center
  organizationId: string
  events: readonly EventListItem[]
  now: Date
  draft: EventDraft
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const tz = center.timeZone
  const names = useSessionNames(organizationId, center.id)
  const rooms = (useQuery(roomsQuery(center.id)).data?.items ?? [])
    .filter((r) => r.status === "active")
    .toSorted((a, b) => a.name.localeCompare(b.name, "tr"))
  const room = rooms.find((r) => r.id === draft.roomId) ?? rooms[0]
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(now)
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(draft.date)
  const from = validDay ? atCenter(draft.date, 0, tz) : null
  const daySessions =
    useQuery({
      ...sessionsQuery({
        centerId: center.id,
        from: from ?? now.toISOString(),
        to: new Date(
          Date.parse(from ?? now.toISOString()) + dayMs
        ).toISOString(),
      }),
      enabled: from !== null && draft.inside,
    }).data?.items ?? []

  const { startMin, endMin, places, registered } = draft
  const timed = validDay && !Number.isNaN(startMin) && !Number.isNaN(endMin)
  const startsAt = timed ? atCenter(draft.date, startMin, tz) : ""
  const endsAt = timed ? atCenter(draft.date, endMin, tz) : ""
  const clock = (utc: string) => clockOf(utc, tz, locale)

  const clash = (() => {
    if (!draft.inside || !room || !timed || endMin <= startMin) return ""
    const lesson = daySessions.find(
      (s) =>
        s.status === "scheduled" &&
        s.roomId === room.id &&
        s.startsAt < endsAt &&
        startsAt < s.endsAt
    )
    if (lesson) {
      return t("events.sheet.clashSession", {
        title: names.title(lesson),
        room: room.name,
        from: clock(lesson.startsAt),
        to: clock(lesson.endsAt),
      })
    }
    const other = events.find(
      (e) =>
        e.id !== draft.eventId &&
        e.status !== "cancelled" &&
        e.roomId === room.id &&
        e.startsAt < endsAt &&
        startsAt < e.endsAt
    )
    return other ? t("events.sheet.clashEvent", { title: other.title }) : ""
  })()

  const error = (() => {
    if (draft.title.trim() === "") return t("events.sheet.errTitle")
    if (!validDay || draft.date < today) return t("events.sheet.errPast")
    if (!timed || endMin <= startMin) return t("events.sheet.errEnd")
    if (clash !== "") return t("events.sheet.errClash", { clash })
    if (places !== null && places <= 0) return t("events.sheet.errCapacity")
    if (draft.inside && room && places !== null && places > room.capacity) {
      return t("events.sheet.errRoomLimit", {
        room: room.name,
        limit: room.capacity,
      })
    }
    if (places !== null && places < registered) {
      return t("events.sheet.errBelow", { count: registered })
    }
    if (draft.kind === "workshop" && draft.fee <= 0) {
      return t("events.sheet.errFee")
    }
    if (draft.kind === "practice" && draft.templateIds.length === 0) {
      return t("events.sheet.errProducts")
    }
    if (draft.instructorIds.length === 0) return t("events.sheet.errDuty")
    return ""
  })()

  return { rooms, room, startsAt, endsAt, timed, clash, error }
}
