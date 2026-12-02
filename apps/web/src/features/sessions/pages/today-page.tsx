import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { SessionListItem } from "@workspace/contracts/schedule"
import { PlusIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button, LinkButton } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"
import { initialsOf } from "@workspace/ui/lib/initials"
import { Link } from "@workspace/ui/components/link"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useNow } from "@/lib/use-now"

import { centerToday, centerWindow } from "../api/center-day"
import { formatSessionTime } from "../api/format-session-time"
import { shortName, useSessionNames, type SessionNames } from "../api/lookups"
import { sessionQuery, sessionsQuery } from "../api/queries"
import { nextSession } from "../api/session-phase"
import { SessionList } from "../components/session-list"
import { NewSessionDialog } from "../components/session-form"

const sessionHref = (id: string) => `/management/center/program/sessions/${id}`

/** Members the next session's panel names before "Tümünü gör". */
const shownMembers = 3

/**
 * Genel bakış: today's program of the center (the target's `genel-bakis`). The day's
 * sessions on a timeline with a line at the current time, and the next session
 * beside it with who is coming.
 */
export function TodayPage({ scope }: { scope: CenterScope }) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const { center, binding, isManager } = scope
  const canPlan = isManager || binding.modules.includes("program")
  const [creating, setCreating] = useState(false)
  const today = centerToday(now, center.timeZone)
  const query = useQuery(
    sessionsQuery({
      centerId: center.id,
      ...centerWindow(today, center.timeZone),
    })
  )
  const names = useSessionNames(scope.organizationId, center.id)
  const day = (options: Intl.DateTimeFormatOptions) =>
    formatSessionTime(now.toISOString(), center.timeZone, locale, options)

  return (
    <PageBody>
      <PageHeader
        title={t("today.title")}
        description={t("today.date", {
          weekday: day({ weekday: "long" }),
          date: day({ day: "numeric", month: "long" }),
        })}
      >
        {canPlan ? (
          <>
            <LinkButton
              variant="outline"
              href="/management/center/program/calendar"
            >
              {t("today.openProgram")}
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
            <div className="grid items-start gap-6 min-[56.3125rem]:grid-cols-[minmax(0,1fr)_22rem]">
              <Card className="gap-0 py-0">
                <SessionList
                  sessions={items}
                  names={names}
                  timeZone={center.timeZone}
                  now={now}
                  label={t("today.timeline")}
                  empty={
                    <StateView
                      kind="empty"
                      title={t("today.emptyTitle")}
                      description={t("today.emptyText")}
                    />
                  }
                />
              </Card>
              {next === undefined ? null : (
                <NextSession
                  session={next}
                  names={names}
                  timeZone={center.timeZone}
                />
              )}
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
  const navigate = useNavigate()
  const detail = useQuery(sessionQuery(session.id)).data
  const coming = (detail?.roster ?? []).filter(
    (e) => e.booking.status === "booked" || e.booking.status === "attended"
  )
  const free = Math.max(0, session.capacity - session.booked)
  const time = (utc: string) => formatSessionTime(utc, timeZone, locale)
  const href = sessionHref(session.id)

  return (
    <Card as="aside" aria-label={t("today.next")} className="gap-0 py-0">
      <div className="px-5 pt-4">
        <h2 className="text-base/[1.4] font-semibold tracking-[-0.01em]">
          {names.title(session)}
        </h2>
        <p className="mt-0.5 text-muted-foreground tabular-nums">
          {time(session.startsAt)} - {time(session.endsAt)}
        </p>
      </div>
      <div className="px-5 pt-3.5 pb-4">
        <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2">
          <dt className="text-muted-foreground">
            {t("detail.facts.teachers")}
          </dt>
          <dd>{names.teacherShort(session.instructorId)}</dd>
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
        <h3 className="mt-6 text-[0.8125rem] font-medium text-muted-foreground">
          {t("today.coming")}
        </h3>
        <div className="mt-4 grid gap-3">
          {coming.length === 0 ? (
            <p className="text-muted-foreground">{t("today.nobodyYet")}</p>
          ) : (
            coming.slice(0, shownMembers).map((entry) => {
              const [first = "", ...rest] = entry.name.split(" ")
              return (
                <div key={entry.booking.id} className="flex items-center gap-2">
                  <Avatar size="sm" aria-hidden>
                    <AvatarFallback>
                      {initialsOf(entry.name, "tr")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    {shortName(first, rest.join(" "))}
                    <br />
                    <small className="text-[length:smaller] text-muted-foreground">
                      {entry.creditsLeft === null
                        ? (entry.packageName ?? t("roster.unlimited"))
                        : t("today.credits", {
                            name: entry.packageName ?? "",
                            count: entry.creditsLeft,
                          })}
                    </small>
                  </div>
                </div>
              )
            })
          )}
          {coming.length > shownMembers ? (
            <Link href={href} className="text-muted-foreground hover:underline">
              {t("today.seeAll", { count: coming.length })}
            </Link>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t bg-muted/50 px-5 py-2.5">
        <LinkButton size="sm" variant="outline" href={href}>
          {t("today.openSession")}
        </LinkButton>
        <Button
          size="sm"
          onPress={() => {
            void navigate({
              to: "/management/center/program/sessions/$sessionId",
              params: { sessionId: session.id },
            })
          }}
        >
          {t("today.openAttendance")}
        </Button>
      </div>
    </Card>
  )
}
