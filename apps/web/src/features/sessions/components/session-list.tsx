import type { SessionListItem } from "@workspace/contracts/schedule"
import { Fragment } from "react"
import { useTranslation } from "react-i18next"

import type { SessionNames } from "../api/lookups"
import { formatSessionTime } from "../api/format-session-time"
import { nextSession } from "../api/session-phase"
import { SessionCard } from "./session-card"

/**
 * Sessions in time order. With `nowLine`, a line marks the current time between
 * the sessions that started and those still to come, and the next one stands out.
 */
export function SessionList({
  sessions,
  names,
  timeZone,
  now,
  label,
  hrefOf,
  nowLine = false,
  showDate = false,
  empty,
}: {
  sessions: readonly SessionListItem[]
  names: SessionNames
  timeZone: string
  now: Date
  label: string
  hrefOf?: (session: SessionListItem) => string
  nowLine?: boolean
  showDate?: boolean
  /** Shown instead of the list when there is nothing in it. */
  empty: React.ReactNode
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  if (sessions.length === 0) return empty
  const ordered = sessions.toSorted((a, b) =>
    a.startsAt.localeCompare(b.startsAt)
  )
  const next = nowLine ? nextSession(ordered, now) : undefined
  // The line goes before the first session that has not started.
  const lineAt = nowLine
    ? ordered.findIndex((s) => Date.parse(s.startsAt) > now.getTime())
    : -2
  const nowText = formatSessionTime(now.toISOString(), timeZone, locale)
  const line = (
    <li
      aria-label={t("today.nowAt", { time: nowText })}
      className="flex items-center gap-2 px-4 text-xs font-medium text-now tabular-nums"
    >
      <span aria-hidden>{nowText}</span>
      <span aria-hidden className="h-px flex-1 bg-now" />
    </li>
  )
  return (
    <ol aria-label={label} className="flex flex-col divide-y">
      {ordered.map((session, index) => (
        <Fragment key={session.id}>
          {index === lineAt ? line : null}
          <li>
            <SessionCard
              session={session}
              names={names}
              timeZone={timeZone}
              now={now}
              next={session.id === next?.id}
              showDate={showDate}
              {...(hrefOf === undefined ? {} : { href: hrefOf(session) })}
            />
          </li>
        </Fragment>
      ))}
      {lineAt === -1 ? line : null}
    </ol>
  )
}
