import { useMutation, useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type {
  SessionDetail,
  SessionListItem,
} from "@workspace/contracts/schedule"
import { ArrowLeftIcon, BanIcon, PencilIcon, PlayIcon } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Badge } from "@workspace/ui/components/badge"
import { Link } from "@workspace/ui/components/link"
import { Button, LinkButton } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { attendanceStartMutation } from "@/features/bookings/api/queries"
import { ApiRequestError } from "@/lib/api/client"
import { useRefusalText } from "@/lib/refusal"
import { useNow } from "@/lib/use-now"

import { formatSessionTime } from "../api/format-session-time"
import { roomsQuery, teachersQuery, useSessionNames } from "../api/lookups"
import { clockOf } from "../api/program-format"
import { sessionQuery } from "../api/queries"
import { durationOf, sessionPhase } from "../api/session-phase"
import { ProgramSheet } from "../components/program-sheet"
import { SessionAttendancePanel } from "../components/session-attendance-panel"
import { SessionCancelStep } from "../components/session-cancel-step"
import { SessionChangeSheet } from "../components/session-change-sheet"
import { SessionCoachStep } from "../components/session-coach-step"
import { SessionPeoplePanel } from "../components/session-people-panel"
import { SessionSeats, SessionTeacher } from "../components/session-seats"
import { SessionWaitlistPanel } from "../components/session-waitlist-panel"
import { placedOf } from "../components/session-desk-text"
import { useSessionSheetContext } from "../components/use-session-sheet-context"

type Sheet = "cancel" | "edit" | "coach" | null

/**
 * One session on the center desk (target `seans`): what it is, its participants, its
 * attendance and its waiting list, with the seats and the teacher beside them.
 */
export function SessionPage({
  sessionId,
  center,
  backHref,
  canManage,
  canCorrect,
}: {
  sessionId: string
  center: Center
  backHref: string
  /** Editing, cancelling and booking: a center manager or staff with the Program module. */
  canManage: boolean
  /** Correcting a closed attendance: a center manager only (ADR-021). */
  canCorrect: boolean
}) {
  const { t } = useTranslation(["center", "common"])
  const query = useQuery(sessionQuery(sessionId))

  if (
    query.error instanceof ApiRequestError &&
    query.error.code === "not_found"
  ) {
    return (
      <StateView
        kind="notFound"
        headingLevel={1}
        title={t("detail.notFound")}
        description={t("common:notFound.description")}
      >
        <LinkButton variant="outline" href={backHref}>
          {t("desk.back")}
        </LinkButton>
      </StateView>
    )
  }

  return (
    <PageBody>
      <Link
        href={backHref}
        className="-mb-2 inline-flex items-center gap-1.5 self-start text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeftIcon aria-hidden className="size-4 rtl:rotate-180" />
        {t("desk.back")}
      </Link>
      <QueryState query={query}>
        {(detail) => (
          <SessionDesk
            detail={detail}
            center={center}
            canManage={canManage}
            canCorrect={canCorrect}
          />
        )}
      </QueryState>
    </PageBody>
  )
}

function SessionDesk({
  detail,
  center,
  canManage,
  canCorrect,
}: {
  detail: SessionDetail
  center: Center
  canManage: boolean
  canCorrect: boolean
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const now = useNow()
  const names = useSessionNames(center.organizationId, center.id)
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const teachers =
    useQuery(teachersQuery(center.organizationId, center.id)).data?.items ?? []
  const { session, attendance } = detail
  const phase = sessionPhase(session, now)
  const cancelled = phase === "cancelled"
  const upcoming = phase === "upcoming"
  const started = attendance.startedAt !== null
  const [tab, setTab] = useState<string | number>(
    started ? "attendance" : "people"
  )
  const [sheet, setSheet] = useState<Sheet>(null)
  const [notice, setNotice] = useState("")
  const [problem, setProblem] = useState("")
  const start = useMutation(attendanceStartMutation)
  const tz = center.timeZone
  const time = (utc: string) => clockOf(utc, tz, locale)
  const title = names.title(session)

  useEffect(() => {
    if (notice === "") return undefined
    const timer = setTimeout(() => {
      setNotice("")
    }, 2600)
    return () => {
      clearTimeout(timer)
    }
  }, [notice])

  const listItem: SessionListItem = {
    ...session,
    booked: detail.counts.booked,
    waitlisted: detail.counts.waitlisted,
    unmarked: 0,
    attendeeName: null,
  }
  const context = useSessionSheetContext({
    session: listItem,
    title,
    names,
    rooms,
    teachers,
    center,
    locale,
    now,
    done: (text) => {
      setSheet(null)
      setNotice(text)
    },
    back: () => {
      setSheet(null)
    },
  })

  const attendanceBadge =
    attendance.correction !== null
      ? t("desk.badges.corrected")
      : attendance.closedAt !== null
        ? t("desk.badges.closed")
        : started
          ? t("desk.badges.started")
          : t("desk.badges.open")
  const queue =
    detail.waitlist?.lines.filter(
      (l) => l.status === "waiting" || l.status === "offered"
    ) ?? []

  return (
    <>
      <PageHeader
        title={title || t("detail.title")}
        meta={
          <div className="mt-2 flex flex-wrap gap-1.5">
            {cancelled ? (
              <Badge variant="outline" className="text-destructive">
                {t("program.badges.cancelled")}
              </Badge>
            ) : upcoming ? (
              <Badge variant="outline">{t("program.badges.planned")}</Badge>
            ) : (
              <Badge variant="secondary" className="text-muted-foreground">
                {t("program.badges.past")}
              </Badge>
            )}
            <Badge variant="secondary" className="text-muted-foreground">
              {session.capacity === 1
                ? t("desk.badges.private")
                : t("desk.badges.group")}
            </Badge>
            {cancelled ? null : (
              <Badge variant="secondary" className="text-muted-foreground">
                {attendanceBadge}
              </Badge>
            )}
          </div>
        }
      >
        {canManage && !cancelled ? (
          <>
            {upcoming ? (
              <>
                <Button
                  variant="outline"
                  className="border-[color-mix(in_oklab,var(--destructive)_40%,var(--input))] text-destructive hover:bg-[color-mix(in_oklab,var(--destructive)_8%,var(--background))] hover:text-destructive"
                  onPress={() => {
                    setSheet("cancel")
                  }}
                >
                  <BanIcon data-icon="inline-start" />
                  {t("desk.actions.cancel")}
                </Button>
                <Button
                  variant="outline"
                  onPress={() => {
                    setSheet("edit")
                  }}
                >
                  <PencilIcon data-icon="inline-start" />
                  {t("desk.actions.edit")}
                </Button>
              </>
            ) : null}
            <Button
              isDisabled={started || start.isPending}
              onPress={() => {
                setProblem("")
                start.mutate(
                  { sessionId: session.id },
                  {
                    onSuccess: () => {
                      setTab("attendance")
                    },
                    onError: (error) => {
                      setProblem(refusal(error))
                    },
                  }
                )
              }}
            >
              <PlayIcon data-icon="inline-start" />
              {t("desk.actions.start")}
            </Button>
          </>
        ) : null}
      </PageHeader>
      {problem === "" ? null : (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      {cancelled ? (
        <Card className="px-5 py-4">
          <p className="font-medium">
            {t("desk.cancelled", { reason: session.cancelReason ?? "" })}
          </p>
        </Card>
      ) : null}
      <Card className="grid grid-cols-2 gap-0 py-0 min-[56.3125rem]:grid-cols-4">
        <Fact label={t("detail.facts.date")}>
          {formatSessionTime(session.startsAt, tz, locale, {
            day: "numeric",
            month: "long",
          })}
          {", "}
          {formatSessionTime(session.startsAt, tz, locale, {
            weekday: "long",
          })}
        </Fact>
        <Fact label={t("detail.facts.time")} className="border-s">
          <span className="tabular-nums">
            {time(session.startsAt)} - {time(session.endsAt)}
          </span>
        </Fact>
        <Fact
          label={t("detail.facts.duration")}
          className="border-t min-[56.3125rem]:border-s min-[56.3125rem]:border-t-0"
        >
          <span className="tabular-nums">
            {t("detail.minutes", { count: durationOf(session) })}
          </span>
        </Fact>
        <Fact
          label={t("detail.facts.room")}
          className="border-s border-t min-[56.3125rem]:border-t-0"
        >
          {names.room(session)}
        </Fact>
      </Card>
      <div className="grid items-start gap-4 min-[56.3125rem]:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="gap-0 py-0">
          <Tabs selectedKey={tab} onSelectionChange={setTab} className="gap-0">
            <div className="border-b px-5 pt-4 pb-3">
              <TabsList aria-label={t("detail.tabs.label")} className="gap-0.5">
                <DeskTab id="people" count={placedOf(detail).length}>
                  {t("detail.tabs.people")}
                </DeskTab>
                <DeskTab id="attendance">{t("detail.tabs.attendance")}</DeskTab>
                {detail.waitlist === null ? null : (
                  <DeskTab id="waitlist" count={queue.length}>
                    {t("detail.tabs.waitlist")}
                  </DeskTab>
                )}
              </TabsList>
            </div>
            <TabsContent id="people">
              <SessionPeoplePanel
                detail={detail}
                center={center}
                title={title}
                canBook={canManage && upcoming}
                onDone={setNotice}
              />
            </TabsContent>
            <TabsContent id="attendance">
              <SessionAttendancePanel
                detail={detail}
                center={center}
                canManage={canManage}
                canCorrect={canCorrect}
                onDone={setNotice}
              />
            </TabsContent>
            {detail.waitlist === null ? null : (
              <TabsContent id="waitlist">
                <SessionWaitlistPanel
                  detail={detail}
                  waitlist={detail.waitlist}
                  center={center}
                  title={title}
                  canManage={canManage && upcoming}
                  onDone={setNotice}
                />
              </TabsContent>
            )}
          </Tabs>
        </Card>
        <aside className="grid gap-4">
          <SessionSeats detail={detail} />
          <SessionTeacher
            name={names.teacher(session.instructorId)}
            canChange={canManage && upcoming}
            onChange={() => {
              setSheet("coach")
            }}
          />
        </aside>
      </div>
      {notice === "" ? null : (
        <Status className="fixed inset-s-1/2 bottom-6 z-40 -translate-x-1/2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-[0_0.5rem_1.5rem_oklch(0_0_0/20%)] rtl:translate-x-1/2">
          {notice}
        </Status>
      )}
      {sheet === "edit" ? (
        <SessionChangeSheet
          detail={detail}
          context={context}
          onClose={() => {
            setSheet(null)
          }}
        />
      ) : null}
      <ProgramSheet
        isOpen={sheet === "cancel" || sheet === "coach"}
        onClose={() => {
          setSheet(null)
        }}
      >
        {sheet === "cancel" ? (
          <SessionCancelStep context={context} />
        ) : sheet === "coach" ? (
          <SessionCoachStep context={context} />
        ) : null}
      </ProgramSheet>
    </>
  )
}

function DeskTab({
  id,
  count,
  children,
}: {
  id: string
  count?: number
  children: ReactNode
}) {
  return (
    <TabsTrigger
      id={id}
      className="h-7.5 flex-initial gap-2 border-0 px-3 leading-[1.1] whitespace-normal text-muted-foreground data-selected:shadow-[0_1px_2px_oklch(0_0_0/8%)] dark:data-selected:border-transparent dark:data-selected:bg-background"
    >
      {children}
      {count === undefined ? null : (
        <span className="ms-0.5 min-w-5 rounded-full bg-secondary px-1.5 text-center text-[0.6875rem] leading-[1.125rem] text-foreground tabular-nums">
          {count}
        </span>
      )}
    </TabsTrigger>
  )
}

function Fact({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`grid gap-0.5 px-5 py-3 ${className ?? ""}`}>
      <span className="text-xs/normal text-muted-foreground">{label}</span>
      <b className="font-medium">{children}</b>
    </div>
  )
}
