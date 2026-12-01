import type { DanceRole, SessionDetail } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { shortName } from "../api/lookups"
import { clockOf, formatShort } from "../api/program-format"

/** "Cem Demir" as "Cem D.", as the session's lists write members. */
export function shortOf(name: string) {
  const words = name.trim().split(/\s+/)
  return shortName(words[0] ?? "", words.length > 1 ? (words.at(-1) ?? "") : "")
}

/** The words for a member's category and package (target `cat`, `hak`). */
export function useDeskText() {
  const { t } = useTranslation("center")
  return {
    role: (role: DanceRole | null) =>
      role === null
        ? ""
        : role === "leader"
          ? t("desk.roles.leader")
          : t("desk.roles.follower"),
    credits: (entry: {
      packageName: string | null
      creditsLeft: number | null
      expired?: boolean
    }) => {
      if (entry.packageName === null) return t("roster.trial")
      if (entry.creditsLeft === null) {
        return entry.expired === true
          ? t("desk.credits.expired", { name: entry.packageName })
          : entry.packageName
      }
      return entry.creditsLeft === 0
        ? t("desk.credits.none", { name: entry.packageName })
        : t("desk.credits.left", {
            name: entry.packageName,
            count: entry.creditsLeft,
          })
    },
  }
}

/** "3 Kas 12:05" at the center, as the waiting list writes its times. */
export function dayClock(utc: string, timeZone: string, locale: string) {
  return `${formatShort(utc, timeZone, locale)} ${clockOf(utc, timeZone, locale)}`
}

/** The target's plain table: muted small headings, rows split by a top line. */
export const deskTable = {
  wrap: "pb-2 [&>[data-slot=table-container]]:px-5",
  table: "min-w-[34rem] border-collapse",
  header: "[&_tr]:border-b-0",
  head: "h-auto px-0 pe-3 pb-2 text-xs/normal font-medium text-muted-foreground last:pe-0 last:text-end",
  row: "border-b-0 hover:bg-transparent",
  cell: "border-t px-0 py-3 pe-3 whitespace-normal last:pe-0 last:text-end",
} as const

/** The bookings that hold a place: booked, or marked at the attendance. */
export function placedOf(detail: SessionDetail) {
  return detail.roster.filter((e) => e.booking.status !== "waitlisted")
}

/** Places taken in each category, with the place a running offer holds. */
export function roleLoad(detail: SessionDetail) {
  const held = detail.waitlist?.lines.find((l) => l.status === "offered")
  return {
    leader: detail.counts.leaders + (held?.role === "leader" ? 1 : 0),
    follower: detail.counts.followers + (held?.role === "follower" ? 1 : 0),
    held: held ?? null,
  }
}

/** The first station no one holds, R1 … R<capacity>, on a session with seat selection. */
export function freeSeatOf(detail: SessionDetail): string | null {
  if (!detail.session.options.seatSelection) return null
  const taken = new Set(detail.counts.takenSeats)
  for (let n = 1; n <= detail.session.capacity; n++) {
    if (!taken.has(`R${String(n)}`)) return `R${String(n)}`
  }
  return null
}
