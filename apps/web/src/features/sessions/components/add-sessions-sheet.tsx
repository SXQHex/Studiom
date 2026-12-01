import {
  getDayOfWeek,
  parseDate,
  type CalendarDate,
} from "@internationalized/date"
import { useMutation, useQuery } from "@tanstack/react-query"
import type { Room } from "@workspace/contracts/organization"
import type { Person } from "@workspace/contracts/person"
import type { Session } from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { Toggle } from "@workspace/ui/components/toggle"

import { useRefusalText } from "@/lib/refusal"

import { centerToday, weekStart } from "../api/center-day"
import type { SessionNames } from "../api/lookups"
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
import { createSessionsMutation, sessionsQuery } from "../api/queries"
import { Note, Warning } from "./program-parts"
import {
  ProgramSheet,
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "./program-sheet"
import { roomClash } from "./session-sheet-context"

type Mode = "one" | "series"

const lengths = [45, 60, 75, 90, 120] as const
const seriesWeeks = [4, 8, 12] as const
const weekMs = 7 * 24 * 60 * 60_000

/** 0 for Monday to 6 for Sunday, whatever the device's locale. */
function weekdayIndex(day: CalendarDate) {
  return getDayOfWeek(day, "tr-TR")
}

/** A class the center already runs, with the values a new one starts from. */
interface ClassType {
  name: string
  model: Session
}

const segment =
  "h-7.5 rounded-md px-3 text-muted-foreground hover:bg-transparent aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-[0_1px_2px_oklch(0_0_0/8%)]"

/**
 * "Seans ekle" (target `#sa-sheet`): one session or a weekly series on chosen weekdays,
 * with the sessions it will create listed and checked for clashes before saving.
 */
export function AddSessionsSheet({
  center,
  names,
  rooms,
  teachers,
  locale,
  now,
  onClose,
  onDone,
}: {
  center: { id: string; organizationId: string; timeZone: string }
  names: SessionNames
  rooms: readonly Room[]
  teachers: readonly Person[]
  locale: string
  now: Date
  onClose: () => void
  /** Shows what was created and the day of its first session. */
  onDone: (notice: string, first: CalendarDate) => void
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const tz = center.timeZone
  const today = centerToday(now, tz)
  const recent = useQuery(
    sessionsQuery({
      centerId: center.id,
      from: new Date(now.getTime() - 4 * weekMs).toISOString(),
      to: new Date(now.getTime() + 4 * weekMs).toISOString(),
    })
  ).data?.items
  const types: ClassType[] = []
  for (const s of (recent ?? []).toSorted((a, b) =>
    b.startsAt.localeCompare(a.startsAt)
  )) {
    const name = names.title(s)
    if (s.status === "scheduled" && !types.some((x) => x.name === name)) {
      types.push({ name, model: s })
    }
  }
  types.sort((a, b) => a.name.localeCompare(b.name, locale))

  const firstDay = weekStart(today).add({ days: 10 })
  const [mode, setMode] = useState<Mode>("series")
  const [typeName, setTypeName] = useState("")
  const [teacherId, setTeacherId] = useState("")
  const [roomId, setRoomId] = useState("")
  const [capacity, setCapacity] = useState("")
  const [date, setDate] = useState(firstDay.toString())
  const [time, setTime] = useState("19:00")
  const [length, setLength] = useState(60)
  const [weeks, setWeeks] = useState<number>(8)
  // The first session is next week's Thursday, as in the target.
  const [days, setDays] = useState<readonly number[]>([3])
  const create = useMutation(createSessionsMutation)

  const type = types.find((x) => x.name === typeName) ?? types[0]
  const pick = (next: ClassType) => {
    setTypeName(next.name)
    setTeacherId(next.model.instructorId)
    setRoomId(next.model.roomId)
    setCapacity(String(next.model.capacity))
    setLength(minutesBetween(next.model.startsAt, next.model.endsAt))
  }
  // The first class type fills the form once the center's classes load.
  if (typeName === "" && type) pick(type)

  const room = rooms.find((r) => r.id === roomId)
  const start = minutesOf(time)
  const from = date === "" ? null : parseDate(date)
  const lastDay = from?.add({ weeks: weeks + 1 }) ?? today
  const around =
    useQuery({
      ...sessionsQuery({
        centerId: center.id,
        from: (from ?? today).toDate(tz).toISOString(),
        to: lastDay.toDate(tz).toISOString(),
      }),
      enabled: from !== null,
    }).data?.items ?? []

  const lab = (utc: string) => dayLabel(utc, tz, locale)
  const dates: CalendarDate[] = []
  let error = ""
  if (from === null) error = t("program.add.errors.firstDate")
  else if (mode === "one") dates.push(from)
  else if (days.length === 0) error = t("program.add.errors.days")
  else {
    for (const d of days) {
      const first = from.add({ days: (d - weekdayIndex(from) + 7) % 7 })
      for (let k = 0; k < weeks; k++) dates.push(first.add({ weeks: k }))
    }
    dates.sort((a, b) => a.compare(b))
  }
  const items = dates.map((day) => {
    const startsAt = Number.isNaN(start)
      ? null
      : atCenter(day.toString(), start, tz)
    let problem = ""
    if (startsAt === null) problem = t("program.add.errors.when")
    else if (start < programHours.from || start + length > programHours.to) {
      problem = t("program.errors.hours")
    } else if (Date.parse(startsAt) <= now.getTime()) {
      problem = t("program.errors.past", { day: lab(startsAt) })
    } else {
      const endsAt = new Date(
        Date.parse(startsAt) + length * 60_000
      ).toISOString()
      const other = roomClash(around, { startsAt, endsAt, roomId }, new Set())
      if (other) {
        problem = t("program.errors.clash", {
          room: room?.name ?? "",
          day: lab(startsAt),
          time: clockOf(other.startsAt, tz, locale),
          title: names.title(other),
        })
      }
    }
    return { day, startsAt, problem }
  })
  if (error === "") error = items.find((i) => i.problem !== "")?.problem ?? ""
  const places = Number(capacity)
  if (error === "" && (!Number.isInteger(places) || places < 1)) {
    error = t("program.add.errors.capacity")
  }
  if (error === "" && room && places > room.capacity) {
    error = t("program.errors.roomLimit", {
      room: room.name,
      count: room.capacity,
    })
  }
  const bad = items.filter((i) => i.problem !== "").length
  const hours = Number.isNaN(start)
    ? "-"
    : `${timeOf(start)} - ${timeOf(start + length)}`

  const save = async () => {
    if (!type || from === null) return
    const { model } = type
    const starts =
      mode === "one"
        ? [from]
        : days.map((d) => from.add({ days: (d - weekdayIndex(from) + 7) % 7 }))
    try {
      await Promise.all(
        starts.map((first) =>
          create.mutateAsync({
            centerId: center.id,
            disciplineId: model.disciplineId,
            title: model.title,
            roomId,
            instructorId: teacherId,
            assistantIds: [],
            date: first.toString(),
            startTime: timeOf(start),
            durationMinutes: length,
            capacity: places,
            level: model.level,
            options: model.options,
            weeks: mode === "one" ? 1 : weeks,
          })
        )
      )
    } catch {
      return
    }
    const first = items[0]
    if (!first) return
    onDone(
      mode === "one"
        ? t("program.add.doneOne", {
            when: `${lab(first.startsAt ?? "")} ${timeOf(start)}`,
          })
        : t("program.add.doneSeries", { count: items.length, name: type.name }),
      first.day
    )
  }

  return (
    <ProgramSheet isOpen onClose={onClose}>
      <ProgramSheetHead
        title={
          mode === "one"
            ? t("program.add.titleOne")
            : t("program.add.titleSeries")
        }
        description={t("program.add.zone", { zone: tz })}
      />
      <ProgramSheetBody>
        <div className="grid gap-1">
          <span className="text-sm font-medium">{t("program.add.kind")}</span>
          <fieldset
            aria-label={t("program.add.kindLabel")}
            className="flex w-full gap-0.5 rounded-lg bg-muted p-[3px]"
          >
            {(["one", "series"] as const).map((m) => (
              <Toggle
                key={m}
                isSelected={mode === m}
                onChange={() => {
                  setMode(m)
                }}
                className={segment}
              >
                {m === "one" ? t("program.add.one") : t("program.add.series")}
              </Toggle>
            ))}
          </fieldset>
          <span className="text-xs text-muted-foreground">
            {mode === "one"
              ? t("program.add.oneHint")
              : t("program.add.seriesHint")}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field className="gap-1">
            <FieldLabel htmlFor="sa-type">{t("program.add.type")}</FieldLabel>
            <NativeSelect
              id="sa-type"
              value={type?.name ?? ""}
              onChange={(e) => {
                const next = types.find((x) => x.name === e.target.value)
                if (next) pick(next)
              }}
            >
              {types.map((x) => (
                <NativeSelectOption key={x.name} value={x.name}>
                  {x.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="sa-coach" className="justify-between">
              {t("program.facts.instructor")}
              <span className="text-xs font-normal text-muted-foreground">
                {t("program.facts.instructorNote")}
              </span>
            </FieldLabel>
            <NativeSelect
              id="sa-coach"
              value={teacherId}
              onChange={(e) => {
                setTeacherId(e.target.value)
              }}
            >
              {teachers.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {names.teacherShort(p.id)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="sa-room">
              {t("program.fields.room")}
            </FieldLabel>
            <NativeSelect
              id="sa-room"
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
          <Field className="gap-1">
            <FieldLabel htmlFor="sa-cap" className="justify-between">
              {t("program.fields.capacity")}
              <span className="text-xs font-normal text-muted-foreground">
                {t("program.facts.roomLimit", { count: room?.capacity ?? 0 })}
              </span>
            </FieldLabel>
            <Input
              id="sa-cap"
              type="number"
              min={1}
              className="tabular-nums"
              value={capacity}
              onChange={(e) => {
                setCapacity(e.target.value)
              }}
            />
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="sa-date">
              {mode === "one"
                ? t("program.add.date")
                : t("program.add.firstDate")}
            </FieldLabel>
            <Input
              id="sa-date"
              type="date"
              min={today.toString()}
              className="tabular-nums"
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
              }}
            />
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="sa-time">
              {t("program.fields.start")}
            </FieldLabel>
            <Input
              id="sa-time"
              type="time"
              step={900}
              className="tabular-nums"
              value={time}
              onChange={(e) => {
                setTime(e.target.value)
              }}
            />
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="sa-len">
              {t("program.fields.length")}
            </FieldLabel>
            <NativeSelect
              id="sa-len"
              value={String(length)}
              onChange={(e) => {
                setLength(Number(e.target.value))
              }}
            >
              {(lengths.some((v) => v === length)
                ? lengths
                : [...lengths, length].toSorted((a, b) => a - b)
              ).map((v) => (
                <NativeSelectOption key={v} value={String(v)}>
                  {t("program.minutes", { count: v })}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          {mode === "series" ? (
            <Field className="gap-1">
              <FieldLabel htmlFor="sa-weeks">
                {t("program.add.weeks")}
              </FieldLabel>
              <NativeSelect
                id="sa-weeks"
                value={String(weeks)}
                onChange={(e) => {
                  setWeeks(Number(e.target.value))
                }}
              >
                {seriesWeeks.map((v) => (
                  <NativeSelectOption key={v} value={String(v)}>
                    {t("program.add.weekCount", { count: v })}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          ) : null}
        </div>
        {mode === "series" ? (
          <div className="grid gap-1">
            <span className="text-sm font-medium">{t("program.add.days")}</span>
            <fieldset
              aria-label={t("program.add.daysLabel")}
              className="flex w-full gap-0.5 rounded-lg bg-muted p-[3px]"
            >
              {Array.from({ length: 7 }, (_, d) => {
                const label = weekdayOf(
                  atCenter(
                    weekStart(today).add({ days: d }).toString(),
                    12 * 60,
                    tz
                  ),
                  tz,
                  locale
                )
                return (
                  <Toggle
                    key={d}
                    isSelected={days.includes(d)}
                    onChange={(on) => {
                      setDays(on ? [...days, d] : days.filter((x) => x !== d))
                    }}
                    className={segment}
                  >
                    {label}
                  </Toggle>
                )
              })}
            </fieldset>
          </div>
        ) : null}
        <div>
          <p className="text-[0.8125rem] font-medium">
            {t("program.add.preview", { count: items.length })}
          </p>
          <ul className="mt-2 divide-y overflow-hidden rounded-[0.625rem] border">
            {items.length === 0 ? (
              <li className="px-3 py-2.5 text-muted-foreground">
                {t("program.add.none")}
              </li>
            ) : (
              items.slice(0, 5).map((i) => (
                <li
                  key={i.day.toString()}
                  className="flex justify-between gap-3 px-3 py-2.5"
                >
                  <span className="tabular-nums">
                    {`${lab(i.startsAt ?? i.day.toDate(tz).toISOString())}, ${hours}`}
                  </span>
                  <b
                    className={
                      i.problem === ""
                        ? "font-medium text-muted-foreground"
                        : "font-medium text-destructive"
                    }
                  >
                    {i.problem === ""
                      ? (room?.name ?? "")
                      : t("program.add.clashing")}
                  </b>
                </li>
              ))
            )}
            {items.length > 5 ? (
              <li className="px-3 py-2.5 text-muted-foreground">
                {t("program.add.more", { count: items.length - 5 })}
              </li>
            ) : null}
          </ul>
        </div>
        {error === "" && !create.isError ? null : (
          <Warning>
            {error === ""
              ? refusal(create.error)
              : error +
                (bad > 1 ? t("program.add.problems", { count: bad }) : "")}
          </Warning>
        )}
        <Note>{t("program.add.note")}</Note>
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={onClose}>
          {t("program.dismiss")}
        </Button>
        <Button
          isDisabled={error !== "" || items.length === 0 || create.isPending}
          onPress={() => {
            void save()
          }}
        >
          {mode === "one"
            ? t("program.add.createOne")
            : t("program.add.createSeries", { count: items.length })}
        </Button>
      </ProgramSheetFoot>
    </ProgramSheet>
  )
}
