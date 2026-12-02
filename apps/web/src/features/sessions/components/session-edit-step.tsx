import { parseDate } from "@internationalized/date"
import { useMutation } from "@tanstack/react-query"
import type { SessionChanges } from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"

import { useRefusalText } from "@/lib/refusal"

import { localParts, weekStart } from "../api/center-day"
import {
  atCenter,
  clockOf,
  dayLabel,
  minutesBetween,
  minutesOf,
  programHours,
  timeOf,
  weekdayOf,
} from "../api/program-format"
import { updateSessionsMutation } from "../api/queries"
import { OptionCards, SwitchRow } from "./program-options"
import { Effects, Warning } from "./program-parts"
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

const lengths = [30, 45, 60, 75, 90, 120] as const

type Scope = "this" | "following"

/** "Seansı düzenle" (target `#oc-p-edit`): day, time, length, places and room. */
export function SessionEditStep({ context }: { context: SessionSheetContext }) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const { session, title, nearby, names, rooms, center, locale, now } = context
  const tz = center.timeZone
  const local = localParts(session.startsAt, tz)
  const monday = weekStart(parseDate(local.date))
  const days = Array.from({ length: 7 }, (_, i) => monday.add({ days: i }))
  const was = {
    date: local.date,
    start: minutesOf(local.time),
    length: minutesBetween(session.startsAt, session.endsAt),
    capacity: session.capacity,
    roomId: session.roomId,
  }
  const [date, setDate] = useState(was.date)
  const [start, setStart] = useState(local.time)
  const [length, setLength] = useState(was.length)
  const [capacity, setCapacity] = useState(String(was.capacity))
  const [roomId, setRoomId] = useState(was.roomId)
  const [scope, setScope] = useState<Scope>("this")
  const [notify, setNotify] = useState(true)
  const update = useMutation(updateSessionsMutation)

  const startMin = minutesOf(start)
  const places = Number(capacity)
  const room = rooms.find((r) => r.id === roomId)
  const roomName = room?.name ?? ""
  const changed =
    date !== was.date ||
    startMin !== was.start ||
    length !== was.length ||
    places !== was.capacity ||
    roomId !== was.roomId
  const reach = scope === "this" ? [session] : followingOf(context)
  const shift = parseDate(date).compare(parseDate(was.date))
  const lab = (utc: string) => dayLabel(utc, tz, locale)

  let error = ""
  if (
    Number.isNaN(startMin) ||
    startMin < programHours.from ||
    startMin + length > programHours.to
  ) {
    error = t("program.errors.hours")
  } else if (!Number.isInteger(places) || places < session.booked) {
    error = t("program.errors.capacityBelow", { count: session.booked })
  } else if (room && places > room.capacity) {
    error = t("program.errors.roomLimit", {
      room: roomName,
      count: room.capacity,
    })
  } else if (changed) {
    const skip = new Set(reach.map((s) => s.id))
    for (const target of reach) {
      const day = parseDate(localParts(target.startsAt, tz).date).add({
        days: shift,
      })
      const startsAt = atCenter(day.toString(), startMin, tz)
      const endsAt = new Date(
        Date.parse(startsAt) + length * 60_000
      ).toISOString()
      if (Date.parse(startsAt) <= now.getTime()) {
        error = t("program.errors.past", { day: lab(startsAt) })
        break
      }
      const other = roomClash(nearby, { startsAt, endsAt, roomId }, skip)
      if (other) {
        error = t("program.errors.clash", {
          room: roomName,
          day: lab(startsAt),
          time: clockOf(
            other.startsAt > startsAt ? other.startsAt : startsAt,
            tz,
            locale
          ),
          title: names.title(other),
        })
        break
      }
    }
  }

  const newStart = Number.isNaN(startMin) ? null : atCenter(date, startMin, tz)
  const weekday = weekdayOf(atCenter(date, 12 * 60, tz), tz, locale)
  const hours =
    newStart === null
      ? "-"
      : `${timeOf(startMin)} - ${timeOf(startMin + length)}`
  const rows = [
    {
      label: t("program.edit.scopeRow"),
      value:
        scope === "this"
          ? t("program.edit.scopeOne", { day: lab(session.startsAt) })
          : t("program.edit.scopeSome", {
              day: lab(newStart ?? session.startsAt),
              count: reach.length,
            }),
      note:
        scope === "this"
          ? t("program.edit.scopeOneNote")
          : t("program.edit.scopeSomeNote"),
    },
    {
      label: t("program.edit.newTime"),
      value: `${weekday} ${hours} · ${roomName}`,
      note: changed
        ? t("program.edit.before", {
            value: `${weekdayOf(session.startsAt, tz, locale)} ${timeOf(was.start)} - ${timeOf(was.start + was.length)} · ${names.room(session)}`,
          })
        : t("program.edit.noChange"),
    },
    {
      label: t("program.edit.members"),
      value: t("program.bookings", { count: session.booked }),
      note:
        scope === "this"
          ? t("program.edit.membersOne")
          : t("program.edit.membersSome"),
    },
  ]

  const save = () => {
    const changes: SessionChanges = {}
    if (date !== was.date) changes.date = date
    if (startMin !== was.start) changes.startTime = timeOf(startMin)
    if (length !== was.length) changes.durationMinutes = length
    if (places !== was.capacity) changes.capacity = places
    if (roomId !== was.roomId) changes.roomId = roomId
    update.mutate(
      { sessionId: session.id, scope, changes },
      {
        onSuccess: () => {
          context.done(
            (scope === "this"
              ? t("program.edit.doneOne", { day: lab(session.startsAt) })
              : t("program.edit.doneSome")) +
              (notify ? t("program.notified") : "")
          )
        },
      }
    )
  }

  return (
    <>
      <ProgramSheetHead
        title={t("program.steps.edit")}
        description={`${title} · ${lab(session.startsAt)}, ${clockOf(session.startsAt, tz, locale)} - ${clockOf(session.endsAt, tz, locale)} · ${names.room(session)}`}
      />
      <ProgramSheetBody>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field className="gap-1">
            <FieldLabel htmlFor="oc-d">{t("program.fields.day")}</FieldLabel>
            <NativeSelect
              id="oc-d"
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
              }}
            >
              {days.map((d) => (
                <NativeSelectOption key={d.toString()} value={d.toString()}>
                  {weekdayOf(atCenter(d.toString(), 12 * 60, tz), tz, locale)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="oc-s">{t("program.fields.start")}</FieldLabel>
            <Input
              id="oc-s"
              type="time"
              step={900}
              className="tabular-nums"
              value={start}
              onChange={(e) => {
                setStart(e.target.value)
              }}
            />
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="oc-l">{t("program.fields.length")}</FieldLabel>
            <NativeSelect
              id="oc-l"
              value={String(length)}
              onChange={(e) => {
                setLength(Number(e.target.value))
              }}
            >
              {(lengths.some((v) => v === was.length)
                ? lengths
                : [...lengths, was.length].toSorted((a, b) => a - b)
              ).map((v) => (
                <NativeSelectOption key={v} value={String(v)}>
                  {t("program.minutes", { count: v })}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="oc-c">
              {t("program.fields.capacity")}
            </FieldLabel>
            <Input
              id="oc-c"
              type="number"
              min={1}
              className="tabular-nums"
              value={capacity}
              onChange={(e) => {
                setCapacity(e.target.value)
              }}
            />
          </Field>
          <Field className="col-span-2 gap-1">
            <FieldLabel htmlFor="oc-r">{t("program.fields.room")}</FieldLabel>
            <NativeSelect
              id="oc-r"
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value)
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
        {session.seriesId === null ? null : (
          <OptionCards
            legend={t("program.scope")}
            value={scope}
            onChange={setScope}
            options={[
              {
                id: "this",
                title: t("program.edit.one"),
                hint: t("program.edit.oneHint"),
              },
              {
                id: "following",
                title: t("program.edit.following"),
                hint: t("program.edit.followingHint"),
              },
            ]}
          />
        )}
        <Effects title={t("program.effect")} rows={rows} />
        {error === "" && !update.isError ? null : (
          <Warning>{error === "" ? refusal(update.error) : error}</Warning>
        )}
        <SwitchRow
          title={t("program.notify")}
          description={t("program.edit.notifyHint")}
          isSelected={notify}
          onChange={setNotify}
        />
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={context.back}>
          {t("program.back")}
        </Button>
        <Button
          isDisabled={!changed || error !== "" || update.isPending}
          onPress={save}
        >
          {t("program.edit.save")}
        </Button>
      </ProgramSheetFoot>
    </>
  )
}
