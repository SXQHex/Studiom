import type { RosterEntry } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

const marked = new Set(["attended", "no_show"])

/** People who hold a place: the ones attendance is taken for. */
export function attendees(roster: readonly RosterEntry[]) {
  return roster.filter(
    (e) => e.booking.status === "booked" || marked.has(e.booking.status)
  )
}

/** "6 geldi, 1 gelmedi, 1 bekliyor" for the given people. */
export function useAttendanceSummary() {
  const { t } = useTranslation("center")
  return (entries: readonly RosterEntry[]) => {
    const came = entries.filter((e) => e.booking.status === "attended").length
    const missed = entries.filter((e) => e.booking.status === "no_show").length
    return t("attendance.summary", {
      came,
      missed,
      open: entries.length - came - missed,
    })
  }
}
