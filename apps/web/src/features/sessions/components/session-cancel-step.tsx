import { parseDate } from "@internationalized/date"
import { useMutation } from "@tanstack/react-query"
import { bookingsCreate, sessionsCancel } from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"

import { callOperation } from "@/lib/api/client"
import { useRefusalText } from "@/lib/refusal"

import { localParts } from "../api/center-day"
import {
  atCenter,
  clockOf,
  dayLabel,
  minutesBetween,
  minutesOf,
  programHours,
  timeOf,
} from "../api/program-format"
import { cancelSessionsMutation, createSessionsMutation } from "../api/queries"
import { OptionCards, SwitchRow } from "./program-options"
import { Effects, Warning, type Effect } from "./program-parts"
import {
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "./program-sheet"
import {
  followingOf,
  roomClash,
  type SessionSheetContext,
} from "./session-sheet-context"

type Scope = "this" | "following"

const reasons = ["ill", "room", "low", "other"] as const

/**
 * "Seansı iptal et" (target `#oc-p-cancel`): a reason, this session or the rest of the
 * series, and for one session a makeup the bookings move to.
 */
export function SessionCancelStep({
  context,
}: {
  context: SessionSheetContext
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const { session, title, nearby, names, rooms, center, locale, roster, now } =
    context
  const tz = center.timeZone
  const lab = (utc: string) => dayLabel(utc, tz, locale)
  const local = localParts(session.startsAt, tz)
  const length = minutesBetween(session.startsAt, session.endsAt)
  const [why, setWhy] = useState("")
  const [note, setNote] = useState("")
  const [scope, setScope] = useState<Scope>("this")
  const [makeup, setMakeup] = useState(false)
  const [makeupDate, setMakeupDate] = useState(
    parseDate(local.date).add({ days: 3 }).toString()
  )
  const [makeupTime, setMakeupTime] = useState(local.time)
  const [makeupRoom, setMakeupRoom] = useState(session.roomId)
  const [notify, setNotify] = useState(true)
  const [failure, setFailure] = useState<unknown>(null)
  const cancel = useMutation(cancelSessionsMutation)
  const create = useMutation(createSessionsMutation)
  const busy = cancel.isPending || create.isPending

  const withMakeup = makeup && scope === "this"
  const start = minutesOf(makeupTime)
  const makeupAt =
    makeupDate === "" || Number.isNaN(start)
      ? null
      : atCenter(makeupDate, start, tz)
  const makeupEnd =
    makeupAt === null
      ? null
      : new Date(Date.parse(makeupAt) + length * 60_000).toISOString()
  const makeupRoomName = rooms.find((r) => r.id === makeupRoom)?.name ?? ""

  let error = ""
  if (withMakeup) {
    if (makeupAt === null || makeupEnd === null) {
      error = t("program.cancel.makeupMissing")
    } else if (start < programHours.from || start + length > programHours.to) {
      error = t("program.cancel.makeupHours")
    } else if (Date.parse(makeupAt) <= now.getTime()) {
      error = t("program.errors.past", { day: lab(makeupAt) })
    } else {
      const other = roomClash(
        nearby,
        { startsAt: makeupAt, endsAt: makeupEnd, roomId: makeupRoom },
        new Set([session.id])
      )
      if (other) {
        error = t("program.errors.clash", {
          room: makeupRoomName,
          day: lab(makeupAt),
          time: clockOf(
            other.startsAt > makeupAt ? other.startsAt : makeupAt,
            tz,
            locale
          ),
          title: names.title(other),
        })
      }
    }
  }

  const reach = followingOf(context)
  const rows: Effect[] =
    scope === "this"
      ? [
          {
            label: t("program.cancel.session"),
            value: t("program.cancel.cancelled"),
            note: t("program.cancel.sessionNote", {
              day: lab(session.startsAt),
            }),
          },
          {
            label: t("program.cancel.bookings"),
            value: t("program.cancel.records", { count: session.booked }),
            note: withMakeup
              ? t("program.cancel.toMakeup")
              : t("program.cancel.refunded"),
          },
        ]
      : [
          {
            label: t("program.cancel.series"),
            value: t("program.cancel.ends"),
            note: t("program.cancel.endsCount", { count: reach.length }),
          },
          {
            label: t("program.cancel.bookings"),
            value: t("program.cancel.recordsMore", { count: session.booked }),
            note: t("program.cancel.refunded"),
          },
        ]
  if (withMakeup) {
    rows.push({
      label: t("program.cancel.makeup"),
      value:
        makeupAt === null || makeupEnd === null
          ? "-"
          : `${lab(makeupAt)}, ${timeOf(start)} - ${timeOf(start + length)}`,
      note:
        error === ""
          ? `${makeupRoomName}, ${names.teacherShort(session.instructorId)}`
          : error,
    })
  }
  rows.push({
    label: t("program.notifyRow"),
    value: notify
      ? t("program.email", { count: session.booked })
      : t("program.noSend"),
    note: notify ? t("program.cancel.notifyNote") : t("program.cancel.seeSelf"),
  })

  const save = async () => {
    setFailure(null)
    const reason = note.trim() === "" ? why : `${why}: ${note.trim()}`
    try {
      // The makeup is made first: if its room or teacher refuses it, nothing is cancelled.
      const created =
        withMakeup && makeupAt !== null
          ? await create.mutateAsync({
              centerId: center.id,
              disciplineId: session.disciplineId,
              title: `${names.title(session)} · ${t("program.cancel.makeupTitle")}`,
              roomId: makeupRoom,
              instructorId: session.instructorId,
              assistantIds: session.assistantIds,
              date: makeupDate,
              startTime: timeOf(start),
              durationMinutes: length,
              capacity: session.capacity,
              level: session.level,
              options: session.options,
              weeks: 1,
            })
          : null
      const target = created?.items[0]
      try {
        await cancel.mutateAsync({ sessionId: session.id, scope, reason })
      } catch (caught) {
        // Without the cancel there is nothing to make up for.
        if (target) {
          await callOperation(sessionsCancel, {
            sessionId: target.id,
            scope: "this",
            reason,
          })
        }
        throw caught
      }
      // The cancelled bookings move to the makeup with the same package, role and seat.
      if (target) {
        const moved = await Promise.allSettled(
          roster
            .filter((r) => r.booking.status === "booked")
            .map((r) =>
              callOperation(bookingsCreate, {
                sessionId: target.id,
                personId: r.booking.personId,
                makeupOf: r.booking.id,
              })
            )
        )
        const refused = moved.find((m) => m.status === "rejected")
        if (refused) throw refused.reason
      }
      context.done(
        (scope === "this"
          ? t("program.cancel.doneOne", { day: lab(session.startsAt) }) +
            (withMakeup ? t("program.cancel.makeupPlanned") : "")
          : t("program.cancel.doneSeries", { day: lab(session.startsAt) })) +
          (notify ? t("program.notified") : "")
      )
    } catch (caught) {
      setFailure(caught)
    }
  }

  return (
    <>
      <ProgramSheetHead
        title={t("program.steps.cancel")}
        description={`${title} · ${lab(session.startsAt)}, ${clockOf(session.startsAt, tz, locale)} - ${clockOf(session.endsAt, tz, locale)} · ${names.room(session)}`}
      />
      <ProgramSheetBody>
        <Field className="gap-1">
          <FieldLabel htmlFor="oc-why" className="justify-between">
            {t("program.cancel.why")}
            <span className="text-xs font-normal text-muted-foreground">
              {t("program.cancel.whyHint")}
            </span>
          </FieldLabel>
          <NativeSelect
            id="oc-why"
            value={why}
            onChange={(e) => {
              setWhy(e.target.value)
            }}
          >
            <NativeSelectOption value="">
              {t("program.pickReason")}
            </NativeSelectOption>
            {reasons.map((r) => (
              <NativeSelectOption
                key={r}
                value={t(`program.cancel.reasons.${r}`)}
              >
                {t(`program.cancel.reasons.${r}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field className="gap-1">
          <FieldLabel htmlFor="oc-cnote" className="justify-between">
            {t("program.cancel.note")}
            <span className="text-xs font-normal text-muted-foreground">
              {t("program.cancel.noteHint")}
            </span>
          </FieldLabel>
          <Textarea
            id="oc-cnote"
            rows={2}
            placeholder={t("program.cancel.notePlaceholder")}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
            }}
          />
        </Field>
        {session.seriesId === null ? null : (
          <OptionCards
            legend={t("program.cancel.scope")}
            value={scope}
            onChange={setScope}
            options={[
              {
                id: "this",
                title: t("program.edit.one"),
                hint: t("program.cancel.oneHint"),
              },
              {
                id: "following",
                title: t("program.edit.following"),
                hint: t("program.cancel.followingHint"),
              },
            ]}
          />
        )}
        {scope === "this" ? (
          <SwitchRow
            title={t("program.cancel.makeupSwitch")}
            description={t("program.cancel.makeupHint")}
            isSelected={makeup}
            onChange={setMakeup}
          />
        ) : null}
        {withMakeup ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Field className="gap-1">
              <FieldLabel htmlFor="oc-td">{t("program.fields.day")}</FieldLabel>
              <Input
                id="oc-td"
                type="date"
                className="tabular-nums"
                value={makeupDate}
                onChange={(e) => {
                  setMakeupDate(e.target.value)
                }}
              />
            </Field>
            <Field className="gap-1">
              <FieldLabel htmlFor="oc-tt">
                {t("program.fields.start")}
              </FieldLabel>
              <Input
                id="oc-tt"
                type="time"
                step={900}
                className="tabular-nums"
                value={makeupTime}
                onChange={(e) => {
                  setMakeupTime(e.target.value)
                }}
              />
            </Field>
            <Field className="col-span-2 gap-1">
              <FieldLabel htmlFor="oc-tr">
                {t("program.fields.room")}
              </FieldLabel>
              <NativeSelect
                id="oc-tr"
                value={makeupRoom}
                onChange={(e) => {
                  setMakeupRoom(e.target.value)
                }}
              >
                {rooms.map((r) => (
                  <NativeSelectOption key={r.id} value={r.id}>
                    {r.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          </div>
        ) : null}
        <SwitchRow
          title={t("program.notify")}
          description={t("program.cancel.notifyHint")}
          isSelected={notify}
          onChange={setNotify}
        />
        <Effects title={t("program.cancel.effects")} rows={rows} />
        {error === "" && failure === null ? null : (
          <Warning>{error === "" ? refusal(failure) : error}</Warning>
        )}
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={context.back}>
          {t("program.back")}
        </Button>
        <Button
          variant="destructive"
          isDisabled={why === "" || error !== "" || busy}
          onPress={() => {
            void save()
          }}
        >
          {scope === "this"
            ? t("program.steps.cancel")
            : t("program.cancel.endSeries")}
        </Button>
      </ProgramSheetFoot>
    </>
  )
}
