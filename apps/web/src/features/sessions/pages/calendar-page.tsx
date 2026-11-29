import type { CalendarDate } from "@internationalized/date"
import { useMutation, useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { Session } from "@workspace/contracts/schedule"
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardFooter } from "@workspace/ui/components/card"
import { FieldError } from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"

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
import { sessionPhase } from "../api/session-phase"
import { SessionCalendar } from "../components/session-calendar"
import { NewSessionDialog } from "../components/session-form"

type View = "week" | "day"

/** A filter select with an "all" choice first. */
function Filter({
  label,
  all,
  value,
  options,
  onChange,
}: {
  label: string
  all: string
  value: string
  options: readonly { id: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Select
      aria-label={label}
      className="w-40"
      value={value}
      onChange={(key) => {
        onChange(String(key))
      }}
    >
      <SelectTrigger size="sm" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem id="">{all}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.id} id={o.id}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * Ders programı (T19): the week or one day of a center's sessions. Dragging and
 * resizing keep the change as a draft; the bar under the grid saves or undoes
 * every draft at once, and a draft that overlaps a session in the same room
 * cannot be saved.
 */
export function CalendarPage({ scope }: { scope: CenterScope }) {
  const { t, i18n } = useTranslation(["center", "nav"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { center, organizationId, binding, isManager } = scope
  const canManage = isManager || binding.modules.includes("program")
  const now = useNow()
  const mobile = useIsMobile()
  const navigate = useNavigate()
  const [view, setView] = useState<View | null>(null)
  const shown: View = view ?? (mobile ? "day" : "week")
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

  const move = (id: string, startsAt: string, endsAt: string) => {
    const next = new Map(drafts)
    const original = query.data?.items.find((s) => s.id === id)
    if (original?.startsAt === startsAt && original.endsAt === endsAt) {
      next.delete(id)
    } else {
      next.set(id, { startsAt, endsAt })
    }
    setDrafts(next)
  }
  const step = (direction: 1 | -1) => {
    setDay(day.add({ days: direction * days }))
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
  }

  const range =
    days === 1
      ? formatSessionTime(
          first.toDate(center.timeZone).toISOString(),
          center.timeZone,
          locale,
          { weekday: "long", day: "numeric", month: "long" }
        )
      : `${formatSessionTime(first.toDate(center.timeZone).toISOString(), center.timeZone, locale, { day: "numeric", month: "short" })} – ${formatSessionTime(
          first.add({ days: 6 }).toDate(center.timeZone).toISOString(),
          center.timeZone,
          locale,
          { day: "numeric", month: "short", year: "numeric" }
        )}`

  return (
    <PageBody>
      <PageHeader
        title={t("nav:center.program.pages.calendar")}
        description={t("calendar.description")}
      >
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
      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
          <div className="flex items-center gap-2">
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
                step(-1)
              }}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label={t("calendar.next")}
              onPress={() => {
                step(1)
              }}
            >
              <ChevronRightIcon />
            </Button>
            <strong className="text-sm tabular-nums" aria-live="polite">
              {range}
            </strong>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Filter
              label={t("calendar.room")}
              all={t("calendar.allRooms")}
              value={roomId}
              options={rooms.map((r) => ({ id: r.id, label: r.name }))}
              onChange={setRoomId}
            />
            <Filter
              label={t("calendar.instructor")}
              all={t("calendar.allInstructors")}
              value={instructorId}
              options={teachers.map((p) => ({
                id: p.id,
                label: `${p.firstName} ${p.lastName}`,
              }))}
              onChange={setInstructorId}
            />
            <ToggleGroup
              aria-label={t("calendar.view")}
              variant="outline"
              size="sm"
              spacing={0}
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[shown]}
              onSelectionChange={(keys) => {
                const [next] = [...keys]
                if (next === "week" || next === "day") setView(next)
              }}
            >
              <ToggleGroupItem id="week">{t("calendar.week")}</ToggleGroupItem>
              <ToggleGroupItem id="day">{t("calendar.day")}</ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>
        <CardContent className="p-0">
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
                onOpen={(sessionId) => {
                  void navigate({
                    to: "/management/center/program/sessions/$sessionId",
                    params: { sessionId },
                  })
                }}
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
        </CardContent>
        <CardFooter className="flex-wrap justify-between gap-2 border-t py-3 text-sm text-muted-foreground">
          <span>{t("calendar.hint")}</span>
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-3 rounded-sm border border-dashed border-primary"
            />
            {t("calendar.draftKey")}
          </span>
        </CardFooter>
      </Card>
      {drafts.size > 0 || failed.length > 0 ? (
        <SaveBar
          count={drafts.size}
          clashing={clashingDrafts(query.data?.items ?? [], drafts).size}
          failed={failed}
          saving={save.isPending}
          onUndo={() => {
            setDrafts(new Map())
            setFailed([])
          }}
          onSave={() => {
            void saveDrafts()
          }}
        />
      ) : null}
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
  ...calendar
}: {
  sessions: readonly Session[]
  all: readonly Session[]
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
}) {
  const { t } = useTranslation("center")
  const clashing = clashingDrafts(all, drafts)
  return (
    <SessionCalendar
      {...calendar}
      draftLabel={t("calendar.draft")}
      clashLabel={t("calendar.clash")}
      cancelledLabel={t("calendar.cancelled")}
      sessions={sessions.map((s) => {
        const at = placed(s, drafts)
        return {
          id: s.id,
          title: names.title(s),
          detail: [names.room(s), names.teacher(s.instructorId)]
            .filter(Boolean)
            .join(" · "),
          startsAt: at.startsAt,
          endsAt: at.endsAt,
          editable:
            s.status === "scheduled" && sessionPhase(s, now) === "upcoming",
          cancelled: s.status === "cancelled",
          draft: drafts.has(s.id),
          clashing: clashing.has(s.id),
        }
      })}
    />
  )
}

function SaveBar({
  count,
  clashing,
  failed,
  saving,
  onUndo,
  onSave,
}: {
  count: number
  clashing: number
  failed: readonly string[]
  saving: boolean
  onUndo: () => void
  onSave: () => void
}) {
  const { t } = useTranslation("center")
  return (
    <section
      aria-label={t("calendar.unsaved")}
      className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-popover p-3 text-popover-foreground shadow-md"
    >
      <div className="flex min-w-0 flex-col gap-1 text-sm" aria-live="polite">
        {count > 0 ? <span>{t("calendar.changes", { count })}</span> : null}
        {clashing > 0 ? (
          <FieldError>{t("calendar.clashing", { count: clashing })}</FieldError>
        ) : null}
        {failed.length > 0 ? (
          <FieldError>
            {t("calendar.failed", { count: failed.length })}{" "}
            {[...new Set(failed)].join(" ")}
          </FieldError>
        ) : null}
      </div>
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
          isDisabled={count === 0 || clashing > 0 || saving}
        >
          {t("calendar.save")}
        </Button>
      </div>
    </section>
  )
}
