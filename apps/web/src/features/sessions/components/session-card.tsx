import type { Session, SessionListItem } from "@workspace/contracts/schedule"
import { cn } from "cn"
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
  className,
}: {
  session: Session
  now: Date
  /** The next session of the day gets the countdown. */
  next?: boolean
  className?: string
}) {
  const { t } = useTranslation("center")
  const phase = sessionPhase(session, now)
  const soft = cn("text-muted-foreground", className)
  switch (phase) {
    case "cancelled":
      return (
        <Badge variant="secondary" className={soft}>
          {t("session.phase.cancelled")}
        </Badge>
      )
    case "ended":
      return (
        <Badge variant="secondary" className={soft}>
          {t("session.phase.ended")}
        </Badge>
      )
    case "live":
      return <Badge className={className}>{t("session.phase.live")}</Badge>
    default: {
      const minutes = minutesUntil(session, now)
      return next && minutes <= 120 ? (
        <Badge className={className}>
          {t("session.phase.inMinutes", { count: minutes })}
        </Badge>
      ) : (
        <Badge variant="outline" className={className}>
          {t("session.phase.upcoming")}
        </Badge>
      )
    }
  }
}

/**
 * One session of the day's program (the target's `.slot`): start and end, the class,
 * its teacher and room, how full it is and where it stands. A session that ended is
 * faded and the next one is marked.
 */
export function SessionCard({
  session,
  names,
  timeZone,
  now,
  next = false,
}: {
  session: SessionListItem
  names: SessionNames
  timeZone: string
  now: Date
  next?: boolean
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const phase = sessionPhase(session, now)
  // A session that ended is faded, as the target's `.slot.done`; its text keeps
  // its contrast and only the shapes fade.
  const ended = phase === "ended"
  const share = Math.min(
    100,
    Math.round((session.booked / session.capacity) * 100)
  )
  return (
    <li
      data-phase={phase}
      data-next={next || undefined}
      className={cn(
        "grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-4 border-t px-5 py-4 first:border-t-0 min-[56.3125rem]:grid-cols-[4rem_minmax(0,1fr)_auto]",
        next && "bg-accent"
      )}
    >
      <div className="tabular-nums">
        <b
          className={cn(
            "block text-base/[1.2] font-semibold",
            ended && "text-muted-foreground"
          )}
        >
          {formatSessionTime(session.startsAt, timeZone, locale)}
        </b>
        <span className="text-xs/normal text-muted-foreground">
          {formatSessionTime(session.endsAt, timeZone, locale)}
        </span>
      </div>
      <div>
        <h3
          className={cn(
            "font-medium",
            ended && "text-muted-foreground",
            phase === "cancelled" && "line-through"
          )}
        >
          {names.title(session)}
        </h3>
        <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
          {[names.teacherShort(session.instructorId), names.room(session)]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>
      <div className="col-start-2 flex items-center gap-3 min-[56.3125rem]:col-start-auto">
        <div className="grid w-30 justify-items-end gap-1 text-xs/normal text-muted-foreground tabular-nums">
          <span aria-hidden>
            {session.booked} / {session.capacity}
          </span>
          <span className="sr-only">
            {t("session.capacityOf", {
              booked: session.booked,
              capacity: session.capacity,
            })}
          </span>
          <div
            aria-hidden
            className={cn(
              "h-1 w-full overflow-hidden rounded-full bg-muted",
              ended && "opacity-60"
            )}
          >
            <i
              className="block h-full rounded-full bg-primary"
              style={{ width: `${share}%` }}
            />
          </div>
        </div>
        <SessionPhaseBadge
          session={session}
          now={now}
          next={next}
          className={cn("min-w-25", ended && "bg-secondary/60")}
        />
      </div>
    </li>
  )
}
