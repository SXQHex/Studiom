import { useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type { SessionDetail } from "@workspace/contracts/schedule"
import { ArrowLeftIcon, TriangleAlertIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { LinkButton } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { ApiRequestError } from "@/lib/api/client"
import { useNow } from "@/lib/use-now"

import { formatSessionTime } from "../api/format-session-time"
import { useSessionNames, type SessionNames } from "../api/lookups"
import { sessionQuery } from "../api/queries"
import { durationOf, sessionPhase } from "../api/session-phase"
import { CapacityMeter, SessionPhaseBadge } from "../components/session-card"
import { useSessionLabels } from "../components/labels"
import { CancelSession, EditSession } from "../components/session-actions"

/**
 * One session (T15, T20). The page draws the session itself; what sits under it
 * comes from the route as slots, so each shell and role puts in its own parts:
 * participants, attendance and the waiting list for the center, attendance alone
 * for a teacher.
 */
export function SessionPage({
  sessionId,
  center,
  back,
  canManage,
  children,
}: {
  sessionId: string
  center: Center
  back: { href: string; label: string }
  /** Editing and cancelling: a center manager or staff with the Program module. */
  canManage: boolean
  children?: (detail: SessionDetail) => ReactNode
}) {
  const { t } = useTranslation(["center", "common"])
  const query = useQuery(sessionQuery(sessionId))
  const names = useSessionNames(center.organizationId, center.id)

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
        <LinkButton variant="outline" href={back.href}>
          {back.label}
        </LinkButton>
      </StateView>
    )
  }

  return (
    <PageBody>
      <LinkButton
        variant="ghost"
        size="sm"
        href={back.href}
        className="-ms-2 self-start"
      >
        <ArrowLeftIcon data-icon="inline-start" className="rtl:rotate-180" />
        {back.label}
      </LinkButton>
      <QueryState query={query}>
        {(detail) => (
          <>
            <SessionSummary
              detail={detail}
              center={center}
              names={names}
              canManage={canManage}
            />
            {children?.(detail)}
          </>
        )}
      </QueryState>
    </PageBody>
  )
}

function SessionSummary({
  detail,
  center,
  names,
  canManage,
}: {
  detail: SessionDetail
  center: Center
  names: SessionNames
  canManage: boolean
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const labels = useSessionLabels()
  const { session, counts, capacityWarning } = detail
  const phase = sessionPhase(session, now)
  const time = (utc: string) => formatSessionTime(utc, center.timeZone, locale)
  const teachers = [session.instructorId, ...session.assistantIds]
    .map(names.teacher)
    .filter(Boolean)
  const quota = session.options.roleCapacity

  return (
    <>
      <PageHeader title={names.title(session) || t("detail.title")}>
        {canManage && phase === "upcoming" ? (
          <>
            <CancelSession session={session} />
            <EditSession session={session} center={center} />
          </>
        ) : null}
      </PageHeader>
      <div className="-mt-2 flex flex-wrap gap-2">
        <SessionPhaseBadge session={session} now={now} />
        <Badge variant="outline">{labels.level[session.level]}</Badge>
        {session.options.enrollment === "series" ? (
          <Badge variant="outline">{t("session.series")}</Badge>
        ) : null}
        {session.sales === "closed" ? (
          <Badge variant="outline">{t("session.salesClosed")}</Badge>
        ) : null}
      </div>
      {session.status === "cancelled" && session.cancelReason !== null ? (
        <p role="note" className="rounded-md border p-3 text-sm">
          {t("detail.cancelledBecause", { reason: session.cancelReason })}
        </p>
      ) : null}
      {capacityWarning === null ? null : (
        <p
          role="note"
          className="flex items-start gap-2 rounded-md border border-destructive/40 p-3 text-sm"
        >
          <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t("detail.overCapacity", { count: capacityWarning.places })}
        </p>
      )}
      <Card className="py-4">
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <Fact label={t("detail.facts.date")}>
              {formatSessionTime(session.startsAt, center.timeZone, locale, {
                day: "numeric",
                month: "long",
                weekday: "long",
              })}
            </Fact>
            <Fact label={t("detail.facts.time")}>
              <span className="tabular-nums">
                {time(session.startsAt)} – {time(session.endsAt)}
              </span>
            </Fact>
            <Fact label={t("detail.facts.duration")}>
              <span className="tabular-nums">
                {t("detail.minutes", { count: durationOf(session) })}
              </span>
            </Fact>
            <Fact label={t("detail.facts.room")}>{names.room(session)}</Fact>
            <Fact label={t("detail.facts.teachers")}>
              {teachers.join(", ")}
            </Fact>
            <Fact label={t("detail.facts.capacity")}>
              <CapacityMeter
                booked={counts.booked}
                capacity={session.capacity}
                className="w-full max-w-28"
              />
              {counts.waitlisted > 0 ? (
                <span className="text-xs text-muted-foreground">
                  {t("detail.waiting", { count: counts.waitlisted })}
                </span>
              ) : null}
            </Fact>
            {quota === null ? null : (
              <Fact label={t("detail.facts.roles")}>
                <span className="tabular-nums">
                  {t("detail.roles", {
                    leaders: counts.leaders,
                    leaderPlaces: quota.leader,
                    followers: counts.followers,
                    followerPlaces: quota.follower,
                  })}
                </span>
              </Fact>
            )}
          </dl>
        </CardContent>
      </Card>
    </>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex flex-col gap-1 font-medium">{children}</dd>
    </div>
  )
}
