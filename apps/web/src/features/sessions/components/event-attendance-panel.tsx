import { useStore } from "@tanstack/react-form"
import { useMutation } from "@tanstack/react-query"
import type { EventDetail, EventPlace } from "@workspace/contracts/schedule"
import { PencilIcon, PlayIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel, FieldSet } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { useAppForm } from "@/components/forms/app-form"
import { timeEnding } from "@/lib/tr-suffix"

import {
  closeEventAttendanceMutation,
  correctEventAttendanceMutation,
  markEventAttendanceMutation,
  startEventAttendanceMutation,
} from "../api/events"
import { activeOf, type EventText } from "./event-desk-text"
import { Warning } from "@/components/desk/program-parts"
import { Who } from "./session-desk-parts"
import { CardFoot, CardNote, Toolbar } from "@/components/desk/card-parts"

type Mark = NonNullable<EventPlace["mark"]>

/**
 * "Yoklama" of an event (target `[data-edp=yok]`): it starts on the event's day at the
 * real start time, with a reason when that differs from the plan; everyone is marked,
 * then it closes. A closed one is corrected with a reason.
 */
export function EventAttendancePanel({
  detail,
  text,
  arrived,
  canManage,
  onDone,
  onError,
}: {
  detail: EventDetail
  text: EventText
  /** The event's day has come at the center. */
  arrived: boolean
  canManage: boolean
  onDone: (notice: string) => void
  onError: (error: unknown) => string
}) {
  const { t } = useTranslation("center")
  const { event, attendance } = detail
  const roster = activeOf(detail.places)
  const started = attendance.actualStart !== null
  const closed = attendance.closedAt !== null
  const live = event.status === "published" && canManage
  const [fixing, setFixing] = useState(false)
  const [draft, setDraft] = useState<Record<string, Mark>>({})
  const [error, setError] = useState("")
  const start = useMutation(startEventAttendanceMutation)
  const mark = useMutation(markEventAttendanceMutation)
  const close = useMutation(closeEventAttendanceMutation)
  const correct = useMutation(correctEventAttendanceMutation)

  const form = useAppForm({
    defaultValues: {
      actual: attendance.actualStart ?? text.start,
      reason: attendance.reason ?? "",
    },
    onSubmit: async ({ value }) => {
      setError("")
      const reason = value.reason.trim()
      try {
        if (fixing) {
          await correct.mutateAsync({
            eventId: event.id,
            actualStart:
              value.actual === ""
                ? (attendance.actualStart ?? text.start)
                : value.actual,
            reason,
            marks: roster.flatMap((p) => {
              const next = draft[p.id]
              return next === undefined || next === p.mark
                ? []
                : [{ registrationId: p.id, mark: next }]
            }),
          })
          setFixing(false)
          setDraft({})
          onDone(t("eventDesk.attendance.correctedDone"))
          return
        }
        await start.mutateAsync({
          eventId: event.id,
          actualStart: value.actual,
          reason: reason === "" ? null : reason,
        })
        onDone(t("eventDesk.attendance.startedDone", { time: value.actual }))
      } catch (failure) {
        setError(onError(failure))
      }
    },
  })
  const actual = useStore(form.store, (s) => s.values.actual)
  const reason = useStore(form.store, (s) => s.values.reason)

  const current = (p: EventPlace) => (fixing ? (draft[p.id] ?? p.mark) : p.mark)
  const attended = roster.filter((p) => current(p) === "attended").length
  const noShow = roster.filter((p) => current(p) === "no_show").length
  const unmarked = roster.length - attended - noShow
  const timeLocked = (started && !fixing) || !live || !arrived
  const differs = actual !== "" && actual !== text.start
  const showWhy = differs || attendance.reason !== null || fixing
  const needWhy = differs && reason.trim() === ""
  const marksLocked = !started || (closed && !fixing) || !live
  const warned = roster.find(
    (p) => p.warning !== null && current(p) === "attended"
  )
  const at = (time: string) => ({
    time,
    at: text.locale.startsWith("tr") ? timeEnding(time, "locative") : "",
  })

  const note =
    event.status === "draft"
      ? t("eventDesk.attendance.draft")
      : event.status === "cancelled"
        ? t("eventDesk.attendance.cancelled")
        : !arrived
          ? t("eventDesk.attendance.notYet", { day: text.shortDay })
          : !started
            ? t("eventDesk.attendance.waiting")
            : closed
              ? fixing
                ? t("eventDesk.attendance.fixing")
                : t("eventDesk.attendance.closed")
              : t("desk.attendance.startedAt", at(attendance.actualStart ?? ""))

  const press = (p: EventPlace, next: Mark) => {
    setError("")
    if (fixing) {
      setDraft((d) => ({ ...d, [p.id]: next }))
      return
    }
    mark.mutate(
      { registrationId: p.id, mark: next },
      {
        onError: (failure) => {
          setError(onError(failure))
        },
      }
    )
  }

  return (
    <form.AppForm>
      <form.Form>
        <div className="grid gap-3 border-b px-5 py-4">
          <div className="grid gap-x-4 gap-y-3 min-[40rem]:grid-cols-2">
            <Field className="gap-1">
              <FieldLabel htmlFor="ed-plan">
                {t("eventDesk.attendance.plan")}
              </FieldLabel>
              <Input
                id="ed-plan"
                readOnly
                className="bg-muted text-muted-foreground tabular-nums shadow-none dark:bg-muted"
                value={text.start}
              />
            </Field>
            <Field className="gap-1">
              <FieldLabel id="ed-act-label">
                {t("eventDesk.attendance.actual")}
              </FieldLabel>
              <form.AppField name="actual">
                {(field) => (
                  <field.TimeInput
                    labelledBy="ed-act-label"
                    className="tabular-nums"
                    isDisabled={timeLocked}
                  />
                )}
              </form.AppField>
            </Field>
          </div>
          {showWhy ? (
            <Field className="gap-1">
              <FieldLabel htmlFor="ed-why" className="justify-between">
                {t("eventDesk.why")}
                <span className="text-xs/normal font-normal text-muted-foreground">
                  {t("eventDesk.attendance.whyHint")}
                </span>
              </FieldLabel>
              <form.AppField name="reason">
                {(field) => (
                  <field.TextAreaInput
                    id="ed-why"
                    rows={2}
                    disabled={timeLocked}
                    placeholder={
                      fixing
                        ? t("eventDesk.attendance.fixPlaceholder")
                        : t("eventDesk.attendance.whyPlaceholder")
                    }
                  />
                )}
              </form.AppField>
            </Field>
          ) : null}
        </div>
        <Toolbar>
          <CardNote>{note}</CardNote>
          <CardNote className="ms-auto tabular-nums">
            {started
              ? t("desk.attendance.sum", { attended, noShow, unmarked })
              : ""}
          </CardNote>
        </Toolbar>
        <ul className="px-5 pb-2">
          {roster.map((p) => {
            const value = current(p)
            return (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 border-t py-2"
              >
                <Who name={p.name}>
                  <span className="grid min-w-0 leading-[1.3]">
                    <span>{p.name}</span>
                    {p.warning === null ? null : (
                      <small className="text-xs/[1.3] text-destructive">
                        {t("eventDesk.attendance.warned")}
                      </small>
                    )}
                  </span>
                </Who>
                <FieldSet
                  aria-label={t("desk.attendance.group", { name: p.name })}
                  className="m-0 inline-flex min-w-0 flex-row gap-0.5 rounded-lg border-0 bg-muted p-[3px]"
                >
                  {(["attended", "no_show"] as const).map((m) => (
                    <Button
                      key={m}
                      variant="ghost"
                      aria-pressed={value === m}
                      isDisabled={marksLocked || mark.isPending}
                      onPress={() => {
                        press(p, m)
                      }}
                      className={`h-6.5 rounded-md px-2.5 text-[0.8125rem] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-background aria-pressed:shadow-[0_1px_2px_oklch(0_0_0/8%)] dark:hover:bg-transparent ${
                        m === "attended"
                          ? "aria-pressed:text-success"
                          : "aria-pressed:text-destructive"
                      }`}
                    >
                      {m === "attended"
                        ? t("desk.attendance.attended")
                        : t("desk.attendance.noShow")}
                    </Button>
                  ))}
                </FieldSet>
              </li>
            )
          })}
        </ul>
        {warned === undefined ? null : (
          <p className="mx-5 mb-3 text-xs text-muted-foreground">
            {t("eventDesk.attendance.warning", { name: warned.name })}
          </p>
        )}
        {error === "" ? null : (
          <div className="px-5 pb-3">
            <Warning>{error}</Warning>
          </div>
        )}
        <CardFoot>
          <CardNote>
            {event.kind === "practice"
              ? t("eventDesk.attendance.hintPractice")
              : t("eventDesk.attendance.hintWorkshop")}
          </CardNote>
          {live ? (
            <span className="flex gap-2">
              {closed && !fixing ? (
                <Button
                  variant="outline"
                  onPress={() => {
                    setDraft({})
                    form.setFieldValue("reason", "")
                    setFixing(true)
                  }}
                >
                  <PencilIcon data-icon="inline-start" />
                  {t("desk.attendance.edit")}
                </Button>
              ) : null}
              {fixing ? (
                <>
                  <Button
                    variant="outline"
                    onPress={() => {
                      form.reset()
                      setDraft({})
                      setFixing(false)
                    }}
                  >
                    {t("eventDesk.dismiss")}
                  </Button>
                  <form.SubmitButton isDisabled={reason.trim() === ""}>
                    {t("desk.attendance.save")}
                  </form.SubmitButton>
                </>
              ) : null}
              {started ? null : (
                <form.SubmitButton
                  isDisabled={!arrived || actual === "" || needWhy}
                >
                  <PlayIcon data-icon="inline-start" />
                  {t("eventDesk.attendance.start")}
                </form.SubmitButton>
              )}
              {started && !closed ? (
                <Button
                  isDisabled={
                    unmarked > 0 || roster.length === 0 || close.isPending
                  }
                  onPress={() => {
                    // The panel remounts once the closed attendance arrives,
                    // so the notice follows the promise, not the observer.
                    close.mutateAsync({ eventId: event.id }).then(
                      () => {
                        onDone(t("desk.attendance.closedDone"))
                      },
                      (failure: unknown) => {
                        setError(onError(failure))
                      }
                    )
                  }}
                >
                  {t("desk.attendance.close")}
                </Button>
              ) : null}
            </span>
          ) : null}
        </CardFoot>
      </form.Form>
    </form.AppForm>
  )
}
