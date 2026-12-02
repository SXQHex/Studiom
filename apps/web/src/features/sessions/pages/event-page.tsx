import { useMutation, useQuery } from "@tanstack/react-query"
import { Navigate, useRouterState } from "@tanstack/react-router"
import type { EventDetail } from "@workspace/contracts/schedule"
import { ArrowLeftIcon, BanIcon, PencilIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button, LinkButton } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Link } from "@workspace/ui/components/link"
import { StateView } from "@workspace/ui/components/state-view"
import { Status } from "@workspace/ui/components/status"
import { Tabs, TabsContent, TabsList } from "@workspace/ui/components/tabs"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { ApiRequestError } from "@/lib/api/client"
import { useRefusalText } from "@/lib/refusal"
import { useNow } from "@/lib/use-now"

import {
  cancelEventMutation,
  centerEventsQuery,
  completeEventMutation,
  eventDetailQuery,
  publishEventMutation,
} from "../api/events"
import { roomsQuery } from "../api/lookups"
import { clockOf, minutesOf } from "../api/program-format"
import { EventAddSheet } from "../components/event-add-sheet"
import { EventAside } from "../components/event-aside"
import { EventAttendancePanel } from "../components/event-attendance-panel"
import { EventBadge } from "../components/event-badge"
import { useEventCheck } from "../components/event-check"
import {
  EventConfirmDialog,
  type ConfirmSpec,
} from "../components/event-confirm-dialog"
import {
  activeOf,
  centerDay,
  useEventText,
} from "../components/event-desk-text"
import { EventPlacesPanel } from "../components/event-places-panel"
import { ProgramSheet } from "../components/program-sheet"
import { dangerButton, DeskTab, Fact } from "../components/session-desk-parts"

const backHref = "/management/center/program/events"

/**
 * Merkez › Program › Etkinlikler › one event (target `etkinlik`): its state and facts,
 * the places with their payments, the attendance, and the places, duties and terms
 * beside them.
 */
export function EventPage({
  scope,
  eventId,
}: {
  scope: CenterScope
  eventId: string
}) {
  const { t } = useTranslation(["center", "common"])
  const query = useQuery(eventDetailQuery(eventId))

  if (
    query.error instanceof ApiRequestError &&
    query.error.code === "not_found"
  ) {
    return (
      <StateView
        kind="notFound"
        headingLevel={1}
        title={t("eventDesk.notFound")}
        description={t("common:notFound.description")}
      >
        <LinkButton variant="outline" href={backHref}>
          {t("eventDesk.back")}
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
        {t("eventDesk.back")}
      </Link>
      <QueryState query={query}>
        {(detail) =>
          // Switching center keeps the address; another center's event is not shown
          // in this one's desk, its list is.
          detail.event.centerId === scope.center.id ? (
            <EventDesk scope={scope} detail={detail} />
          ) : (
            <Navigate to={backHref} replace />
          )
        }
      </QueryState>
    </PageBody>
  )
}

function EventDesk({
  scope,
  detail,
}: {
  scope: CenterScope
  detail: EventDetail
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const now = useNow()
  const { center, organizationId } = scope
  const canManage = scope.isManager || scope.binding.modules.includes("program")
  const tz = center.timeZone
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const events = useQuery(centerEventsQuery(center.id)).data?.items ?? []
  const { event } = detail
  const roomName = rooms.find((r) => r.id === event.roomId)?.name ?? ""
  const text = useEventText(detail, tz, roomName)
  const arrived = useRouterState({
    select: (s) => s.location.state.notice ?? "",
  })
  const [notice, setNotice] = useState(arrived)
  const [tab, setTab] = useState<string | number>("places")
  const [confirm, setConfirm] = useState<ConfirmSpec | null>(null)
  const [editing, setEditing] = useState(false)
  const publish = useMutation(publishEventMutation)
  const cancel = useMutation(cancelEventMutation)
  const complete = useMutation(completeEventMutation)

  useEffect(() => {
    if (notice === "") return undefined
    const timer = setTimeout(() => {
      setNotice("")
    }, 2600)
    return () => {
      clearTimeout(timer)
    }
  }, [notice])

  const active = activeOf(detail.places)
  const due = active.filter((p) => p.payment === "due")
  const sum = (list: typeof active) =>
    list.reduce((total, p) => total + (p.amount?.amountMinor ?? 0), 0)
  /** The event's day has come at the center (target `e.d <= TODAY`). */
  const arrivedDay = centerDay(event.startsAt, tz) <= centerDay(now, tz)
  const practice = event.kind === "practice"
  const published = event.status === "published"

  // The sheet's checks again on the saved draft (target `val(e, true)`): the day may
  // have passed, or the room been taken, since it was saved.
  const minutes = (utc: string) => minutesOf(clockOf(utc, tz, "en-GB"))
  const check = useEventCheck({
    center,
    organizationId,
    events,
    now,
    draft: {
      title: event.title,
      kind: event.kind,
      date: centerDay(event.startsAt, tz),
      startMin: minutes(event.startsAt),
      endMin: minutes(event.endsAt),
      inside: event.roomId !== null,
      roomId: event.roomId,
      places: event.capacity,
      fee: (event.fee?.amountMinor ?? 0) / 100,
      templateIds: event.templateIds,
      instructorIds: event.instructorIds,
      registered: active.length,
      eventId: event.id,
    },
  })

  const done = (message: string) => {
    setNotice(message)
  }
  const failed = (error: unknown) => refusal(error)

  const openPublish = () => {
    setConfirm({
      title: t("eventDesk.publish.title"),
      lead: practice
        ? t("eventDesk.publish.leadPractice")
        : t("eventDesk.publish.leadWorkshop"),
      rows: [
        {
          label: t("eventDesk.publish.when"),
          value: `${text.day} ${text.start}`,
          note:
            check.error === "" ? t("eventDesk.publish.noClash") : check.error,
          bad: check.error !== "",
        },
        {
          label: t("eventDesk.publish.capacity"),
          value: text.capacity,
          note:
            event.roomId === null ? t("eventDesk.publish.capacityOutside") : "",
        },
        {
          label: t("eventDesk.publish.fee"),
          value: text.fee,
          note: practice
            ? t("eventDesk.publish.feePractice", {
                products: detail.productNames.join(", "),
              })
            : "",
        },
      ],
      ok: t("eventDesk.publish.ok"),
      blocked: check.error !== "",
      run: async () => {
        await publish.mutateAsync({ eventId: event.id })
        return t("eventDesk.publish.done")
      },
    })
  }

  const openCancel = () => {
    const paid = sum(active.filter((p) => p.payment === "paid"))
    const owed = sum(due)
    setConfirm({
      title: t("eventDesk.cancel.title"),
      lead: t("eventDesk.cancel.lead"),
      rows: [
        {
          label: t("eventDesk.cancel.places"),
          value: t("eventDesk.cancel.placesValue", { count: active.length }),
          note: t("eventDesk.cancel.placesNote"),
        },
        practice
          ? {
              label: t("eventDesk.cancel.credit"),
              value: t("eventDesk.cancel.creditValue"),
              note: t("eventDesk.cancel.creditNote"),
            }
          : {
              label: t("eventDesk.cancel.paid"),
              value: text.money(paid),
              note:
                paid > 0
                  ? t("eventDesk.cancel.paidNote")
                  : t("eventDesk.cancel.paidNone"),
            },
        {
          label: t("eventDesk.cancel.owed"),
          value: text.money(owed),
          note:
            owed > 0
              ? t("eventDesk.cancel.owedNote")
              : t("eventDesk.cancel.owedNone"),
        },
      ],
      why: true,
      confirm: t("eventDesk.cancel.confirm"),
      ok: t("eventDesk.cancel.ok"),
      danger: true,
      run: async ({ reason }) => {
        await cancel.mutateAsync({ eventId: event.id, reason })
        return t("eventDesk.cancel.done")
      },
    })
  }

  const openComplete = () => {
    const verified = event.instructorIds.every((i) =>
      detail.attendance.verifiedInstructorIds.includes(i)
    )
    const checks = [
      [t("eventDesk.complete.closed"), detail.attendance.closedAt !== null],
      [t("eventDesk.complete.duties"), verified],
      [t("eventDesk.complete.paid"), due.length === 0],
    ] as const
    setConfirm({
      title: t("eventDesk.complete.title"),
      lead: t("eventDesk.complete.lead"),
      rows: checks.map(([label, ok], index) => ({
        label,
        value: ok
          ? t("eventDesk.complete.ok")
          : index === 2
            ? t("eventDesk.complete.owed", { count: due.length })
            : t("eventDesk.complete.missing"),
      })),
      ok: t("eventDesk.complete.title"),
      blocked: checks.some(([, ok]) => !ok),
      run: async () => {
        await complete.mutateAsync({ eventId: event.id })
        return t("eventDesk.complete.done")
      },
    })
  }

  return (
    <>
      <PageHeader
        title={event.title}
        meta={
          <div className="mt-2 flex flex-wrap gap-1.5">
            <EventBadge status={event.status} />
            <Badge variant="secondary" className="text-muted-foreground">
              {text.kind(event.kind)}
            </Badge>
          </div>
        }
      >
        {!canManage ? null : event.status === "draft" ? (
          <>
            <Button
              variant="outline"
              onPress={() => {
                setEditing(true)
              }}
            >
              <PencilIcon data-icon="inline-start" />
              {t("eventDesk.edit")}
            </Button>
            <Button onPress={openPublish}>{t("eventDesk.publish.ok")}</Button>
          </>
        ) : published ? (
          <>
            <Button
              variant="outline"
              className={dangerButton}
              onPress={openCancel}
            >
              <BanIcon data-icon="inline-start" />
              {t("eventDesk.cancel.ok")}
            </Button>
            <Button
              variant="outline"
              onPress={() => {
                setEditing(true)
              }}
            >
              <PencilIcon data-icon="inline-start" />
              {t("eventDesk.edit")}
            </Button>
            <Button
              isDisabled={!arrivedDay}
              aria-description={
                arrivedDay ? undefined : t("eventDesk.complete.notYet")
              }
              onPress={openComplete}
            >
              {t("eventDesk.complete.title")}
            </Button>
          </>
        ) : null}
      </PageHeader>
      {event.status === "cancelled" ? (
        <Card className="px-5 py-4">
          <div className="flex items-start gap-2 text-[0.8125rem]">
            <BanIcon
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-destructive"
            />
            <div>
              <b className="font-medium">
                {t("eventDesk.cancelled", { reason: event.cancelReason ?? "" })}
              </b>
              <p className="text-[0.8125rem] text-muted-foreground">
                {t("eventDesk.cancelledNote")}
              </p>
            </div>
          </div>
        </Card>
      ) : event.status === "draft" ? (
        <p className="text-xs text-muted-foreground">
          {t("eventDesk.draftNote")}
        </p>
      ) : null}
      <Card className="grid grid-cols-2 gap-0 py-0 min-[56.3125rem]:grid-cols-4">
        <Fact label={t("eventDesk.facts.date")}>
          {`${text.day}, ${text.year}`}
        </Fact>
        <Fact label={t("eventDesk.facts.time")} className="border-s">
          <span className="tabular-nums">
            {text.start} - {text.end}
          </span>
        </Fact>
        <Fact
          label={t("eventDesk.facts.place")}
          className="border-t min-[56.3125rem]:border-s min-[56.3125rem]:border-t-0"
        >
          {text.place}
        </Fact>
        <Fact
          label={t("eventDesk.facts.fee")}
          className="border-s border-t min-[56.3125rem]:border-t-0"
        >
          {practice ? t("eventDesk.facts.feePractice") : text.fee}
        </Fact>
      </Card>
      <div className="grid items-start gap-4 min-[56.3125rem]:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="gap-0 py-0">
          <Tabs selectedKey={tab} onSelectionChange={setTab} className="gap-0">
            <div className="border-b px-5 pt-4 pb-3">
              <TabsList
                aria-label={t("eventDesk.tabs.label")}
                className="gap-0.5"
              >
                <DeskTab id="places" count={active.length}>
                  {t("eventDesk.tabs.places")}
                </DeskTab>
                <DeskTab id="attendance">
                  {t("eventDesk.tabs.attendance")}
                </DeskTab>
              </TabsList>
            </div>
            <TabsContent id="places">
              <EventPlacesPanel
                detail={detail}
                text={text}
                canManage={canManage}
                onConfirm={setConfirm}
                onDone={done}
              />
            </TabsContent>
            <TabsContent id="attendance">
              <EventAttendancePanel
                key={`${detail.attendance.actualStart ?? ""}-${detail.attendance.closedAt ?? ""}`}
                detail={detail}
                text={text}
                arrived={arrivedDay}
                canManage={canManage}
                onDone={done}
                onError={failed}
              />
            </TabsContent>
          </Tabs>
        </Card>
        <EventAside
          detail={detail}
          text={text}
          roomCapacity={
            rooms.find((r) => r.id === event.roomId)?.capacity ?? null
          }
          canManage={canManage}
          onDone={done}
        />
      </div>
      {notice === "" ? null : (
        <Status className="fixed inset-s-1/2 bottom-6 z-40 -translate-x-1/2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-[0_0.5rem_1.5rem_oklch(0_0_0/20%)] rtl:translate-x-1/2">
          {notice}
        </Status>
      )}
      {confirm === null ? null : (
        <EventConfirmDialog
          spec={confirm}
          onClose={() => {
            setConfirm(null)
          }}
          onDone={(message) => {
            setConfirm(null)
            setNotice(message)
          }}
        />
      )}
      <ProgramSheet
        isOpen={editing}
        onClose={() => {
          setEditing(false)
        }}
      >
        {editing ? (
          <EventAddSheet
            center={center}
            organizationId={organizationId}
            events={events}
            now={now}
            event={detail}
            onClose={() => {
              setEditing(false)
            }}
            onDone={(message) => {
              setEditing(false)
              setNotice(message)
            }}
          />
        ) : null}
      </ProgramSheet>
    </>
  )
}
