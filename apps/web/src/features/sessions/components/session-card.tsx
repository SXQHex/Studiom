import type { Session, SessionListItem } from "@workspace/contracts/schedule"
import { cn } from "cn"
import { Link } from "react-aria-components"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"

import type { SessionNames } from "../api/lookups"
import { formatSessionTime } from "../api/format-session-time"
import { minutesUntil, sessionPhase } from "../api/session-phase"

/** How full a session is, as a number and a bar. */
export function CapacityMeter({
  booked,
  capacity,
  className,
}: {
  booked: number
  capacity: number
  className?: string
}) {
  const { t } = useTranslation("center")
  const share = Math.min(100, Math.round((booked / capacity) * 100))
  return (
    <div
      className={cn("flex w-20 flex-col gap-1 text-xs tabular-nums", className)}
    >
      <span aria-hidden>
        {booked} / {capacity}
      </span>
      <span className="sr-only">
        {t("session.capacityOf", { booked, capacity })}
      </span>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full bg-primary",
            booked > capacity && "bg-destructive"
          )}
          style={{ width: `${share}%` }}
        />
      </div>
    </div>
  )
}

/** The badge of a session's phase: "10 dk sonra", "Başladı", "Tamamlandı", "İptal". */
export function SessionPhaseBadge({
  session,
  now,
  next = false,
}: {
  session: Session
  now: Date
  /** The next session of the day gets the countdown. */
  next?: boolean
}) {
  const { t } = useTranslation("center")
  const phase = sessionPhase(session, now)
  switch (phase) {
    case "cancelled":
      return <Badge variant="destructive">{t("session.phase.cancelled")}</Badge>
    case "ended":
      return <Badge variant="secondary">{t("session.phase.ended")}</Badge>
    case "live":
      return <Badge>{t("session.phase.live")}</Badge>
    default: {
      const minutes = minutesUntil(session, now)
      return next && minutes <= 120 ? (
        <Badge>{t("session.phase.inMinutes", { count: minutes })}</Badge>
      ) : (
        <Badge variant="outline">{t("session.phase.upcoming")}</Badge>
      )
    }
  }
}

/**
 * One session as a row: time, discipline, teacher and room, how full it is and
 * where it stands. The title links to the session when `href` is given.
 */
export function SessionCard({
  session,
  names,
  timeZone,
  now,
  href,
  next = false,
  showDate = false,
}: {
  session: SessionListItem
  names: SessionNames
  timeZone: string
  now: Date
  href?: string
  next?: boolean
  /** In lists spanning days, the date goes with the time. */
  showDate?: boolean
}) {
  const { i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? i18n.language
  const phase = sessionPhase(session, now)
  const title = names.title(session)
  const teacher = names.teacher(session.instructorId)
  const room = names.room(session)
  return (
    <div
      data-phase={phase}
      data-next={next || undefined}
      className={cn(
        "grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto]",
        phase === "ended" && "text-muted-foreground",
        next && "bg-muted/50"
      )}
    >
      <div className="flex flex-col text-sm tabular-nums">
        {showDate ? (
          <span className="text-xs text-muted-foreground">
            {formatSessionTime(session.startsAt, timeZone, locale, {
              day: "numeric",
              month: "short",
            })}
          </span>
        ) : null}
        <b className="font-medium text-foreground">
          {formatSessionTime(session.startsAt, timeZone, locale)}
        </b>
        <span className="text-muted-foreground">
          {formatSessionTime(session.endsAt, timeZone, locale)}
        </span>
      </div>
      <div className="flex min-w-0 flex-col">
        <h3
          className={cn(
            "truncate font-medium",
            phase === "cancelled" && "line-through"
          )}
        >
          {href === undefined ? (
            title
          ) : (
            <Link href={href} className="hover:underline">
              {title}
            </Link>
          )}
        </h3>
        <p className="truncate text-sm text-muted-foreground">
          {[teacher, room].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="col-start-2 flex items-center gap-3 sm:col-start-auto sm:justify-end">
        {phase === "cancelled" ? null : (
          <CapacityMeter booked={session.booked} capacity={session.capacity} />
        )}
        <SessionPhaseBadge session={session} now={now} next={next} />
      </div>
    </div>
  )
}
