import { useMutation, useQuery } from "@tanstack/react-query"
import type { PackageTemplate } from "@workspace/contracts/commerce"
import type { Center } from "@workspace/contracts/organization"
import type { EventListItem } from "@workspace/contracts/schedule"
import { CheckIcon } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Checkbox, CheckboxGroup, Label } from "react-aria-components"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"

import { documentsQuery } from "@/features/definitions/api/queries"
import { packageTemplatesQuery } from "@/features/packages/api/queries"
import { formatMoney } from "@/lib/intl"
import { useRefusalText } from "@/lib/refusal"

import { createEventMutation } from "../api/events"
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
    <FieldLabel htmlFor={id} className="justify-between">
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
      <fieldset
        aria-label={label}
        className="flex gap-0.5 rounded-lg bg-muted p-[3px]"
      >
        {children}
      </fieldset>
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
        <Checkbox
          key={o.id}
          value={o.id}
          className="group/check relative flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 outline-none data-[selected]:border-foreground"
        >
          {({ isSelected }) => (
            <>
              <span
                aria-hidden
                className="mt-0.5 grid size-4 shrink-0 place-content-center rounded-[4px] border border-input shadow-xs group-data-[focus-visible]/check:ring-3 group-data-[focus-visible]/check:ring-ring/50 group-data-[selected]/check:border-primary group-data-[selected]/check:bg-primary group-data-[selected]/check:text-primary-foreground"
              >
                {isSelected ? <CheckIcon className="size-3.5" /> : null}
              </span>
              <b className="font-medium">{o.title}</b>
            </>
          )}
        </Checkbox>
      ))}
    </CheckboxGroup>
  )
}

/**
 * "Etkinlik ekle": a workshop or a practice night, saved as a draft once its room,
 * places, fee and teachers hold (target `#ev-sheet`).
 */
export function EventAddSheet({
  center,
  organizationId,
  events,
  now,
  onClose,
  onDone,
}: {
  center: Center
  organizationId: string
  events: readonly EventListItem[]
  now: Date
  onClose: () => void
  onDone: (notice: string) => void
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
  const nameRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState("")
  const [kind, setKind] = useState<"workshop" | "practice">("workshop")
  const [date, setDate] = useState(() => dayAt(now, tz, 24))
  const [start, setStart] = useState("14:00")
  const [end, setEnd] = useState("17:00")
  const [inside, setInside] = useState(true)
  const [pickedRoom, setPickedRoom] = useState("")
  const [capacity, setCapacity] = useState("16")
  const [unlimited, setUnlimited] = useState(false)
  const [fee, setFee] = useState("450")
  const [templateIds, setTemplateIds] = useState<string[]>([])
  const [documentId, setDocumentId] = useState("")
  const [instructorIds, setInstructorIds] = useState<string[]>([])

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
    create.mutate(
      {
        centerId: center.id,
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
        documentId:
          kind === "workshop" && documentId !== "" ? documentId : null,
      },
      {
        onSuccess: () => {
          onDone(t("events.done"))
        },
      }
    )
  }

  return (
    <>
      <ProgramSheetHead
        title={t("events.sheet.title")}
        description={t("events.sheet.sub")}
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
            <Input
              id="ev-d"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
              }}
            />
          </Field>
          <Field className="gap-1">
            <Labelled id="ev-s" label={t("events.sheet.start")} />
            <Input
              id="ev-s"
              type="time"
              className="tabular-nums"
              value={start}
              onChange={(e) => {
                setStart(e.target.value)
              }}
            />
          </Field>
          <Field className="gap-1">
            <Labelled id="ev-e" label={t("events.sheet.end")} />
            <Input
              id="ev-e"
              type="time"
              className="tabular-nums"
              value={end}
              onChange={(e) => {
                setEnd(e.target.value)
              }}
            />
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
              <NativeSelect
                id="ev-room"
                className="w-full"
                value={room?.id ?? ""}
                onChange={(e) => {
                  setPickedRoom(e.target.value)
                }}
              >
                {rooms.map((r) => (
                  <NativeSelectOption key={r.id} value={r.id}>
                    {r.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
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
            <NativeSelect
              id="ev-doc"
              className="w-full"
              value={documentId}
              onChange={(e) => {
                setDocumentId(e.target.value)
              }}
            >
              <NativeSelectOption value="">
                {t("events.sheet.noDocument")}
              </NativeSelectOption>
              {documents
                .filter((d) => d.requiresAcceptance)
                .map((d) => (
                  <NativeSelectOption key={d.id} value={d.id}>
                    {d.title}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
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
          ]}
        />
        {error === "" ? null : <Warning>{error}</Warning>}
        {create.isError ? <Warning>{refusal(create.error)}</Warning> : null}
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={onClose}>
          {t("events.sheet.cancel")}
        </Button>
        <Button isDisabled={error !== "" || create.isPending} onPress={save}>
          {t("events.sheet.save")}
        </Button>
      </ProgramSheetFoot>
    </>
  )
}
