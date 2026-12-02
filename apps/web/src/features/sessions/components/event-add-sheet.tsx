import { useMutation, useQuery } from "@tanstack/react-query"
import type { PackageTemplate } from "@workspace/contracts/commerce"
import type { Center } from "@workspace/contracts/organization"
import type { EventDetail, EventListItem } from "@workspace/contracts/schedule"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { CheckboxGroup, CheckboxRow } from "@workspace/ui/components/checkbox"
import { Label } from "@workspace/ui/components/label"
import { Field, FieldLabel, FieldSet } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { SelectBox, SelectBoxOption } from "@/components/forms/select-box"
import { DateText, TimeText } from "@/components/forms/date-time-fields"
import { documentsQuery } from "@/features/definitions/api/queries"
import { packageTemplatesQuery } from "@/features/packages/api/queries"
import { formatMoney } from "@/lib/intl"
import { useRefusalText } from "@/lib/refusal"

import { createEventMutation, updateEventMutation } from "../api/events"
import { roomsQuery, teachersQuery, useSessionNames } from "../api/lookups"
import { atCenter, clockOf, minutesOf } from "../api/program-format"
import { sessionsQuery } from "../api/queries"
import { SwitchRow } from "./program-options"
import { Effects, Segment, Warning } from "./program-parts"
import {
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "./program-sheet"

const dayMs = 86_400_000

/** The day `days` after `now` at the center, as "2026-11-28" (ADR-008). */
function dayAt(now: Date, timeZone: string, days: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(
    now.getTime() + days * dayMs
  )
}

/** The digits of a typed amount, as the target reads `inputmode="numeric"` fields. */
function digitsOf(text: string) {
  const digits = text.replaceAll(/\D/g, "")
  return digits === "" ? 0 : Number(digits)
}

/** A label above its control, with an optional hint on the right (target `.label .hint`). */
function Labelled({
  id,
  label,
  hint,
}: {
  id: string
  label: string
  hint?: string
}) {
  return (
    <FieldLabel htmlFor={id} id={`${id}-label`} className="justify-between">
      {label}
      {hint === undefined ? null : (
        <span className="text-xs/normal font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </FieldLabel>
  )
}

/** A choice between two buttons under a label (target `.label` + `.seg`). */
function Choice({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-1">
      <span className="text-sm font-medium">{label}</span>
      <FieldSet
        aria-label={label}
        className="flex flex-row gap-0.5 rounded-lg bg-muted p-[3px]"
      >
        {children}
      </FieldSet>
      {hint === undefined ? null : (
        <span className="text-xs text-muted-foreground">{hint}</span>
      )}
    </div>
  )
}

const lessonsOf = (p: Pick<PackageTemplate, "credits">) =>
  p.credits.kind === "unlimited" ? Number.POSITIVE_INFINITY : p.credits.count

/** A list of ticked cards (target `fieldset.scope` of `.opt` checkboxes). */
function TickCards({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string
  value: readonly string[]
  options: readonly { id: string; title: string }[]
  onChange: (ids: string[]) => void
}) {
  return (
    <CheckboxGroup
      value={[...value]}
      onChange={onChange}
      className="grid gap-2"
    >
      <Label className="mb-0.5 text-sm font-medium">{legend}</Label>
      {options.map((o) => (
        <CheckboxRow
          key={o.id}
          value={o.id}
          className="relative rounded-lg border px-3 py-2.5 data-[selected]:border-foreground"
        >
          <b className="font-medium">{o.title}</b>
        </CheckboxRow>
      ))}
    </CheckboxGroup>
  )
}

/**
 * "Etkinlik ekle": a workshop or a practice night, saved as a draft once its room,
 * places, fee and teachers hold (target `#ev-sheet`). Given an event, the same sheet
 * changes it ("Etkinliği düzenle").
 */
export function EventAddSheet({
  center,
  organizationId,
  events,
  now,
  event,
  onClose,
  onDone,
}: {
  center: Center
  organizationId: string
  events: readonly EventListItem[]
  now: Date
  /** The event to change; a new draft when absent. */
  event?: EventDetail
  onClose: () => void
  onDone: (notice: string, eventId: string) => void
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const tz = center.timeZone
  const names = useSessionNames(organizationId, center.id)
  const rooms = (useQuery(roomsQuery(center.id)).data?.items ?? [])
    .filter((r) => r.status === "active")
    .toSorted((a, b) => a.name.localeCompare(b.name, "tr"))
  const teachers =
    useQuery(teachersQuery(organizationId, center.id)).data?.items ?? []
  // A practice is for members on a lesson package: trials are left out, unlimited first,
  // then the larger packages (target `PRODS`).
  const templates = (
    useQuery(packageTemplatesQuery(organizationId)).data?.items ?? []
  )
    .filter((p) => p.status === "active" && p.kind !== "trial")
    .toSorted((a, b) => lessonsOf(b) - lessonsOf(a))
  const documents = useQuery(documentsQuery(organizationId)).data?.items ?? []
  const create = useMutation(createEventMutation)
  const change = useMutation(updateEventMutation)
  const saving = event === undefined ? create : change
  const editing = event?.event
  const registered =
    event?.places.filter((p) => p.status === "active").length ?? 0
  const clock0 = (utc: string) => clockOf(utc, tz, "en-GB")
  const nameRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState(editing?.title ?? "")
  const [kind, setKind] = useState<"workshop" | "practice">(
    editing?.kind ?? "workshop"
  )
  const [date, setDate] = useState(() =>
    editing ? dayAt(new Date(editing.startsAt), tz, 0) : dayAt(now, tz, 24)
  )
  const [start, setStart] = useState(
    editing ? clock0(editing.startsAt) : "14:00"
  )
  const [end, setEnd] = useState(editing ? clock0(editing.endsAt) : "17:00")
  const [inside, setInside] = useState(editing ? editing.roomId !== null : true)
  const [pickedRoom, setPickedRoom] = useState(editing?.roomId ?? "")
  const [capacity, setCapacity] = useState(
    editing ? String(editing.capacity ?? "") : "16"
  )
  const [unlimited, setUnlimited] = useState(
    editing ? editing.capacity === null : false
  )
  const [fee, setFee] = useState(
    editing
      ? editing.fee === null
        ? ""
        : String(editing.fee.amountMinor / 100)
      : "450"
  )
  const [templateIds, setTemplateIds] = useState<string[]>(
    editing ? [...editing.templateIds] : []
  )
  const [documentId, setDocumentId] = useState(editing?.documentId ?? "")
  const [instructorIds, setInstructorIds] = useState<string[]>(
    editing ? [...editing.instructorIds] : []
  )

  // The sheet opens on its title, as the target focuses `#ev-t`.
  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  const room = rooms.find((r) => r.id === pickedRoom) ?? rooms[0]
  const today = dayAt(now, tz, 0)
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(date)
  const from = validDay ? atCenter(date, 0, tz) : null
  const daySessions =
    useQuery({
      ...sessionsQuery({
        centerId: center.id,
        from: from ?? now.toISOString(),
        to: new Date(
          Date.parse(from ?? now.toISOString()) + dayMs
        ).toISOString(),
      }),
      enabled: from !== null && inside,
    }).data?.items ?? []

  const startMin = minutesOf(start)
  const endMin = minutesOf(end)
  const timed = validDay && !Number.isNaN(startMin) && !Number.isNaN(endMin)
  const startsAt = timed ? atCenter(date, startMin, tz) : ""
  const endsAt = timed ? atCenter(date, endMin, tz) : ""
  const places = inside || !unlimited ? digitsOf(capacity) : null
  const amount = digitsOf(fee)
  const clock = (utc: string) => clockOf(utc, tz, locale)

  const clash = (() => {
    if (!inside || !room || !timed || endMin <= startMin) return ""
    const lesson = daySessions.find(
      (s) =>
        s.status === "scheduled" &&
        s.roomId === room.id &&
        s.startsAt < endsAt &&
        startsAt < s.endsAt
    )
    if (lesson) {
      return t("events.sheet.clashSession", {
        title: names.title(lesson),
        room: room.name,
        from: clock(lesson.startsAt),
        to: clock(lesson.endsAt),
      })
    }
    const other = events.find(
      (e) =>
        e.id !== editing?.id &&
        e.status !== "cancelled" &&
        e.roomId === room.id &&
        e.startsAt < endsAt &&
        startsAt < e.endsAt
    )
    return other ? t("events.sheet.clashEvent", { title: other.title }) : ""
  })()

  const error = (() => {
    if (title.trim() === "") return t("events.sheet.errTitle")
    if (!validDay || date < today) return t("events.sheet.errPast")
    if (!timed || endMin <= startMin) return t("events.sheet.errEnd")
    if (clash !== "") return t("events.sheet.errClash", { clash })
    if (places !== null && places <= 0) return t("events.sheet.errCapacity")
    if (inside && room && places !== null && places > room.capacity) {
      return t("events.sheet.errRoomLimit", {
        room: room.name,
        limit: room.capacity,
      })
    }
    if (places !== null && places < registered) {
      return t("events.sheet.errBelow", { count: registered })
    }
    if (kind === "workshop" && amount <= 0) return t("events.sheet.errFee")
    if (kind === "practice" && templateIds.length === 0) {
      return t("events.sheet.errProducts")
    }
    if (instructorIds.length === 0) return t("events.sheet.errDuty")
    return ""
  })()

  const money = (value: number) =>
    formatMoney({ amountMinor: value * 100, currency: center.currency }, locale)

  const save = () => {
    const fields = {
      title: title.trim(),
      kind,
      startsAt,
      endsAt,
      roomId: inside && room ? room.id : null,
      capacity: places,
      fee:
        kind === "workshop"
          ? { amountMinor: amount * 100, currency: center.currency }
          : null,
      templateIds: kind === "practice" ? templateIds : [],
      instructorIds,
      documentId: kind === "workshop" && documentId !== "" ? documentId : null,
    }
    if (editing) {
      change.mutate(
        { eventId: editing.id, ...fields },
        {
          onSuccess: (saved) => {
            onDone(t("events.sheet.updated"), saved.id)
          },
        }
      )
      return
    }
    create.mutate(
      { centerId: center.id, ...fields },
      {
        onSuccess: (saved) => {
          onDone(t("events.done"), saved.id)
        },
      }
    )
  }

  // A published event's members hear about a new day, time or room (target `eCheck`).
  const moved =
    editing !== undefined &&
    (editing.startsAt !== startsAt ||
      editing.roomId !== (inside && room ? room.id : null))

  return (
    <>
      <ProgramSheetHead
        title={editing ? t("events.sheet.editTitle") : t("events.sheet.title")}
        description={editing ? editing.title : t("events.sheet.sub")}
      />
      <ProgramSheetBody>
        <Field className="gap-1">
          <Labelled id="ev-t" label={t("events.sheet.name")} />
          <Input
            id="ev-t"
            ref={nameRef}
            autoComplete="off"
            placeholder={t("events.sheet.namePlaceholder")}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
            }}
          />
        </Field>
        <Choice
          label={t("events.sheet.kind")}
          hint={
            kind === "practice"
              ? t("events.sheet.practiceHint")
              : t("events.sheet.workshopHint")
          }
        >
          {(["workshop", "practice"] as const).map((k) => (
            <Segment
              key={k}
              isSelected={kind === k}
              onChange={() => {
                setKind(k)
                // A practice needs a product; the first is ticked for a start.
                const first = templates[0]
                if (k === "practice" && templateIds.length === 0 && first) {
                  setTemplateIds([first.id])
                }
              }}
            >
              {k === "practice"
                ? t("events.sheet.practice")
                : t("events.sheet.workshop")}
            </Segment>
          ))}
        </Choice>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field className="col-span-2 gap-1">
            <Labelled id="ev-d" label={t("events.sheet.date")} />
            <DateText labelledBy="ev-d-label" value={date} onChange={setDate} />
          </Field>
          <Field className="gap-1">
            <Labelled id="ev-s" label={t("events.sheet.start")} />
            <TimeText
              labelledBy="ev-s-label"
              value={start}
              onChange={setStart}
            />
          </Field>
          <Field className="gap-1">
            <Labelled id="ev-e" label={t("events.sheet.end")} />
            <TimeText labelledBy="ev-e-label" value={end} onChange={setEnd} />
          </Field>
        </div>
        <Choice label={t("events.sheet.place")}>
          {([true, false] as const).map((v) => (
            <Segment
              key={String(v)}
              isSelected={inside === v}
              onChange={() => {
                setInside(v)
              }}
            >
              {v ? t("events.sheet.inside") : t("events.sheet.outside")}
            </Segment>
          ))}
        </Choice>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {inside ? (
            <Field className="gap-1">
              <Labelled id="ev-room" label={t("events.sheet.room")} />
              <SelectBox
                id="ev-room"
                className="w-full"
                value={room?.id ?? ""}
                onChange={(value) => {
                  setPickedRoom(value)
                }}
              >
                {rooms.map((r) => (
                  <SelectBoxOption key={r.id} value={r.id}>
                    {r.name}
                  </SelectBoxOption>
                ))}
              </SelectBox>
            </Field>
          ) : null}
          <Field className="gap-1">
            <Labelled id="ev-cap" label={t("events.sheet.capacity")} />
            <Input
              id="ev-cap"
              inputMode="numeric"
              className="tabular-nums"
              disabled={!inside && unlimited}
              value={capacity}
              onChange={(e) => {
                setCapacity(e.target.value)
              }}
            />
            <span className="text-xs text-muted-foreground">
              {inside
                ? t("events.sheet.roomLimit", { limit: room?.capacity ?? 0 })
                : unlimited
                  ? t("events.sheet.unlimited")
                  : t("events.sheet.noRoomLimit")}
            </span>
          </Field>
        </div>
        {inside ? null : (
          <SwitchRow
            title={t("events.sheet.unlimitedSwitch")}
            description={t("events.sheet.unlimitedHint")}
            isSelected={unlimited}
            onChange={setUnlimited}
          />
        )}
        {kind === "workshop" ? (
          <Field className="gap-1">
            <Labelled
              id="ev-fee"
              label={t("events.sheet.fee")}
              hint={t("events.sheet.feeHint")}
            />
            <Input
              id="ev-fee"
              inputMode="numeric"
              className="tabular-nums"
              value={fee}
              onChange={(e) => {
                setFee(e.target.value)
              }}
            />
          </Field>
        ) : (
          <TickCards
            legend={t("events.sheet.products")}
            value={templateIds}
            options={templates.map((p) => ({ id: p.id, title: p.name }))}
            onChange={setTemplateIds}
          />
        )}
        {kind === "workshop" ? (
          <Field className="gap-1">
            <Labelled
              id="ev-doc"
              label={t("events.sheet.document")}
              hint={t("events.sheet.documentHint")}
            />
            <SelectBox
              id="ev-doc"
              className="w-full"
              value={documentId}
              onChange={(value) => {
                setDocumentId(value)
              }}
            >
              <SelectBoxOption value="">
                {t("events.sheet.noDocument")}
              </SelectBoxOption>
              {documents
                .filter((d) => d.requiresAcceptance)
                .map((d) => (
                  <SelectBoxOption key={d.id} value={d.id}>
                    {d.title}
                  </SelectBoxOption>
                ))}
            </SelectBox>
          </Field>
        ) : null}
        <TickCards
          legend={t("events.sheet.duty")}
          value={instructorIds}
          options={teachers.map((p) => ({
            id: p.id,
            title: `${p.firstName} ${p.lastName}`,
          }))}
          onChange={setInstructorIds}
        />
        <Effects
          title={t("events.sheet.effect")}
          rows={[
            {
              label: t("events.sheet.capacityRow"),
              value:
                places === null
                  ? t("events.sheet.unlimited")
                  : inside && room
                    ? t("events.sheet.capacityRoom", {
                        places,
                        limit: room.capacity,
                      })
                    : String(places),
              note: t("events.sheet.capacityNote"),
            },
            {
              label: t("events.sheet.clashRow"),
              value:
                clash === ""
                  ? t("events.sheet.clashNo")
                  : t("events.sheet.clashYes"),
              note:
                clash === ""
                  ? inside
                    ? t("events.sheet.clashChecked")
                    : t("events.sheet.clashOutside")
                  : clash,
            },
            {
              label: t("events.sheet.feeRow"),
              value:
                kind === "practice"
                  ? t("events.sheet.feeZero")
                  : amount > 0
                    ? money(amount)
                    : t("events.sheet.feeNone"),
              note:
                kind === "practice"
                  ? t("events.sheet.feePractice")
                  : t("events.sheet.feeWorkshop"),
            },
            ...(editing?.status === "published" && registered > 0
              ? [
                  {
                    label: t("events.sheet.membersRow"),
                    value: t("events.sheet.members", { count: registered }),
                    note: moved
                      ? t("events.sheet.membersMoved")
                      : t("events.sheet.membersSame"),
                  },
                ]
              : []),
          ]}
        />
        {error === "" ? null : <Warning>{error}</Warning>}
        {saving.isError ? <Warning>{refusal(saving.error)}</Warning> : null}
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={onClose}>
          {t("events.sheet.cancel")}
        </Button>
        <Button isDisabled={error !== "" || saving.isPending} onPress={save}>
          {editing?.status === "published"
            ? t("events.sheet.saveChanges")
            : t("events.sheet.save")}
        </Button>
      </ProgramSheetFoot>
    </>
  )
}
