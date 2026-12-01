import FullCalendar, {
  type EventChangeInfo,
  type EventDisplayInfo,
  type EventInput,
} from "@fullcalendar/react"
import interaction from "@fullcalendar/react/interaction"
import timeGrid from "@fullcalendar/react/timegrid"
import { useEffect, useRef } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { firstWeekday, regionalLocale } from "../api/center-day"
import { studioCalendarTheme } from "./calendar-theme"

/** One session as the calendar draws it (the target's `.ev`). */
export interface CalendarSession {
  id: string
  title: string
  /** The room's name, first on the meta line. */
  room: string
  /** The teacher's initials, at the top end ("EK"). */
  initials: string
  teacher: string
  startsAt: string
  endsAt: string
  booked: number
  capacity: number
  /** Can be moved and resized: upcoming and not cancelled. */
  editable: boolean
  past: boolean
  cancelled: boolean
  /** A one-place lesson, drawn with a double start edge. */
  private: boolean
  draft: boolean
  clashing: boolean
  /** "14:30 - 15:30" at the center. */
  time: string
  /** The name a screen reader reads: "Salsa orta, Cum 18:00 - 19:00, Salon A". */
  label: string
  /** Why the teacher cannot give it then ("Elif izinli (Yıllık izin)."), if they cannot. */
  unavailable?: string
}

/** A workshop or practice night beside the sessions (target `.ev.eve`, Ö1). */
export interface CalendarOuting {
  id: string
  title: string
  startsAt: string
  endsAt: string
  /** "14:30 - 15:30" at the center. */
  time: string
  /** The room's name, or "Dışarıda" for one held outside. */
  place: string
  past: boolean
  cancelled: boolean
  /** Overlaps a session in its room. */
  clashing: boolean
}

/** Hours the filtered teacher cannot teach, shaded (target `.cal-na`). */
export interface CalendarShade {
  startsAt: string
  endsAt: string
  /** "İzinli: Yıllık izin" or "Uygun değil" over a whole day; none over part of one. */
  label: string | null
}

export interface CalendarLabels {
  cancelled: string
  full: string
  /** Added to an unsaved block's name ("…, taslak"). */
  draft?: string
  /** "Etkinlik", the badge of an event. */
  event?: string
  /** "Etkinlik: Çarşamba Salsa Pratiği", read for an event. */
  eventLabel?: (title: string) => string
  /** " · Salon çakışması" after an event's room. */
  roomClash?: string
}

/** Events and shades share the grid with the sessions; their ids say which they are. */
const outingPrefix = "outing:"
const shadePrefix = "shade:"
const noOutings: readonly CalendarOuting[] = []
const noShades: readonly CalendarShade[] = []

/** The label over a shaded day ("İzinli: Yıllık izin"). */
function shadeLabel({ event }: EventDisplayInfo) {
  return event.title === "" ? null : (
    <span className="sc-na-label">{event.title}</span>
  )
}

const minutes = (iso: string) => Date.parse(iso) / 60_000

/** A grid day as the center writes it. */
function formatDay(
  date: Date,
  timeZone: string,
  locale: string,
  options: Intl.DateTimeFormatOptions
) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date)
}

/** The body of one session block (target `.ev`): time, title, room and places, teacher. */
/** The day header, "Pzt" over a bold "2" (target `.cal-h`). */
function dayHeader(timeZone: string, locale: string) {
  return ({ date: day }: { date: Date }) => (
    <>
      {formatDay(day, timeZone, locale, { weekday: "short" })}
      <br />
      <b>{formatDay(day, timeZone, locale, { day: "numeric" })}</b>
    </>
  )
}

function outingBody(o: CalendarOuting, labels: CalendarLabels) {
  const short = minutes(o.endsAt) - minutes(o.startsAt) < 45
  return (
    <span className="ev-body">
      <span className="sr-only">{labels.eventLabel?.(o.title) ?? o.title}</span>
      <span className="ev-tm" aria-hidden>
        {o.cancelled ? `${o.time} · ${labels.cancelled}` : o.time}
      </span>
      <span className="ev-tt" aria-hidden>
        {o.title}
      </span>
      {short ? null : (
        <span className="ev-mt" aria-hidden>
          <span className="ev-badge">{labels.event}</span>
          {o.place}
          {o.clashing ? labels.roomClash : null}
        </span>
      )}
    </span>
  )
}

function sessionBody(
  byId: ReadonlyMap<string, CalendarSession>,
  outings: ReadonlyMap<string, CalendarOuting>,
  labels: CalendarLabels
) {
  return ({ event }: EventDisplayInfo) => {
    const outing = outings.get(event.id)
    if (outing) return outingBody(outing, labels)
    const s = byId.get(event.id)
    if (!s) return null
    const short = minutes(s.endsAt) - minutes(s.startsAt) < 45
    const full = s.booked >= s.capacity
    return (
      <span data-session-id={s.id} className="ev-body">
        <span className="sr-only">
          {s.draft && labels.draft !== undefined
            ? `${s.label}, ${labels.draft}`
            : s.label}
        </span>
        <span className="ev-tm" aria-hidden>
          {s.cancelled ? `${s.time} · ${labels.cancelled}` : s.time}
        </span>
        <span className="ev-tt" aria-hidden>
          {s.title}
        </span>
        {short ? null : (
          <span className="ev-mt" aria-hidden>
            {s.room}
            {s.cancelled ? null : (
              <>
                {" · "}
                <span className="ev-bar" aria-hidden>
                  <i
                    style={{
                      width: `${String(Math.round((s.booked / s.capacity) * 100))}%`,
                    }}
                  />
                </span>
                {`${String(s.booked)}/${String(s.capacity)}`}
              </>
            )}
            {full && !s.cancelled ? (
              <>
                {" "}
                <span className="ev-badge">{labels.full}</span>
              </>
            ) : null}
          </span>
        )}
        <span
          className="ev-co"
          title={
            s.unavailable === undefined
              ? s.teacher
              : `${s.teacher}: ${s.unavailable}`
          }
          aria-hidden
        >
          {s.initials}
        </span>
      </span>
    )
  }
}

/**
 * Ders programı grid (T19, target `.cal`): a week or a day in the center's time zone, 08:00
 * to 22:00, 56 px an hour. Moving and resizing snap to 15 minutes and only report the new
 * times; the page keeps them as drafts until they are saved. FullCalendar keeps its own
 * table semantics (S15); the look is the target's (`calendar-theme.ts`, `calendar.css`).
 */
export function SessionCalendar({
  view,
  date,
  timeZone,
  locale,
  now,
  sessions,
  outings = noOutings,
  shades = noShades,
  editable,
  labels,
  onMove,
  onOpen,
  onRefuse,
  onSessionKey,
}: {
  view: "week" | "day"
  /** The first day shown, as YYYY-MM-DD at the center. */
  date: string
  timeZone: string
  locale: string
  now: Date
  sessions: readonly CalendarSession[]
  outings?: readonly CalendarOuting[]
  shades?: readonly CalendarShade[]
  editable: boolean
  labels: CalendarLabels
  onMove: (id: string, startsAt: string, endsAt: string) => void
  onOpen: (id: string) => void
  /** A drop was refused because it lands in the past. */
  onRefuse: () => void
  /** A key pressed on a session block; true when it was handled. */
  onSessionKey: (id: string, event: KeyboardEvent) => boolean
}) {
  const frame = useRef<HTMLDivElement>(null)
  const onKey = useRef(onSessionKey)
  useEffect(() => {
    onKey.current = onSessionKey
  })
  // FullCalendar draws the session blocks; their keys are read where they bubble to.
  useEffect(() => {
    const element = frame.current
    if (!element) return undefined
    const listener = (event: KeyboardEvent) => {
      if (!(event.target instanceof HTMLElement)) return
      const id = event.target
        .querySelector("[data-session-id]")
        ?.getAttribute("data-session-id")
      if (id && onKey.current(id, event)) event.preventDefault()
    }
    element.addEventListener("keydown", listener)
    return () => {
      element.removeEventListener("keydown", listener)
    }
  }, [])

  const events: EventInput[] = [
    ...sessions.map((s) => ({
      id: s.id,
      title: s.label,
      start: s.startsAt,
      end: s.endsAt,
      editable: editable && s.editable,
    })),
    ...outings.map((o) => ({
      id: `${outingPrefix}${o.id}`,
      title: o.title,
      start: o.startsAt,
      end: o.endsAt,
      editable: false,
      // It opens on Etkinlikler, which is not drawn yet; until then it is read, not pressed.
      interactive: false,
    })),
    ...shades.map((shade, index) => ({
      id: `${shadePrefix}${String(index)}`,
      title: shade.label ?? "",
      start: shade.startsAt,
      end: shade.endsAt,
      display: "background",
    })),
  ]
  const byId = new Map(sessions.map((s) => [s.id, s]))
  const outingsById = new Map(outings.map((o) => [`${outingPrefix}${o.id}`, o]))
  const moved = ({ event, oldEvent, revert }: EventChangeInfo) => {
    const start = event.start?.toISOString() ?? oldEvent.start?.toISOString()
    const end = event.end?.toISOString() ?? oldEvent.end?.toISOString()
    if (!start || !end) return
    if (Date.parse(start) < now.getTime()) {
      revert()
      onRefuse()
      return
    }
    onMove(event.id, start, end)
  }

  return (
    <div ref={frame} className="studio-calendar" data-view={view}>
      <FullCalendar
        // A new range or view starts a fresh grid; the props are not live.
        key={`${view}-${date}`}
        plugins={[timeGrid, interaction, studioCalendarTheme]}
        locale={locale.startsWith("tr") ? "tr" : "en-gb"}
        timeZone={timeZone}
        now={now.toISOString()}
        initialView={view === "week" ? "timeGridWeek" : "timeGridDay"}
        initialDate={date}
        headerToolbar={false}
        firstDay={firstWeekday(regionalLocale(locale))}
        allDaySlot={false}
        nowIndicator
        slotMinTime="08:00:00"
        slotMaxTime="22:00:00"
        slotDuration="01:00:00"
        snapDuration="00:15:00"
        slotEventOverlap={false}
        slotMinHeight={56}
        dayHeaderContent={dayHeader(timeZone, locale)}
        height="auto"
        editable={editable}
        eventDurationEditable={editable}
        eventStartEditable={editable}
        events={events}
        eventDrop={moved}
        eventResize={moved}
        eventClick={({ event, jsEvent }) => {
          jsEvent.preventDefault()
          // An event opens on Etkinlikler, which is not drawn yet.
          if (byId.has(event.id)) onOpen(event.id)
        }}
        eventClass={({ event }) => {
          const o = outingsById.get(event.id)
          if (o)
            return cn(
              "ev ev-eve",
              o.past && "ev-past",
              o.cancelled && "ev-cx",
              o.clashing && "ev-bad"
            )
          const s = byId.get(event.id)
          return cn(
            "ev",
            s?.past && "ev-past",
            s?.cancelled && "ev-cx",
            s?.private && "ev-priv",
            s?.draft && "ev-draft",
            s?.clashing && "ev-bad",
            s?.unavailable !== undefined && "ev-na"
          )
        }}
        eventContent={sessionBody(byId, outingsById, labels)}
        backgroundEventColor="transparent"
        backgroundEventClass="sc-na"
        backgroundEventContent={shadeLabel}
      />
    </div>
  )
}
