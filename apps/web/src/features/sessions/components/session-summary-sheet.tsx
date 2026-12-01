import { useQuery } from "@tanstack/react-query"
import type { Room } from "@workspace/contracts/organization"
import type { Person } from "@workspace/contracts/person"
import type { SessionListItem } from "@workspace/contracts/schedule"
import { UserPlusIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"

import type { SessionNames } from "../api/lookups"
import { clockOf, dayLabel, weekdayClock } from "../api/program-format"
import {
  instructorSchedulesQuery,
  sessionQuery,
  sessionsQuery,
} from "../api/queries"
import { sessionPhase } from "../api/session-phase"
import { Effects, Note, type Effect } from "./program-parts"
import {
  ProgramSheet,
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "./program-sheet"
import { SessionCancelStep } from "./session-cancel-step"
import { SessionCoachStep } from "./session-coach-step"
import { SessionEditStep } from "./session-edit-step"
import { SessionRosterStep } from "./session-roster-step"
import { fixedGroupOf, type SessionSheetContext } from "./session-sheet-context"

type Step =
  | { name: "view" }
  | { name: "edit" }
  | { name: "cancel" }
  | { name: "coach" }
  | { name: "roster"; add: true }
  | { name: "roster"; add: false; personId: string; name2: string }

const halfYear = 26 * 7 * 24 * 60 * 60_000

/**
 * The session sheet of the program (target `#oc-sheet`): what the session is, and from
 * there editing, cancelling, a new teacher or the fixed group, each as its own step.
 */
export function SessionSummarySheet({
  session,
  title,
  pending,
  names,
  rooms,
  teachers,
  center,
  locale,
  now,
  canManage,
  onClose,
  onDone,
}: {
  session: SessionListItem
  title: string
  /** The session has an unsaved move on the grid. */
  pending: boolean
  names: SessionNames
  rooms: readonly Room[]
  teachers: readonly Person[]
  center: { id: string; organizationId: string; timeZone: string }
  locale: string
  now: Date
  canManage: boolean
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const [step, setStep] = useState<Step>({ name: "view" })
  const detail = useQuery(sessionQuery(session.id))
  const at = Date.parse(session.startsAt)
  const around = useQuery(
    sessionsQuery({
      centerId: center.id,
      from: new Date(at - halfYear).toISOString(),
      to: new Date(at + halfYear).toISOString(),
    })
  )
  const nearby = around.data?.items ?? []
  const schedules =
    useQuery(instructorSchedulesQuery(center.id)).data?.items ?? []
  const context: SessionSheetContext = {
    session,
    title,
    series:
      session.seriesId === null
        ? [session]
        : nearby
            .filter((s) => s.seriesId === session.seriesId)
            .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt)),
    nearby,
    roster: detail.data?.roster ?? [],
    names,
    rooms,
    teachers,
    schedules,
    center,
    locale,
    now,
    done: onDone,
    back: () => {
      setStep({ name: "view" })
    },
  }
  return (
    <ProgramSheet isOpen onClose={onClose}>
      {step.name === "view" ? (
        <SummaryView
          context={context}
          pending={pending}
          canManage={canManage}
          onClose={onClose}
          onStep={setStep}
        />
      ) : step.name === "edit" ? (
        <SessionEditStep context={context} />
      ) : step.name === "cancel" ? (
        <SessionCancelStep context={context} />
      ) : step.name === "coach" ? (
        <SessionCoachStep context={context} />
      ) : (
        <SessionRosterStep
          context={context}
          mode={
            step.add
              ? { add: true }
              : { add: false, personId: step.personId, name: step.name2 }
          }
        />
      )}
    </ProgramSheet>
  )
}

function SummaryView({
  context,
  pending,
  canManage,
  onClose,
  onStep,
}: {
  context: SessionSheetContext
  pending: boolean
  canManage: boolean
  onClose: () => void
  onStep: (step: Step) => void
}) {
  const { t } = useTranslation("center")
  const { session, series, names, rooms, center, locale, now } = context
  const tz = center.timeZone
  const phase = sessionPhase(session, now)
  const cancelled = phase === "cancelled"
  const past = phase !== "upcoming" && !cancelled
  const room = rooms.find((r) => r.id === session.roomId)
  const single = session.seriesId === null
  // A series with no end day runs on; its sessions are made a rolling window ahead.
  const endless = session.seriesEndsOn === null
  const index = series.findIndex((s) => s.id === session.id)
  const last = series.at(-1)
  const free = session.capacity - session.booked
  const rows: Effect[] = [
    {
      label: t("program.facts.capacity"),
      value: `${String(session.booked)} / ${String(session.capacity)}`,
      note:
        free > 0
          ? t("program.facts.free", { count: free })
          : t("program.facts.full"),
    },
    {
      label: t("program.facts.instructor"),
      value: names.teacherShort(session.instructorId),
      note: t("program.facts.instructorNote"),
    },
    {
      label: t("program.facts.room"),
      value: names.room(session),
      note: t("program.facts.roomLimit", { count: room?.capacity ?? 0 }),
    },
  ]
  if (!single) {
    rows.push({
      label: t("program.facts.series"),
      value: t("program.facts.every", {
        when: weekdayClock(session.startsAt, tz, locale),
      }),
      note:
        endless || last === undefined
          ? t("program.facts.noEnd")
          : t("program.facts.last", {
              day: dayLabel(last.startsAt, tz, locale),
            }),
    })
  }
  const showGroup =
    !single && session.capacity > 1 && !cancelled && !past && canManage
  const group = fixedGroupOf(context)
  const note = cancelled
    ? t("program.view.cancelled")
    : past
      ? t("program.view.past")
      : pending
        ? t("program.view.pending")
        : single
          ? t("program.view.single")
          : t("program.view.series")
  return (
    <>
      <ProgramSheetHead
        title={context.title}
        description={`${dayLabel(session.startsAt, tz, locale)}, ${clockOf(session.startsAt, tz, locale)} - ${clockOf(session.endsAt, tz, locale)} · ${names.room(session)}`}
      />
      <ProgramSheetBody>
        <div className="flex flex-wrap gap-1.5">
          {cancelled ? (
            <Badge variant="outline" className="text-destructive">
              {t("program.badges.cancelled")}
            </Badge>
          ) : past ? (
            <Badge variant="secondary" className="text-muted-foreground">
              {t("program.badges.past")}
            </Badge>
          ) : (
            <Badge variant="outline">{t("program.badges.planned")}</Badge>
          )}
          <Badge variant="secondary" className="text-muted-foreground">
            {single
              ? t("program.badges.single")
              : endless
                ? t("program.badges.endless")
                : t("program.badges.series", {
                    index: index + 1,
                    total: series.length,
                  })}
          </Badge>
        </div>
        <Effects rows={rows} />
        {showGroup ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.8125rem] font-medium">
                {t("program.roster.group")}
              </p>
              <Button
                size="sm"
                variant="outline"
                isDisabled={session.booked >= session.capacity}
                onPress={() => {
                  onStep({ name: "roster", add: true })
                }}
              >
                <UserPlusIcon data-icon="inline-start" />
                {t("program.roster.add")}
              </Button>
            </div>
            <ul className="mt-2 divide-y overflow-hidden rounded-[0.625rem] border">
              {group.length === 0 ? (
                <li className="px-3 py-2.5 text-[0.8125rem] text-muted-foreground">
                  {t("program.roster.empty")}
                </li>
              ) : (
                group.map((entry) => (
                  <li
                    key={entry.booking.id}
                    className="grid gap-0.5 px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>{entry.name}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={() => {
                          onStep({
                            name: "roster",
                            add: false,
                            personId: entry.booking.personId,
                            name2: entry.name,
                          })
                        }}
                      >
                        {t("program.roster.remove")}
                      </Button>
                    </div>
                    <span className="text-[0.8125rem] text-muted-foreground">
                      {t("program.roster.auto")}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        ) : null}
        <Note icon={false}>{note}</Note>
      </ProgramSheetBody>
      <ProgramSheetFoot>
        {cancelled || past || !canManage ? (
          <Button variant="outline" onPress={onClose}>
            {t("program.close")}
          </Button>
        ) : (
          <>
            <Button
              variant="ghost"
              className="me-auto text-destructive hover:text-destructive"
              onPress={() => {
                onStep({ name: "cancel" })
              }}
            >
              {t("program.view.cancel")}
            </Button>
            <Button
              variant="outline"
              isDisabled={pending}
              onPress={() => {
                onStep({ name: "coach" })
              }}
            >
              {t("program.steps.coach")}
            </Button>
            <Button
              onPress={() => {
                onStep({ name: "edit" })
              }}
            >
              {t("program.view.edit")}
            </Button>
          </>
        )}
      </ProgramSheetFoot>
    </>
  )
}
