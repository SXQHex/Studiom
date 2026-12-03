import type {
  PrivateRequestItem,
  PrivateRequestStatus,
} from "@workspace/contracts/desk"
import type { Room } from "@workspace/contracts/organization"
import { useTranslation } from "react-i18next"

import { formatMoney } from "@/lib/intl"
import { useRuleText } from "@/lib/refusal"
import { timeEnding } from "@/lib/tr-suffix"

import type { SessionNames } from "../api/lookups"
import { clockOf, dayLabel, formatShort } from "../api/program-format"
import type { Effect } from "@/components/desk/program-parts"

/** The status filter above the list (target `#tl-filter`). */
export type RequestFilter = "pending" | "proposed" | "done" | "all"

export function inFilter(status: PrivateRequestStatus, filter: RequestFilter) {
  if (filter === "all") return true
  if (filter === "done") {
    return (
      status === "accepted" || status === "declined" || status === "withdrawn"
    )
  }
  return status === filter
}

/** The instant `minutes` after `utc`. */
function endOf(utc: string, minutes: number) {
  return new Date(Date.parse(utc) + minutes * 60_000).toISOString()
}

/** One line of the eligibility list; `bad` lines stop the approval. */
export interface CheckRow extends Effect {
  blocks: boolean
}

/**
 * The words the request list and its sheet write: "Cum 6 Kas", "16:00 - 17:00",
 * the member's credits and the eligibility lines (target `elig`).
 */
export function useRequestText({
  timeZone,
  names,
  rooms,
}: {
  timeZone: string
  names: SessionNames
  rooms: readonly Room[]
}) {
  const { t, i18n } = useTranslation("center")
  const ruleText = useRuleText()
  const locale = i18n.resolvedLanguage ?? i18n.language
  const clock = (utc: string) => clockOf(utc, timeZone, locale)
  const range = (utc: string, minutes: number) =>
    `${clock(utc)} - ${clock(endOf(utc, minutes))}`
  const day = (utc: string) => dayLabel(utc, timeZone, locale)
  const roomName = (id: string | null) =>
    rooms.find((r) => r.id === id)?.name ?? ""

  const credits = (r: PrivateRequestItem) => {
    const c = r.check.credits
    if (c === null) return t("requests.sheet.noCredits")
    return c.left === null
      ? t("requests.credits.unlimited", { name: c.packageName })
      : t("requests.credits.left", { name: c.packageName, count: c.left })
  }

  /**
   * The member's credits and debt. Open debt is a red warning, not a stop (ADR-021, S23);
   * it takes the credits' line, as the target's does, unless the credits stop the lesson.
   */
  const moneyRows = (r: PrivateRequestItem): CheckRow[] => {
    const { debt, refusal } = r.check
    const paying: CheckRow =
      r.check.credits === null
        ? {
            label: t("requests.sheet.credits"),
            value: t("requests.sheet.noCredits"),
            note: t("requests.sheet.noCreditsNote"),
            bad: true,
            blocks: true,
          }
        : refusal === null
          ? {
              label: t("requests.sheet.credits"),
              value: credits(r),
              note: t("requests.sheet.creditsNote"),
              blocks: false,
            }
          : {
              label: t("requests.sheet.credits"),
              value: credits(r),
              note: ruleText(refusal),
              bad: true,
              blocks: true,
            }
    if (debt === null) return [paying]
    const owed: CheckRow = {
      label: t("requests.sheet.debt"),
      value: t("requests.sheet.debtValue", {
        amount: formatMoney(debt, locale),
      }),
      note: t("requests.sheet.debtNote"),
      bad: true,
      blocks: false,
    }
    return paying.blocks ? [paying, owed] : [owed]
  }

  const checks = (r: PrivateRequestItem): CheckRow[] => {
    const teacher = names.teacherShort(r.instructorId)
    const { instructor, documents } = r.check
    const room = rooms.find((x) => x.id === r.check.roomId)
    const rows: CheckRow[] = [
      instructor.available
        ? {
            label: t("requests.sheet.teacher"),
            value: t("requests.sheet.teacherOk"),
            note: t("requests.sheet.teacherOkNote", { teacher }),
            blocks: false,
          }
        : {
            label: t("requests.sheet.teacher"),
            value: t("requests.sheet.teacherNo"),
            note:
              instructor.hours === null
                ? t("requests.sheet.teacherOffNote", { teacher })
                : t("requests.sheet.teacherNoNote", {
                    teacher,
                    from: instructor.hours.from,
                    to: instructor.hours.to,
                  }),
            bad: true,
            blocks: true,
          },
      room === undefined
        ? {
            label: t("requests.sheet.room"),
            value: t("requests.sheet.roomNo"),
            note: t("requests.sheet.roomNoNote"),
            bad: true,
            blocks: true,
          }
        : {
            label: t("requests.sheet.room"),
            value: t("requests.sheet.roomOk", { room: room.name }),
            note: t("requests.sheet.roomOkNote", { count: room.capacity }),
            blocks: false,
          },
      ...moneyRows(r),
      documents.length === 0
        ? {
            label: t("requests.sheet.documents"),
            value: t("requests.sheet.documentsOk"),
            note: t("requests.sheet.documentsOkNote"),
            blocks: false,
          }
        : {
            label: t("requests.sheet.documents"),
            value: t("requests.sheet.documentsNo"),
            note: t("requests.sheet.documentsNoNote", {
              documents: documents.join(", "),
            }),
            bad: true,
            blocks: true,
          },
    ]
    return rows
  }

  /** What the sheet says under the badge: the proposal, the outcome or the reminder. */
  const state = (r: PrivateRequestItem) => {
    switch (r.status) {
      case "proposed": {
        if (r.proposal === null) return ""
        const until = clock(r.proposal.answerBy)
        return t("requests.sheet.proposed", {
          when: `${day(r.proposal.startsAt)}, ${range(r.proposal.startsAt, r.durationMinutes)}`,
          until: `${formatShort(r.proposal.answerBy, timeZone, locale)} ${until}`,
          suffix: timeEnding(until, "dative"),
        })
      }
      case "accepted":
        return t("requests.sheet.acceptedResult", {
          day: day(r.startsAt),
          time: range(r.startsAt, r.durationMinutes),
          room: roomName(r.roomId),
        })
      case "declined":
        return t("requests.sheet.declinedResult", { reason: r.reason ?? "" })
      case "withdrawn":
        return r.withdrawnBy === "proposal_declined"
          ? t("requests.sheet.withdrawnProposal")
          : t("requests.sheet.withdrawnMember")
      case "pending":
        break
    }
    return t("requests.sheet.pending")
  }

  return {
    locale,
    day,
    range,
    clock,
    credits,
    checks,
    state,
    roomName,
    asked: (r: PrivateRequestItem) =>
      formatShort(r.createdAt, timeZone, locale),
  }
}

export type RequestText = ReturnType<typeof useRequestText>
