import type { CalendarDate } from "@internationalized/date"
import { useMutation, useQuery } from "@tanstack/react-query"
import type {
  InstructorSchedule,
  SessionListItem,
  StudioEvent,
} from "@workspace/contracts/schedule"
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useRefusalText } from "@/lib/refusal"
import { useNow } from "@/lib/use-now"

import {
  clashingDrafts,
  draftChanges,
  placed,
  type SessionDraft,
} from "../api/calendar-drafts"
import { calendarSessionOf, hoursOf } from "../api/calendar-session"
import {
  centerToday,
  centerWindow,
  localParts,
  regionalLocale,
  weekStart,
} from "../api/center-day"
import { formatSessionTime } from "../api/format-session-time"
import {
  roomsQuery,
  teachersQuery,
  useSessionNames,
  type SessionNames,
} from "../api/lookups"
import { outingsOf, shadesOf } from "../api/program-overlays"
import {
  eventsQuery,
  instructorSchedulesQuery,
  sessionsQuery,
  updateSessionsMutation,
} from "../api/queries"
import { teachingIssue } from "../api/teaching"
import { AddSessionsSheet } from "../components/add-sessions-sheet"
import {
  SaveChangesDialog,
  type SaveScope,
} from "../components/save-changes-dialog"
import { Segment } from "../components/program-parts"
import { SessionCalendar } from "../components/session-calendar"
import { SessionSummarySheet } from "../components/session-summary-sheet"
import { useTeachingText } from "../components/use-teaching-text"

type View = "week" | "day"

/** 15 minutes, the step of a keyboard move (target `SNAP`). */
const step = 15 * 60_000
const dayMs = 24 * 60 * 60_000

/** "2 - 8 Kasım 2026", "30 Kasım - 6 Aralık 2026" or "4 Kasım 2026, Çar" (target `#cal-range`). */
function rangeText(
  first: CalendarDate,
  days: number,
  timeZone: string,
  locale: string
) {
  const at = (day: CalendarDate, options: Intl.DateTimeFormatOptions) =>
    formatSessionTime(
      day.toDate(timeZone).toISOString(),
      timeZone,
      locale,
      options
    )
  const year = String(first.add({ days: days - 1 }).year)
  if (days === 1)
    return `${at(first, { day: "numeric", month: "long" })} ${String(first.year)}, ${at(first, { weekday: "short" })}`
  const last = first.add({ days: 6 })
  return last.month === first.month
    ? `${String(first.day)} - ${at(last, { day: "numeric", month: "long" })} ${year}`
    : `${at(first, { day: "numeric", month: "long" })} - ${at(last, { day: "numeric", month: "long" })} ${year}`
}

/**
 * Ders programı (T19, target `program`): the week or one day of a center's sessions.
 * Dragging, resizing and Shift + arrows (S9) keep the change as a draft; the bar under the
 * grid saves or undoes every draft at once, and a draft that overlaps a session in the same
 * room cannot be saved.
 */
export function CalendarPage({ scope }: { scope: CenterScope }) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { center, organizationId, binding, isManager } = scope
  const canManage = isManager || binding.modules.includes("program")
  const now = useNow()
  const [shown, setView] = useState<View>("week")
  const [day, setDay] = useState<CalendarDate>(() =>
    centerToday(now, center.timeZone)
  )
  const [roomId, setRoomId] = useState("")
  const [instructorId, setInstructorId] = useState("")
  const [drafts, setDrafts] = useState<ReadonlyMap<string, SessionDraft>>(
    () => new Map()
  )
  const [opened, setOpened] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [notice, setNotice] = useState("")
  const [spoken, setSpoken] = useState("")
  const save = useMutation(updateSessionsMutation)
  const refusal = useRefusalText()

  const first = shown === "week" ? weekStart(day, regionalLocale(locale)) : day
  const days = shown === "week" ? 7 : 1
  const range = centerWindow(first, center.timeZone, days)
  const query = useQuery(sessionsQuery({ centerId: center.id, ...range }))
  const events =
    useQuery(eventsQuery({ centerId: center.id, ...range })).data?.items ?? []
  const schedules =
    useQuery(instructorSchedulesQuery(center.id)).data?.items ?? []
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const teachers =
    useQuery(teachersQuery(organizationId, center.id)).data?.items ?? []
  const names = useSessionNames(organizationId, center.id)
  const sessions = query.data?.items ?? []
  const openedSession = sessions.find((s) => s.id === opened)

  const toast = (text: string) => {
    setNotice(text)
  }
  useEffect(() => {
    if (notice === "") return undefined
    const timer = setTimeout(() => {
      setNotice("")
    }, 2600)
    return () => {
      clearTimeout(timer)
    }
  }, [notice])

  const move = (id: string, startsAt: string, endsAt: string) => {
    const next = new Map(drafts)
    const original = sessions.find((s) => s.id === id)
    if (original?.startsAt === startsAt && original.endsAt === endsAt) {
      next.delete(id)
    } else {
      next.set(id, { startsAt, endsAt })
    }
    setDrafts(next)
  }

  /** Shift + arrows on a session (S9): a day sideways, 15 minutes up or down. */
  const moveByKey = (id: string, event: KeyboardEvent) => {
    const session = sessions.find((s) => s.id === id)
    if (!session) return false
    if (event.key === "Enter" && !event.shiftKey) {
      openSession(id)
      return true
    }
    if (!event.shiftKey || !event.key.startsWith("Arrow")) return false
    if (!canManage || session.status === "cancelled") return true
    const at = placed(session, drafts)
    const shift =
      event.key === "ArrowUp"
        ? -step
        : event.key === "ArrowDown"
          ? step
          : shown === "week" && event.key === "ArrowLeft"
            ? -dayMs
            : shown === "week" && event.key === "ArrowRight"
              ? dayMs
              : 0
    const startsAt = new Date(Date.parse(at.startsAt) + shift).toISOString()
    const endsAt = new Date(Date.parse(at.endsAt) + shift).toISOString()
    const start = localParts(startsAt, center.timeZone)
    const end = localParts(endsAt, center.timeZone)
    const inWeek =
      start.date >= first.toString() &&
      start.date < first.add({ days }).toString()
    const inHours =
      start.time >= "08:00" && (end.time <= "22:00" || end.time === "00:00")
    if (
      shift === 0 ||
      !inWeek ||
      !inHours ||
      end.date !== start.date ||
      Date.parse(startsAt) < now.getTime() ||
      Date.parse(session.startsAt) < now.getTime()
    ) {
      toast(t("calendar.cannotMove"))
      setSpoken(t("calendar.cannotMove"))
      return true
    }
    move(id, startsAt, endsAt)
    const weekday = formatSessionTime(startsAt, center.timeZone, locale, {
      weekday: "short",
    })
    setSpoken(
      t("calendar.moved", {
        title: names.title(session),
        when: `${weekday} ${hoursOf(startsAt, endsAt, center.timeZone, locale)}`,
      })
    )
    // The grid draws the block again; focus follows it to its new place.
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(`[data-session-id="${id}"]`)
        ?.closest<HTMLElement>("[tabindex]")
        ?.focus()
    })
    return true
  }

  const openSession = (sessionId: string) => {
    setOpened(sessionId)
  }

  /** Saves every draft, a series from this week on when asked (target `#mv-ok`). */
  const saveDrafts = async (wanted: SaveScope, notify: boolean) => {
    setSaveError(null)
    const entries = [...drafts].map(([sessionId, draft]) => {
      const session = sessions.find((s) => s.id === sessionId)
      const reach: SaveScope =
        wanted === "following" && session?.seriesId != null
          ? "following"
          : "this"
      return { sessionId, draft, reach }
    })
    const results = await Promise.allSettled(
      entries.map(({ sessionId, draft, reach }) =>
        save.mutateAsync({
          sessionId,
          scope: reach,
          changes: draftChanges(draft, center.timeZone),
        })
      )
    )
    const left = new Map(drafts)
    let following = false
    results.forEach((result, index) => {
      const entry = entries[index]
      if (!entry) return
      if (result.status === "fulfilled") {
        left.delete(entry.sessionId)
        following ||= entry.reach === "following"
      } else setSaveError(refusal(result.reason))
    })
    const saved = drafts.size - left.size
    setDrafts(left)
    if (left.size === 0) setConfirming(false)
    if (saved > 0) {
      toast(
        (following
          ? t("program.save.doneFollowing", { count: saved })
          : t("program.save.done", { count: saved })) +
          (notify ? t("program.notified") : "")
      )
    }
  }

  return (
    <PageBody>
      <PageHeader
        title={t("calendar.title")}
        description={t("calendar.description")}
      >
        {canManage ? (
          <Button
            onPress={() => {
              setAdding(true)
            }}
          >
            <PlusIcon data-icon="inline-start" />
            {t("calendar.add")}
          </Button>
        ) : null}
      </PageHeader>
      <Card className="gap-0 overflow-hidden py-0">
        <div
          data-slot="toolbar"
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onPress={() => {
                setDay(centerToday(new Date(), center.timeZone))
              }}
            >
              {t("calendar.today")}
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label={t("calendar.previous")}
              onPress={() => {
                setDay(day.add({ days: -days }))
              }}
            >
              <ChevronLeftIcon className="rtl:rotate-180" />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label={t("calendar.next")}
              onPress={() => {
                setDay(day.add({ days }))
              }}
            >
              <ChevronRightIcon className="rtl:rotate-180" />
            </Button>
            <strong className="ms-2 font-semibold tabular-nums">
              {rangeText(first, days, center.timeZone, locale)}
            </strong>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              size="sm"
              className="w-38"
              aria-label={t("calendar.room")}
              value={roomId}
              onChange={(event) => {
                setRoomId(event.target.value)
              }}
            >
              <NativeSelectOption value="">
                {t("calendar.allRooms")}
              </NativeSelectOption>
              {rooms.map((r) => (
                <NativeSelectOption key={r.id} value={r.id}>
                  {r.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              size="sm"
              className="w-38"
              aria-label={t("calendar.instructor")}
              value={instructorId}
              onChange={(event) => {
                setInstructorId(event.target.value)
              }}
            >
              <NativeSelectOption value="">
                {t("calendar.allInstructors")}
              </NativeSelectOption>
              {teachers.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {names.teacherShort(p.id)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <fieldset
              aria-label={t("calendar.view")}
              className="inline-flex gap-0.5 rounded-lg bg-muted p-[3px]"
            >
              {(["week", "day"] as const).map((v) => (
                <Segment
                  key={v}
                  isSelected={shown === v}
                  onChange={() => {
                    setView(v)
                  }}
                >
                  {t(`calendar.${v}`)}
                </Segment>
              ))}
            </fieldset>
          </div>
        </div>
        {instructorId === "" ? null : (
          <TeacherWeek
            name={names.teacher(instructorId)}
            sessions={sessions.filter(
              (s) => s.instructorId === instructorId && s.status !== "cancelled"
            )}
            drafts={drafts}
            schedule={schedules.find((x) => x.personId === instructorId)}
            now={now}
            timeZone={center.timeZone}
          />
        )}
        <div
          data-slot="calendar"
          className="relative max-h-[calc(100vh-17rem)] min-h-88 overflow-auto border-t"
        >
          <QueryState query={query}>
            {({ items }) => (
              <Grid
                sessions={items.filter(
                  (s) =>
                    (roomId === "" || s.roomId === roomId) &&
                    (instructorId === "" || s.instructorId === instructorId)
                )}
                all={items}
                // A teacher's week shows their sessions only, without the events.
                events={instructorId === "" ? events : []}
                schedules={schedules}
                shaded={schedules.find((x) => x.personId === instructorId)}
                days={Array.from({ length: days }, (_, i) =>
                  first.add({ days: i })
                )}
                roomId={roomId}
                drafts={drafts}
                names={names}
                now={now}
                view={shown}
                date={first.toString()}
                timeZone={center.timeZone}
                locale={locale}
                editable={canManage}
                onMove={move}
                onOpen={openSession}
                onRefuse={() => {
                  toast(t("calendar.notPast"))
                }}
                onSessionKey={moveByKey}
              />
            )}
          </QueryState>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-b-xl border-t bg-muted/50 px-5 py-2.5 text-[0.8125rem] text-muted-foreground">
          <span>{t("calendar.hint")}</span>
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="h-2.5 w-3.5 rounded-[3px] border border-dashed border-foreground"
            />
            {t("calendar.draftKey")}
          </span>
        </div>
      </Card>
      {drafts.size > 0 ? (
        <SaveBar
          sessions={sessions}
          drafts={drafts}
          names={names}
          timeZone={center.timeZone}
          locale={locale}
          saving={save.isPending}
          onUndo={() => {
            setDrafts(new Map())
            toast(t("calendar.undone"))
          }}
          onSave={() => {
            setSaveError(null)
            setConfirming(true)
          }}
        />
      ) : null}
      {confirming ? (
        <SaveChangesDialog
          entries={sessions.flatMap((session) => {
            const draft = drafts.get(session.id)
            return draft
              ? [
                  {
                    session,
                    draft,
                    title: calendarSessionOf(session, {
                      names,
                      now,
                      timeZone: center.timeZone,
                      locale,
                    }).title,
                    room: names.room(session),
                  },
                ]
              : []
          })}
          timeZone={center.timeZone}
          locale={locale}
          saving={save.isPending}
          error={saveError}
          onClose={() => {
            setConfirming(false)
          }}
          onSave={(wanted, notify) => {
            void saveDrafts(wanted, notify)
          }}
        />
      ) : null}
      <div aria-live="polite" className="sr-only">
        {spoken}
      </div>
      {notice === "" ? null : (
        <div
          aria-live="polite"
          className="fixed inset-s-1/2 bottom-6 z-40 -translate-x-1/2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-[0_0.5rem_1.5rem_oklch(0_0_0/20%)] rtl:translate-x-1/2"
        >
          {notice}
        </div>
      )}
      {openedSession ? (
        <SessionSummarySheet
          key={openedSession.id}
          session={openedSession}
          title={
            calendarSessionOf(openedSession, {
              names,
              now,
              timeZone: center.timeZone,
              locale,
            }).title
          }
          pending={drafts.has(openedSession.id)}
          names={names}
          rooms={rooms}
          teachers={teachers}
          center={center}
          locale={locale}
          now={now}
          canManage={canManage}
          onClose={() => {
            setOpened(null)
          }}
          onDone={(text) => {
            setOpened(null)
            toast(text)
          }}
        />
      ) : null}
      {adding ? (
        <AddSessionsSheet
          center={center}
          names={names}
          rooms={rooms}
          teachers={teachers}
          locale={locale}
          now={now}
          onClose={() => {
            setAdding(false)
          }}
          onDone={(text, firstDay) => {
            setAdding(false)
            setDay(firstDay)
            toast(text)
          }}
        />
      ) : null}
    </PageBody>
  )
}

function Grid({
  sessions,
  all,
  events,
  schedules,
  shaded,
  days,
  roomId,
  drafts,
  names,
  now,
  timeZone,
  locale,
  ...calendar
}: {
  sessions: readonly SessionListItem[]
  all: readonly SessionListItem[]
  events: readonly StudioEvent[]
  schedules: readonly InstructorSchedule[]
  /** The filtered teacher, whose hours away are shaded. */
  shaded: InstructorSchedule | undefined
  days: readonly CalendarDate[]
  roomId: string
  drafts: ReadonlyMap<string, SessionDraft>
  names: SessionNames
  now: Date
  view: View
  date: string
  timeZone: string
  locale: string
  editable: boolean
  onMove: (id: string, startsAt: string, endsAt: string) => void
  onOpen: (id: string) => void
  onRefuse: () => void
  onSessionKey: (id: string, event: KeyboardEvent) => boolean
}) {
  const { t } = useTranslation("center")
  const teachingText = useTeachingText()
  const clashing = clashingDrafts(all, drafts)
  const frame = useRef<HTMLDivElement>(null)
  // The grid opens at 09:00, as the target scrolls to it (`(9 - H0) * 56 - 8`).
  useEffect(() => {
    const scroller = frame.current?.closest("[data-slot='calendar']")
    if (scroller) scroller.scrollTop = 48
  }, [])
  return (
    <div ref={frame}>
      <SessionCalendar
        {...calendar}
        now={now}
        timeZone={timeZone}
        locale={locale}
        labels={{
          cancelled: t("calendar.cancelled"),
          full: t("calendar.full"),
          draft: t("calendar.draftLabel"),
          event: t("calendar.event"),
          eventLabel: (title) => t("calendar.eventLabel", { title }),
          roomClash: t("calendar.roomClash"),
        }}
        sessions={sessions.map((s) => {
          const at = placed(s, drafts)
          const drawn = calendarSessionOf(s, {
            names,
            now,
            timeZone,
            locale,
            at,
            draft: drafts.has(s.id),
            clashing: clashing.has(s.id),
          })
          // A session its teacher cannot give then is outlined (target `.ev.na`).
          const issue =
            drawn.past || drawn.cancelled
              ? null
              : teachingIssue(
                  schedules.find((x) => x.personId === s.instructorId),
                  at.startsAt,
                  at.endsAt,
                  timeZone
                )
          return issue
            ? {
                ...drawn,
                unavailable: teachingText(
                  drawn.teacher.split(" ")[0] ?? "",
                  issue
                ),
              }
            : drawn
        })}
        outings={outingsOf(events, {
          sessions: all,
          drafts,
          roomId,
          now,
          timeZone,
          locale,
          roomName: (id) => names.room({ roomId: id }),
          outside: t("calendar.outside"),
        })}
        shades={shadesOf(shaded, days, timeZone, {
          leave: (reason) => t("calendar.onLeave", { reason }),
          off: t("calendar.unavailable"),
        })}
      />
    </div>
  )
}

/**
 * The filtered teacher's week (target `#cal-cs`): sessions and hours, and how many fall
 * outside their availability or leave.
 */
function TeacherWeek({
  name,
  sessions,
  drafts,
  schedule,
  now,
  timeZone,
}: {
  name: string
  sessions: readonly SessionListItem[]
  drafts: ReadonlyMap<string, SessionDraft>
  schedule: InstructorSchedule | undefined
  now: Date
  timeZone: string
}) {
  const { t } = useTranslation("center")
  const placedAll = sessions.map((s) => placed(s, drafts))
  const minutes = placedAll.reduce(
    (sum, at) =>
      sum +
      Math.round((Date.parse(at.endsAt) - Date.parse(at.startsAt)) / 60_000),
    0
  )
  const outside = placedAll.filter(
    (at) =>
      Date.parse(at.endsAt) > now.getTime() &&
      teachingIssue(schedule, at.startsAt, at.endsAt, timeZone) !== null
  ).length
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const duration =
    rest === 0
      ? t("calendar.hours", { hours })
      : t("calendar.hoursMinutes", { hours, minutes: rest })
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t px-5 py-2 text-[0.8125rem] text-muted-foreground">
      <span>
        <b className="font-medium text-foreground">{name}</b>
      </span>
      <span className="tabular-nums">
        {t("calendar.weekLoad", { count: sessions.length, duration })
          .split(/<b>(.*?)<\/b>/)
          // Every second part was inside <b>: the numbers, set in the text colour.
          .map((part, index) =>
            index % 2 === 1 ? (
              <b
                key={part + String(index)}
                className="font-medium text-foreground"
              >
                {part}
              </b>
            ) : (
              part
            )
          )}
      </span>
      {outside > 0 ? (
        <span className="text-destructive tabular-nums">
          {t("calendar.outOfHours", { count: outside })}
        </span>
      ) : (
        <span>{t("calendar.allFit")}</span>
      )}
    </div>
  )
}

function SaveBar({
  sessions,
  drafts,
  names,
  timeZone,
  locale,
  saving,
  onUndo,
  onSave,
}: {
  sessions: readonly SessionListItem[]
  drafts: ReadonlyMap<string, SessionDraft>
  names: SessionNames
  timeZone: string
  locale: string
  saving: boolean
  onUndo: () => void
  onSave: () => void
}) {
  const { t } = useTranslation("center")
  const clash = firstClash(sessions, drafts, names, timeZone, locale)
  const members = sessions
    .filter((s) => drafts.has(s.id))
    .reduce((sum, s) => sum + s.booked, 0)
  const message =
    clash === null
      ? t("calendar.changes", { count: drafts.size, members })
      : t("calendar.clashAt", clash)
  return (
    <section
      aria-label={t("calendar.unsaved")}
      className="sticky bottom-4 z-20 mx-auto mt-4 flex w-fit max-w-full flex-wrap items-center gap-6 rounded-xl border bg-popover py-2.5 ps-4 pe-3 text-popover-foreground shadow-[0_0.5rem_1.75rem_oklch(0_0_0/18%)]"
    >
      <span
        className={
          clash === null
            ? "text-[0.8125rem] text-foreground"
            : "text-[0.8125rem] text-destructive"
        }
      >
        {message}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onPress={onUndo}
          isDisabled={saving}
        >
          {t("calendar.undo")}
        </Button>
        <Button
          size="sm"
          onPress={onSave}
          isDisabled={drafts.size === 0 || clash !== null || saving}
        >
          {t("calendar.save")}
        </Button>
      </div>
    </section>
  )
}

/** The first overlap of a draft in its room, for "Salon A, Cum 18:00: … çakışıyor". */
function firstClash(
  sessions: readonly SessionListItem[],
  drafts: ReadonlyMap<string, SessionDraft>,
  names: SessionNames,
  timeZone: string,
  locale: string
): { room: string; when: string; a: string; b: string } | null {
  const clashing = clashingDrafts(sessions, drafts)
  const live = sessions.filter((s) => s.status === "scheduled")
  for (const id of clashing) {
    const session = live.find((s) => s.id === id)
    if (!session) continue
    const mine = placed(session, drafts)
    const other = live.find((o) => {
      if (o.id === id || o.roomId !== session.roomId) return false
      const theirs = placed(o, drafts)
      return theirs.startsAt < mine.endsAt && mine.startsAt < theirs.endsAt
    })
    if (!other) continue
    const theirs = placed(other, drafts)
    const at = mine.startsAt > theirs.startsAt ? mine.startsAt : theirs.startsAt
    return {
      room: names.room(session),
      when: formatSessionTime(at, timeZone, locale, {
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      a: names.title(other),
      b: names.title(session),
    }
  }
  return null
}
