import FullCalendar, {
  type EventChangeInfo,
  type EventDisplayInfo,
  type EventInput,
} from "@fullcalendar/react"
import interaction from "@fullcalendar/react/interaction"
import enLocale from "@fullcalendar/react/locales/en-gb"
import trLocale from "@fullcalendar/react/locales/tr"
import monarch from "@fullcalendar/react/themes/monarch"
import timeGrid from "@fullcalendar/react/timegrid"

import { cn } from "@workspace/ui/lib/utils"

/** One session as the calendar draws it. */
export interface CalendarSession {
  id: string
  title: string
  /** Room and teacher, under the title. */
  detail: string
  startsAt: string
  endsAt: string
  editable: boolean
  cancelled: boolean
  draft: boolean
  clashing: boolean
}

/** The body of one session block: time, title, room and teacher, draft state. */
function sessionBody(
  byId: ReadonlyMap<string, CalendarSession>,
  draftLabel: string,
  clashLabel: string,
  cancelledLabel: string
) {
  return ({ event, timeText }: EventDisplayInfo) => {
    const s = byId.get(event.id)
    if (!s) return null
    return (
      <span className="flex min-w-0 flex-col gap-0.5 overflow-hidden px-1 py-0.5 text-xs leading-tight">
        <span className="font-medium tabular-nums">
          {s.cancelled ? `${timeText} · ${cancelledLabel}` : timeText}
        </span>
        <span
          className={cn(
            "truncate font-medium",
            s.cancelled && "text-muted-foreground line-through"
          )}
        >
          {s.title}
        </span>
        <span className="truncate text-muted-foreground">{s.detail}</span>
        {s.clashing ? (
          <span className="text-destructive">{clashLabel}</span>
        ) : s.draft ? (
          <span className="text-primary">{draftLabel}</span>
        ) : null}
      </span>
    )
  }
}

/** The instant FullCalendar gives back, in UTC. */
function utcOf(value: Date | null, fallback: string) {
  return value ? value.toISOString() : fallback
}

/**
 * Ders programı grid (T19): a week or a day in the center's time zone. Moving and
 * resizing snap to 15 minutes and only report the new times; the page keeps them
 * as drafts until they are saved.
 */
export function SessionCalendar({
  view,
  date,
  timeZone,
  locale,
  sessions,
  editable,
  draftLabel,
  clashLabel,
  cancelledLabel,
  onMove,
  onOpen,
  onPick,
}: {
  view: "week" | "day"
  /** The first day shown, as YYYY-MM-DD at the center. */
  date: string
  timeZone: string
  locale: string
  sessions: readonly CalendarSession[]
  editable: boolean
  draftLabel: string
  clashLabel: string
  /** Added after the time of a cancelled session. */
  cancelledLabel: string
  onMove: (id: string, startsAt: string, endsAt: string) => void
  onOpen: (id: string) => void
  /** An empty slot was picked: offer a new session there. */
  onPick: (startsAt: string) => void
}) {
  const events: EventInput[] = sessions.map((s) => ({
    id: s.id,
    title: s.title,
    start: s.startsAt,
    end: s.endsAt,
    editable: editable && s.editable,
  }))
  const byId = new Map(sessions.map((s) => [s.id, s]))
  const moved = ({ event, oldEvent }: EventChangeInfo) => {
    onMove(
      event.id,
      utcOf(event.start, oldEvent.start?.toISOString() ?? ""),
      utcOf(event.end, oldEvent.end?.toISOString() ?? "")
    )
  }

  return (
    <div className="studio-calendar">
      <FullCalendar
        // A new range or view starts a fresh grid; the props are not live.
        key={`${view}-${date}`}
        plugins={[timeGrid, interaction, monarch]}
        locales={[trLocale, enLocale]}
        locale={locale.startsWith("tr") ? "tr" : "en-gb"}
        timeZone={timeZone}
        initialView={view === "week" ? "timeGridWeek" : "timeGridDay"}
        initialDate={date}
        headerToolbar={false}
        firstDay={1}
        allDaySlot={false}
        nowIndicator
        slotMinTime="07:00:00"
        slotMaxTime="24:00:00"
        scrollTime="16:00:00"
        snapDuration="00:15:00"
        height="auto"
        editable={editable}
        eventDurationEditable={editable}
        selectable={editable}
        selectMirror
        events={events}
        eventDrop={moved}
        eventResize={moved}
        eventClick={({ event, jsEvent }) => {
          jsEvent.preventDefault()
          onOpen(event.id)
        }}
        select={({ start, view: grid }) => {
          grid.calendar.unselect()
          onPick(start.toISOString())
        }}
        eventClass={({ event }) => {
          const s = byId.get(event.id)
          return cn(
            "rounded-md border text-card-foreground",
            // A cancelled session stays on the grid, unfilled (reference: .ev.cx).
            s?.cancelled && "bg-transparent",
            s?.draft && "border-dashed border-primary",
            s?.clashing && "border-destructive bg-destructive/10"
          )
        }}
        eventContent={sessionBody(byId, draftLabel, clashLabel, cancelledLabel)}
      />
    </div>
  )
}
