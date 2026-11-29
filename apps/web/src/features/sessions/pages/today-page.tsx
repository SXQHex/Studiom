import { useQuery } from "@tanstack/react-query"
import type { SessionListItem } from "@workspace/contracts/schedule"
import {
  CalendarClockIcon,
  ClipboardCheckIcon,
  HourglassIcon,
  InboxIcon,
  PlusIcon,
} from "lucide-react"
import { useState, type ReactNode } from "react"
import { Link } from "react-aria-components"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"
import { initialsOf } from "@workspace/ui/lib/initials"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { waitlistsQuery } from "@/features/bookings/api/waitlists"
import { can } from "@/features/capabilities/api/capabilities"
import { capabilitiesQuery } from "@/features/capabilities/api/queries"
import { inboxQuery } from "@/features/inbox/api/queries"
import { useNow } from "@/lib/use-now"

import { centerToday, centerWindow } from "../api/center-day"
import { formatSessionTime } from "../api/format-session-time"
import { useSessionNames, type SessionNames } from "../api/lookups"
import { privateRequestsQuery } from "../api/private-requests"
import { sessionQuery, sessionsQuery } from "../api/queries"
import { nextSession } from "../api/session-phase"
import { SessionList } from "../components/session-list"
import { NewSessionDialog } from "../components/session-form"

const sessionHref = (id: string) => `/management/center/program/sessions/${id}`

/**
 * Merkez › Bugün (T18): today's sessions on a timeline with a line at the current
 * time, the next session beside it and the work waiting at the desk.
 */
export function TodayPage({ scope }: { scope: CenterScope }) {
  const { t, i18n } = useTranslation(["center", "nav"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const { center, organizationId, binding, isManager } = scope
  const opens = (module: "program" | "people") =>
    isManager || binding.modules.includes(module)
  const [creating, setCreating] = useState(false)
  const today = centerToday(now, center.timeZone)
  const query = useQuery(
    sessionsQuery({
      centerId: center.id,
      ...centerWindow(today, center.timeZone),
    })
  )
  const names = useSessionNames(organizationId, center.id)

  return (
    <PageBody>
      <PageHeader
        title={t("nav:center.today.pages.today")}
        description={formatSessionTime(
          now.toISOString(),
          center.timeZone,
          locale,
          {
            weekday: "long",
            day: "numeric",
            month: "long",
          }
        )}
      >
        {opens("program") ? (
          <>
            <LinkButton
              variant="outline"
              href="/management/center/program/calendar"
            >
              {t("today.openCalendar")}
            </LinkButton>
            <Button
              onPress={() => {
                setCreating(true)
              }}
            >
              <PlusIcon data-icon="inline-start" />
              {t("today.addSession")}
            </Button>
          </>
        ) : null}
      </PageHeader>
      {creating ? (
        <NewSessionDialog
          center={center}
          isOpen
          onOpenChange={setCreating}
          initial={{ date: today.toString(), startTime: "18:00" }}
        />
      ) : null}
      <QueryState query={query}>
        {({ items }) => {
          const next = nextSession(items, now)
          return (
            <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <Card className="py-0">
                <CardContent className="px-0">
                  <SessionList
                    sessions={items}
                    names={names}
                    timeZone={center.timeZone}
                    now={now}
                    label={t("today.timeline")}
                    hrefOf={(s) => sessionHref(s.id)}
                    nowLine
                    empty={
                      <StateView
                        kind="empty"
                        title={t("today.emptyTitle")}
                        description={t("today.emptyText")}
                      />
                    }
                  />
                </CardContent>
              </Card>
              <div className="flex flex-col gap-4 md:gap-6">
                {next === undefined ? null : (
                  <NextSession
                    session={next}
                    names={names}
                    timeZone={center.timeZone}
                  />
                )}
                <PendingWork
                  sessions={items}
                  centerId={center.id}
                  organizationId={organizationId}
                  program={opens("program")}
                  people={opens("people")}
                  names={names}
                />
              </div>
            </div>
          )
        }}
      </QueryState>
    </PageBody>
  )
}

/** The panel of the next session: where, who teaches and who is coming. */
function NextSession({
  session,
  names,
  timeZone,
}: {
  session: SessionListItem
  names: SessionNames
  timeZone: string
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const detail = useQuery(sessionQuery(session.id)).data
  const coming = (detail?.roster ?? []).filter(
    (e) => e.booking.status === "booked" || e.booking.status === "attended"
  )
  const free = Math.max(0, session.capacity - session.booked)
  const time = (utc: string) => formatSessionTime(utc, timeZone, locale)

  return (
    <Card aria-labelledby="next-session-title">
      <CardHeader>
        <CardDescription>{t("today.next")}</CardDescription>
        <CardTitle>
          <h2 id="next-session-title">{names.title(session)}</h2>
        </CardTitle>
        <p className="text-sm text-muted-foreground tabular-nums">
          {time(session.startsAt)} – {time(session.endsAt)}
        </p>
      </CardHeader>
      <CardContent className="gap-4 text-sm">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">
            {t("detail.facts.teachers")}
          </dt>
          <dd>{names.teacher(session.instructorId)}</dd>
          <dt className="text-muted-foreground">{t("detail.facts.room")}</dt>
          <dd>{names.room(session)}</dd>
          <dt className="text-muted-foreground">
            {t("detail.facts.capacity")}
          </dt>
          <dd className="tabular-nums">
            {t("today.places", {
              booked: session.booked,
              capacity: session.capacity,
              count: free,
            })}
          </dd>
        </dl>
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">
            {t("today.coming")}
          </h3>
          {coming.length === 0 ? (
            <p className="text-muted-foreground">{t("today.nobodyYet")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {coming.slice(0, 3).map((entry) => (
                <li key={entry.booking.id} className="flex items-center gap-2">
                  <Avatar size="sm" aria-hidden>
                    <AvatarFallback>
                      {initialsOf(entry.name, "tr")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex flex-col">
                    <span>{entry.name}</span>
                    <small className="text-muted-foreground">
                      {entry.creditsLeft === null
                        ? t("roster.unlimited")
                        : t("roster.creditsLeft", { count: entry.creditsLeft })}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {coming.length > 3 ? (
            <Link
              href={sessionHref(session.id)}
              className="text-muted-foreground hover:underline"
            >
              {t("today.seeAll", { count: coming.length })}
            </Link>
          ) : null}
        </div>
      </CardContent>
      <CardFooter className="gap-2">
        <LinkButton size="sm" variant="outline" href={sessionHref(session.id)}>
          {t("today.openSession")}
        </LinkButton>
      </CardFooter>
    </Card>
  )
}

interface Task {
  id: string
  icon: ReactNode
  text: string
  href: string
}

/** What waits for the desk: attendance, requests, waiting lists and mail. */
function PendingWork({
  sessions,
  centerId,
  organizationId,
  program,
  people,
  names,
}: {
  sessions: readonly SessionListItem[]
  centerId: string
  organizationId: string
  program: boolean
  people: boolean
  names: SessionNames
}) {
  const { t } = useTranslation("center")
  const capabilities = useQuery(capabilitiesQuery(organizationId)).data
  const waitlistOn =
    program && capabilities !== undefined && can(capabilities, "waitlist")
  const requests = useQuery({
    ...privateRequestsQuery(centerId),
    enabled: program,
  }).data?.items
  const waiting = useQuery({
    ...waitlistsQuery(centerId),
    enabled: waitlistOn,
  }).data?.items
  const unread = useQuery({
    ...inboxQuery(centerId, "inbox"),
    enabled: people,
  }).data?.items

  const tasks: Task[] = sessions
    .filter((s) => s.unmarked > 0)
    .map((s) => ({
      id: `attendance-${s.id}`,
      icon: <ClipboardCheckIcon aria-hidden />,
      text: t("today.tasks.attendance", {
        title: names.title(s),
        count: s.unmarked,
      }),
      href: sessionHref(s.id),
    }))
  const openRequests =
    requests?.filter((r) => r.status === "pending").length ?? 0
  if (openRequests > 0) {
    tasks.push({
      id: "requests",
      icon: <CalendarClockIcon aria-hidden />,
      text: t("today.tasks.requests", { count: openRequests }),
      href: "/management/center/program/privateRequests",
    })
  }
  const queued = waiting?.filter((e) => e.offer === null).length ?? 0
  if (queued > 0) {
    tasks.push({
      id: "waitlists",
      icon: <HourglassIcon aria-hidden />,
      text: t("today.tasks.waitlists", { count: queued }),
      href: "/management/center/program/waitlists",
    })
  }
  const newMail = unread?.filter((m) => m.readAt === null).length ?? 0
  if (newMail > 0) {
    tasks.push({
      id: "inbox",
      icon: <InboxIcon aria-hidden />,
      text: t("today.tasks.inbox", { count: newMail }),
      href: "/management/center/people/inbox",
    })
  }

  return (
    <Card aria-labelledby="pending-title">
      <CardHeader>
        <CardTitle>
          <h2 id="pending-title">{t("today.pending")}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("today.nothingPending")}
          </p>
        ) : (
          <ul className="flex flex-col divide-y text-sm">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-3 py-2 first:pt-0 last:pb-0 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
              >
                {task.icon}
                <Link href={task.href} className="hover:underline">
                  {task.text}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
