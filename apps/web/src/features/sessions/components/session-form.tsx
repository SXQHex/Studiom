import { useMutation, useQuery } from "@tanstack/react-query"
import type { Discipline, Room } from "@workspace/contracts/organization"
import {
  sessionLevel,
  type SessionLevel,
} from "@workspace/contracts/organization"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useAppForm } from "@/components/forms/app-form"
import { NumberText } from "@/components/forms/number-text"
import { DateText, TimeText } from "@/components/forms/date-time-fields"
import { useRefusalText } from "@/lib/refusal"

import {
  sessionCreateForm,
  sessionDraftOf,
  type SessionCreateForm,
} from "../api/forms"
import { disciplinesQuery, roomsQuery, teachersQuery } from "../api/lookups"
import { createSessionsMutation } from "../api/queries"
import { useSessionLabels } from "./labels"

interface Center {
  id: string
  organizationId: string
  timeZone: string
}

/** A room can hold the session: every room, or those with equipment for seats. */
function roomsFor(rooms: readonly Room[], seatSelection: boolean) {
  return rooms.filter(
    (r) => r.status === "active" && (!seatSelection || r.equipment !== null)
  )
}

/** Places a room offers: its equipment when seats are picked, else its capacity. */
function placesOf(room: Room | undefined, seatSelection: boolean) {
  if (!room) return 1
  return seatSelection && room.equipment ? room.equipment.units : room.capacity
}

function numberOf(text: string): number {
  const value = Number(text)
  return Number.isFinite(value) ? value : 0
}

/** One labelled select bound to a form value. */
function Choice<Id extends string>({
  label,
  value,
  options,
  onChange,
  description,
}: {
  label: string
  value: Id | ""
  options: readonly { id: Id; label: string }[]
  onChange: (value: Id) => void
  description?: string
}) {
  return (
    <Select
      className="flex flex-col gap-2"
      value={value === "" ? null : value}
      onChange={(key) => {
        const next = options.find((o) => o.id === key)
        if (next) onChange(next.id)
      }}
    >
      <Label className="text-sm font-medium">{label}</Label>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.id} id={o.id}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
    </Select>
  )
}

function useLevelOptions() {
  const labels = useSessionLabels()
  return sessionLevel.options.map((id: SessionLevel) => ({
    id,
    label: labels.level[id],
  }))
}

/**
 * A new session or weekly series (T19). The discipline fills in its defaults:
 * series enrollment, role balance and seat selection; the form can change them.
 */
export function NewSessionDialog({
  center,
  isOpen,
  onOpenChange,
  initial,
}: {
  center: Center
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  /** Prefilled date and time, for example from a calendar slot. */
  initial?: { date: string; startTime: string; roomId?: string }
}) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const levels = useLevelOptions()
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const disciplines = (
    useQuery(disciplinesQuery(center.organizationId)).data?.items ?? []
  ).filter((d) => d.status === "active")
  const teachers =
    useQuery(teachersQuery(center.organizationId, center.id)).data?.items ?? []
  const create = useMutation(createSessionsMutation)

  const defaults: SessionCreateForm = {
    disciplineId: "",
    roomId: initial?.roomId ?? "",
    instructorId: "",
    date: initial?.date ?? "",
    startTime: initial?.startTime ?? "18:00",
    durationMinutes: 60,
    capacity: 12,
    level: "all",
    enrollment: "session",
    roleBalance: false,
    leaders: 6,
    followers: 6,
    seatSelection: false,
    weeks: 1,
  }
  const form = useAppForm({
    defaultValues: defaults,
    validators: { onSubmit: sessionCreateForm },
    onSubmit: ({ value }) => {
      create.mutate(sessionDraftOf(value, center.id), {
        onSuccess: () => {
          onOpenChange(false)
        },
      })
    },
  })

  /** A discipline brings its options and a room that fits them. */
  const applyDiscipline = (discipline: Discipline) => {
    const { enrollment, roleBalance, seatSelection } = discipline.defaults
    form.setFieldValue("disciplineId", discipline.id)
    form.setFieldValue("enrollment", enrollment)
    form.setFieldValue("roleBalance", roleBalance)
    form.setFieldValue("seatSelection", seatSelection)
    if (enrollment === "series") form.setFieldValue("weeks", 8)
    const fitting = roomsFor(rooms, seatSelection)
    const current = fitting.find((r) => r.id === form.getFieldValue("roomId"))
    const room = current ?? fitting[0]
    if (room) applyRoom(room, seatSelection)
  }
  const applyRoom = (room: Room, seatSelection: boolean) => {
    const places = placesOf(room, seatSelection)
    form.setFieldValue("roomId", room.id)
    form.setFieldValue("capacity", places)
    form.setFieldValue("leaders", Math.ceil(places / 2))
    form.setFieldValue("followers", Math.floor(places / 2))
  }

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      closeLabel={t("shell:close")}
      className="sm:max-w-lg"
    >
      <form.AppForm>
        <form.Form className="gap-6">
          <DialogHeader>
            <DialogTitle>{t("form.newTitle")}</DialogTitle>
            <DialogDescription>{t("form.newText")}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <form.Field name="disciplineId">
              {(field) => (
                <Choice
                  label={t("form.discipline")}
                  value={field.state.value}
                  options={disciplines.map((d) => ({
                    id: d.id,
                    label: d.name,
                  }))}
                  onChange={(id) => {
                    const discipline = disciplines.find((d) => d.id === id)
                    if (discipline) applyDiscipline(discipline)
                  }}
                />
              )}
            </form.Field>
            <form.Subscribe selector={(s) => s.values.seatSelection}>
              {(seatSelection) => (
                <form.Field name="roomId">
                  {(field) => (
                    <Choice
                      label={t("form.room")}
                      value={field.state.value}
                      options={roomsFor(rooms, seatSelection).map((r) => ({
                        id: r.id,
                        label: t("form.roomOption", {
                          name: r.name,
                          count: placesOf(r, seatSelection),
                        }),
                      }))}
                      onChange={(id) => {
                        const room = rooms.find((r) => r.id === id)
                        if (room) applyRoom(room, seatSelection)
                      }}
                      {...(seatSelection
                        ? { description: t("form.seatRooms") }
                        : {})}
                    />
                  )}
                </form.Field>
              )}
            </form.Subscribe>
            <form.Field name="instructorId">
              {(field) => (
                <Choice
                  label={t("form.instructor")}
                  value={field.state.value}
                  options={teachers.map((p) => ({
                    id: p.id,
                    label: `${p.firstName} ${p.lastName}`,
                  }))}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
            <div className="grid grid-cols-2 gap-4">
              <form.Field name="date">
                {(field) => (
                  <Field>
                    <FieldLabel id="new-session-date-label">
                      {t("form.date")}
                    </FieldLabel>
                    <DateText
                      labelledBy="new-session-date-label"
                      isRequired
                      value={field.state.value}
                      onChange={field.handleChange}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="startTime">
                {(field) => (
                  <Field>
                    <FieldLabel id="new-session-time-label">
                      {t("form.time")}
                    </FieldLabel>
                    <TimeText
                      labelledBy="new-session-time-label"
                      isRequired
                      value={field.state.value}
                      onChange={field.handleChange}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="durationMinutes">
                {(field) => (
                  <Field>
                    <FieldLabel
                      htmlFor="new-session-duration"
                      id="new-session-duration-label"
                    >
                      {t("form.duration")}
                    </FieldLabel>
                    <NumberText
                      id="new-session-duration"
                      min={15}
                      max={480}
                      step={5}
                      value={String(field.state.value)}
                      onChange={(next) => field.handleChange(numberOf(next))}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="capacity">
                {(field) => (
                  <Field>
                    <FieldLabel
                      htmlFor="new-session-capacity"
                      id="new-session-capacity-label"
                    >
                      {t("form.capacity")}
                    </FieldLabel>
                    <NumberText
                      id="new-session-capacity"
                      min={1}
                      value={String(field.state.value)}
                      onChange={(next) => field.handleChange(numberOf(next))}
                    />
                  </Field>
                )}
              </form.Field>
            </div>
            <form.Field name="level">
              {(field) => (
                <Choice
                  label={t("form.level")}
                  value={field.state.value}
                  options={levels}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
            <form.Field name="enrollment">
              {(field) => (
                <FieldSet>
                  <FieldLegend variant="label">
                    {t("form.enrollment")}
                  </FieldLegend>
                  <ToggleGroup
                    aria-label={t("form.enrollment")}
                    variant="outline"
                    spacing={0}
                    selectionMode="single"
                    disallowEmptySelection
                    selectedKeys={[field.state.value]}
                    onSelectionChange={(keys) => {
                      const [key] = [...keys]
                      if (key === "series" || key === "session") {
                        field.handleChange(key)
                        if (
                          key === "series" &&
                          form.getFieldValue("weeks") < 2
                        ) {
                          form.setFieldValue("weeks", 8)
                        }
                      }
                    }}
                  >
                    <ToggleGroupItem id="session">
                      {t("form.single")}
                    </ToggleGroupItem>
                    <ToggleGroupItem id="series">
                      {t("form.series")}
                    </ToggleGroupItem>
                  </ToggleGroup>
                </FieldSet>
              )}
            </form.Field>
            <form.Field name="weeks">
              {(field) => (
                <Field>
                  <FieldLabel
                    htmlFor="new-session-weeks"
                    id="new-session-weeks-label"
                  >
                    {t("form.weeks")}
                  </FieldLabel>
                  <NumberText
                    id="new-session-weeks"
                    min={1}
                    max={26}
                    value={String(field.state.value)}
                    onChange={(next) => field.handleChange(numberOf(next))}
                    describedBy="new-session-weeks-hint"
                  />
                  <FieldDescription id="new-session-weeks-hint">
                    {t("form.weeksHint")}
                  </FieldDescription>
                </Field>
              )}
            </form.Field>
            <form.Subscribe selector={(s) => s.values.roleBalance}>
              {(roleBalance) =>
                roleBalance ? (
                  <FieldSet>
                    <FieldLegend variant="label">{t("form.roles")}</FieldLegend>
                    <div className="grid grid-cols-2 gap-4">
                      <form.Field name="leaders">
                        {(field) => (
                          <Field>
                            <FieldLabel
                              htmlFor="new-session-leaders"
                              id="new-session-leaders-label"
                            >
                              {t("form.leaders")}
                            </FieldLabel>
                            <NumberText
                              id="new-session-leaders"
                              min={0}
                              value={String(field.state.value)}
                              onChange={(next) =>
                                field.handleChange(numberOf(next))
                              }
                            />
                            {field.state.meta.errors.length > 0 ? (
                              <FieldError>{t("form.rolesOver")}</FieldError>
                            ) : null}
                          </Field>
                        )}
                      </form.Field>
                      <form.Field name="followers">
                        {(field) => (
                          <Field>
                            <FieldLabel
                              htmlFor="new-session-followers"
                              id="new-session-followers-label"
                            >
                              {t("form.followers")}
                            </FieldLabel>
                            <NumberText
                              id="new-session-followers"
                              min={0}
                              value={String(field.state.value)}
                              onChange={(next) =>
                                field.handleChange(numberOf(next))
                              }
                            />
                          </Field>
                        )}
                      </form.Field>
                    </div>
                    <FieldDescription>{t("form.rolesHint")}</FieldDescription>
                  </FieldSet>
                ) : null
              }
            </form.Subscribe>
            <form.Subscribe selector={(s) => s.values.seatSelection}>
              {(seatSelection) =>
                seatSelection ? (
                  <p className="text-sm text-muted-foreground">
                    {t("form.seatHint")}
                  </p>
                ) : null
              }
            </form.Subscribe>
            <form.Subscribe selector={(s) => s.errors.length > 0}>
              {(invalid) =>
                invalid ? <FieldError>{t("form.incomplete")}</FieldError> : null
              }
            </form.Subscribe>
            {create.isError ? (
              <FieldError>{refusal(create.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <DialogFooter closeLabel={t("form.cancel")}>
            <Button type="submit" isDisabled={create.isPending}>
              {t("form.create")}
            </Button>
          </DialogFooter>
        </form.Form>
      </form.AppForm>
    </Dialog>
  )
}
