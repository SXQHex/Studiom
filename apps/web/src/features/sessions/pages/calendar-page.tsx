import type { CalendarDate } from "@internationalized/date"
import { useMutation, useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { SessionListItem } from "@workspace/contracts/schedule"
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { Toggle } from "@workspace/ui/components/toggle"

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
import { centerToday, centerWindow, weekStart } from "../api/center-day"
import { localParts } from "../api/forms"
import { formatSessionTime } from "../api/format-session-time"
import {
  roomsQuery,
  teachersQuery,
  useSessionNames,
  type SessionNames,
} from "../api/lookups"
import { sessionsQuery, updateSessionsMutation } from "../api/queries"
import { SessionCalendar } from "../components/session-calendar"
import { NewSessionDialog } from "../components/session-form"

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
  const navigate = useNavigate()
  const [shown, setView] = useState<View>("week")
  const [day, setDay] = useState<CalendarDate>(() =>
    centerToday(now, center.timeZone)
  )
  const [roomId, setRoomId] = useState("")
  const [instructorId, setInstructorId] = useState("")
  const [drafts, setDrafts] = useState<ReadonlyMap<string, SessionDraft>>(
    () => new Map()
  )
  const [creating, setCreating] = useState<{
    date: string
    startTime: string
    roomId?: string
  } | null>(null)
  const [failed, setFailed] = useState<string[]>([])
  const [notice, setNotice] = useState("")
  const [spoken, setSpoken] = useState("")
  const save = useMutation(updateSessionsMutation)
  const refusal = useRefusalText()

  const first = shown === "week" ? weekStart(day) : day
  const days = shown === "week" ? 7 : 1
  const query = useQuery(
    sessionsQuery({
      centerId: center.id,
      ...centerWindow(first, center.timeZone, days),
    })
  )
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const teachers =
    useQuery(teachersQuery(organizationId, center.id)).data?.items ?? []
  const names = useSessionNames(organizationId, center.id)
  const sessions = query.data?.items ?? []

  const toast = (text: string) => {
    setNotice(text)
  }
  useEffect(() => {
    if (notice === "") return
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
    void navigate({
      to: "/management/center/program/sessions/$sessionId",
      params: { sessionId },
    })
  }

  const saveDrafts = async () => {
    const entries = [...drafts]
    const results = await Promise.allSettled(
      entries.map(([sessionId, draft]) =>
        save.mutateAsync({
          sessionId,
          scope: "this",
          changes: draftChanges(draft, center.timeZone),
        })
      )
    )
    const left = new Map(drafts)
    const reasons: string[] = []
    results.forEach((result, index) => {
      const [sessionId] = entries[index] ?? []
      if (result.status === "fulfilled" && sessionId) left.delete(sessionId)
      else if (result.status === "rejected")
        reasons.push(refusal(result.reason))
    })
    setDrafts(left)
    setFailed(reasons)
    const saved = entries.length - left.size
    if (saved > 0) toast(t("calendar.saved", { count: saved }))
  }

  return (
    <PageBody>
      <PageHeader title={t("calendar.title")} description={t("calendar.description")}>
        {canManage ? (
          <Button
            onPress={() => {
              setCreating({ date: day.toString(), startTime: "18:00" })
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
            <div
              role="group"
              aria-label={t("calendar.view")}
              className="inline-flex gap-0.5 rounded-lg bg-muted p-[3px]"
            >
              {(["week", "day"] as const).map((v) => (
                <Toggle
                  key={v}
                  isSelected={shown === v}
                  onChange={() => {
                    setView(v)
                  }}
                  className="h-7.5 rounded-md px-3 text-muted-foreground hover:bg-transparent aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-[0_1px_2px_oklch(0_0_0/8%)]"
                >
                  {t(`calendar.${v}`)}
                </Toggle>
              ))}
            </div>
          </div>
        </div>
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
                onPick={(startsAt) => {
                  const { date, time } = localParts(startsAt, center.timeZone)
                  setCreating({
                    date,
                    startTime: time,
                    ...(roomId === "" ? {} : { roomId }),
                  })
                }}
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
      {drafts.size > 0 || failed.length > 0 ? (
        <SaveBar
          sessions={sessions}
          drafts={drafts}
          names={names}
          timeZone={center.timeZone}
          locale={locale}
          failed={failed}
          saving={save.isPending}
          onUndo={() => {
            setDrafts(new Map())
            setFailed([])
            toast(t("calendar.undone"))
          }}
          onSave={() => {
            void saveDrafts()
          }}
        />
      ) : null}
      <div aria-live="polite" className="sr-only">
        {spoken}
      </div>
      {notice === "" ? null : (
        <div
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-[0_0.5rem_1.5rem_oklch(0_0_0/20%)]"
        >
          {notice}
        </div>
      )}
      {creating ? (
        <NewSessionDialog
          center={center}
          isOpen
          initial={creating}
          onOpenChange={(open) => {
            if (!open) setCreating(null)
          }}
        />
      ) : null}
    </PageBody>
  )
}

function Grid({
  sessions,
  all,
  drafts,
  names,
  now,
  timeZone,
  locale,
  ...calendar
}: {
  sessions: readonly SessionListItem[]
  all: readonly SessionListItem[]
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
  onPick: (startsAt: string) => void
  onRefuse: () => void
  onSessionKey: (id: string, event: KeyboardEvent) => boolean
}) {
  const { t } = useTranslation("center")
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
        }}
        sessions={sessions.map((s) =>
          calendarSessionOf(s, {
            names,
            now,
            timeZone,
            locale,
            at: placed(s, drafts),
            draft: drafts.has(s.id),
            clashing: clashing.has(s.id),
          })
        )}
      />
    </div>
  )
}

function SaveBar({
  sessions,
  drafts,
  names,
  timeZone,
  locale,
  failed,
  saving,
  onUndo,
  onSave,
}: {
  sessions: readonly SessionListItem[]
  drafts: ReadonlyMap<string, SessionDraft>
  names: SessionNames
  timeZone: string
  locale: string
  failed: readonly string[]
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
          clash === null && failed.length === 0
            ? "text-[0.8125rem] text-foreground"
            : "text-[0.8125rem] text-destructive"
        }
      >
        {failed.length > 0
          ? `${t("calendar.failed", { count: failed.length })} ${[...new Set(failed)].join(" ")}`
          : message}
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onPress={onUndo} isDisabled={saving}>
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
