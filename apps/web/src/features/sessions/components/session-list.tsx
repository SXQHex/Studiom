import type { SessionListItem } from "@workspace/contracts/schedule"
import { Fragment } from "react"
import { useTranslation } from "react-i18next"

import type { SessionNames } from "../api/lookups"
import { formatSessionTime } from "../api/format-session-time"
import { nextSession } from "../api/session-phase"
import { SessionCard } from "./session-card"

/**
 * The day's sessions in time order (the target's `.timeline`). A line marks the
 * current time between the sessions that started and those still to come, and the
 * next one stands out.
 */
export function SessionList({
  sessions,
  names,
  timeZone,
  now,
  label,
  empty,
}: {
  sessions: readonly SessionListItem[]
  names: SessionNames
  timeZone: string
  now: Date
  label: string
  /** Shown instead of the list when there is nothing in it. */
  empty: React.ReactNode
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  if (sessions.length === 0) return empty
  const ordered = sessions.toSorted((a, b) =>
    a.startsAt.localeCompare(b.startsAt)
  )
  const next = nextSession(ordered, now)
  // The line goes before the first session that has not started.
  const lineAt = ordered.findIndex(
    (s) => Date.parse(s.startsAt) > now.getTime()
  )
  const nowText = formatSessionTime(now.toISOString(), timeZone, locale)
  const line = (
    <li
      aria-label={t("today.nowAt", { time: nowText })}
      className="relative h-0 border-t-[1.5px] border-now before:absolute before:start-3.5 before:-top-[5px] before:size-2.25 before:rounded-full before:bg-now"
    >
      <span className="absolute start-8 -top-2.5 bg-card px-1.5 text-xs font-semibold text-now tabular-nums">
        {nowText}
      </span>
    </li>
  )
  return (
    <ol aria-label={label} className="relative">
      {ordered.map((session, index) => (
        <Fragment key={session.id}>
          {index === lineAt ? line : null}
          <SessionCard
            session={session}
            names={names}
            timeZone={timeZone}
            now={now}
            next={session.id === next?.id}
          />
        </Fragment>
      ))}
      {lineAt === -1 ? line : null}
    </ol>
  )
}
