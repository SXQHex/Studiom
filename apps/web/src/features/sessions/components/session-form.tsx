import { useForm } from "@tanstack/react-form"
import { useMutation, useQuery } from "@tanstack/react-query"
import type { Discipline, Room } from "@workspace/contracts/organization"
import {
  sessionLevel,
  type SessionLevel,
} from "@workspace/contracts/organization"
import type { EditScope, Session } from "@workspace/contracts/schedule"
import { useState } from "react"
import { Label } from "react-aria-components"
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
import { Input } from "@workspace/ui/components/input"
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

import { useRefusalText } from "@/lib/refusal"

import { localParts } from "../api/center-day"
import {
  sessionCreateForm,
  sessionDraftOf,
  sessionEditChanges,
  sessionEditForm,
  type SessionCreateForm,
  type SessionEditForm,
} from "../api/forms"
import { disciplinesQuery, roomsQuery, teachersQuery } from "../api/lookups"
import { createSessionsMutation, updateSessionsMutation } from "../api/queries"
import { durationOf } from "../api/session-phase"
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
  const form = useForm({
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
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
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
                options={disciplines.map((d) => ({ id: d.id, label: d.name }))}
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
                  <FieldLabel htmlFor="new-session-date">
                    {t("form.date")}
                  </FieldLabel>
                  <Input
                    id="new-session-date"
                    type="date"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="startTime">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="new-session-time">
                    {t("form.time")}
                  </FieldLabel>
                  <Input
                    id="new-session-time"
                    type="time"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="durationMinutes">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="new-session-duration">
                    {t("form.duration")}
                  </FieldLabel>
                  <Input
                    id="new-session-duration"
                    type="number"
                    min={15}
                    max={480}
                    step={5}
                    value={String(field.state.value)}
                    onChange={(e) =>
                      field.handleChange(numberOf(e.target.value))
                    }
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="capacity">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="new-session-capacity">
                    {t("form.capacity")}
                  </FieldLabel>
                  <Input
                    id="new-session-capacity"
                    type="number"
                    min={1}
                    value={String(field.state.value)}
                    onChange={(e) =>
                      field.handleChange(numberOf(e.target.value))
                    }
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
                      if (key === "series" && form.getFieldValue("weeks") < 2) {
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
                <FieldLabel htmlFor="new-session-weeks">
                  {t("form.weeks")}
                </FieldLabel>
                <Input
                  id="new-session-weeks"
                  type="number"
                  min={1}
                  max={26}
                  value={String(field.state.value)}
                  onChange={(e) => field.handleChange(numberOf(e.target.value))}
                  aria-describedby="new-session-weeks-hint"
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
                          <FieldLabel htmlFor="new-session-leaders">
                            {t("form.leaders")}
                          </FieldLabel>
                          <Input
                            id="new-session-leaders"
                            type="number"
                            min={0}
                            value={String(field.state.value)}
                            onChange={(e) =>
                              field.handleChange(numberOf(e.target.value))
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
                          <FieldLabel htmlFor="new-session-followers">
                            {t("form.followers")}
                          </FieldLabel>
                          <Input
                            id="new-session-followers"
                            type="number"
                            min={0}
                            value={String(field.state.value)}
                            onChange={(e) =>
                              field.handleChange(numberOf(e.target.value))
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
      </form>
    </Dialog>
  )
}

/** Scope choice for a series: only this, this and following, or all (ADR-004). */
export function ScopeChoice({
  value,
  onChange,
  idPrefix,
}: {
  value: EditScope
  onChange: (scope: EditScope) => void
  idPrefix: string
}) {
  const { t } = useTranslation("center")
  const labels = useSessionLabels()
  return (
    <FieldSet>
      <FieldLegend variant="label">{t("form.scope")}</FieldLegend>
      <ToggleGroup
        aria-label={t("form.scope")}
        variant="outline"
        spacing={0}
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[value]}
        onSelectionChange={(keys) => {
          const [key] = [...keys]
          if (key === "this" || key === "following" || key === "all") {
            onChange(key)
          }
        }}
      >
        {(["this", "following", "all"] as const).map((scope) => (
          <ToggleGroupItem
            key={scope}
            id={scope}
            data-scope={`${idPrefix}-${scope}`}
          >
            {labels.scope[scope]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  )
}

/**
 * Edits a session's time, room, teacher and places. The accessible way to move a
 * session: the calendar's drag has no keyboard path (ADR-018).
 */
export function EditSessionDialog({
  session,
  center,
  isOpen,
  onOpenChange,
  preset,
}: {
  session: Session
  center: Center
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  /** A calendar drag proposes a new time or room; the dialog confirms it. */
  preset?: Partial<
    Pick<SessionEditForm, "date" | "startTime" | "durationMinutes" | "roomId">
  >
}) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const teachers =
    useQuery(teachersQuery(center.organizationId, center.id)).data?.items ?? []
  const update = useMutation(updateSessionsMutation)
  const [noChange, setNoChange] = useState(false)
  const parts = localParts(session.startsAt, center.timeZone)
  const initial: SessionEditForm = {
    scope: "this",
    date: parts.date,
    startTime: parts.time,
    durationMinutes: durationOf(session),
    roomId: session.roomId,
    instructorId: session.instructorId,
    capacity: session.capacity,
    ...(session.options.roleCapacity === null
      ? {}
      : { roleCapacity: session.options.roleCapacity }),
  }
  const form = useForm({
    defaultValues: { ...initial, ...preset },
    validators: { onSubmit: sessionEditForm },
    onSubmit: ({ value }) => {
      const changes = sessionEditChanges(initial, value)
      if (changes === null) {
        setNoChange(true)
        return
      }
      update.mutate(
        { sessionId: session.id, scope: value.scope, changes },
        {
          onSuccess: () => {
            onOpenChange(false)
          },
        }
      )
    },
  })
  const seatSelection = session.options.seatSelection

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      closeLabel={t("shell:close")}
      className="sm:max-w-lg"
    >
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          setNoChange(false)
          void form.handleSubmit()
        }}
      >
        <DialogHeader>
          <DialogTitle>{t("form.editTitle")}</DialogTitle>
          <DialogDescription>{t("form.editText")}</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          {session.seriesId === null ? null : (
            <form.Field name="scope">
              {(field) => (
                <ScopeChoice
                  idPrefix="edit"
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
          )}
          <div className="grid grid-cols-2 gap-4">
            <form.Field name="date">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="edit-session-date">
                    {t("form.date")}
                  </FieldLabel>
                  <Input
                    id="edit-session-date"
                    type="date"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="startTime">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="edit-session-time">
                    {t("form.time")}
                  </FieldLabel>
                  <Input
                    id="edit-session-time"
                    type="time"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="durationMinutes">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="edit-session-duration">
                    {t("form.duration")}
                  </FieldLabel>
                  <Input
                    id="edit-session-duration"
                    type="number"
                    min={15}
                    max={480}
                    step={5}
                    value={String(field.state.value)}
                    onChange={(e) =>
                      field.handleChange(numberOf(e.target.value))
                    }
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="capacity">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="edit-session-capacity">
                    {t("form.capacity")}
                  </FieldLabel>
                  <Input
                    id="edit-session-capacity"
                    type="number"
                    min={1}
                    value={String(field.state.value)}
                    onChange={(e) =>
                      field.handleChange(numberOf(e.target.value))
                    }
                  />
                </Field>
              )}
            </form.Field>
          </div>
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
                onChange={field.handleChange}
              />
            )}
          </form.Field>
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
          {session.options.roleCapacity === null ? null : (
            <form.Field name="roleCapacity">
              {(field) => {
                const quota = field.state.value ?? { leader: 0, follower: 0 }
                return (
                  <FieldSet>
                    <FieldLegend variant="label">{t("form.roles")}</FieldLegend>
                    <div className="grid grid-cols-2 gap-4">
                      <Field>
                        <FieldLabel htmlFor="edit-session-leaders">
                          {t("form.leaders")}
                        </FieldLabel>
                        <Input
                          id="edit-session-leaders"
                          type="number"
                          min={0}
                          value={String(quota.leader)}
                          onChange={(e) =>
                            field.handleChange({
                              ...quota,
                              leader: numberOf(e.target.value),
                            })
                          }
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="edit-session-followers">
                          {t("form.followers")}
                        </FieldLabel>
                        <Input
                          id="edit-session-followers"
                          type="number"
                          min={0}
                          value={String(quota.follower)}
                          onChange={(e) =>
                            field.handleChange({
                              ...quota,
                              follower: numberOf(e.target.value),
                            })
                          }
                        />
                      </Field>
                    </div>
                  </FieldSet>
                )
              }}
            </form.Field>
          )}
          {noChange ? <FieldError>{t("form.noChange")}</FieldError> : null}
          <form.Subscribe selector={(s) => s.errors.length > 0}>
            {(invalid) =>
              invalid ? <FieldError>{t("form.incomplete")}</FieldError> : null
            }
          </form.Subscribe>
          {update.isError ? (
            <FieldError>{refusal(update.error)}</FieldError>
          ) : null}
        </FieldGroup>
        <DialogFooter closeLabel={t("form.cancel")}>
          <Button type="submit" isDisabled={update.isPending}>
            {t("form.save")}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}
