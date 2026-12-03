import { useMutation } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type { RosterEntry, SessionDetail } from "@workspace/contracts/schedule"
import { PencilIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel, FieldSet } from "@workspace/ui/components/field"
import { Textarea } from "@workspace/ui/components/textarea"

import {
  attendanceCloseMutation,
  attendanceCorrectMutation,
  attendanceMutation,
} from "@/features/bookings/api/queries"
import { useRefusalText } from "@/lib/refusal"
import { timeEnding } from "@/lib/tr-suffix"

import { clockOf } from "../api/program-format"
import { Who } from "./session-desk-parts"
import { CardFoot, CardNote, Toolbar } from "@/components/desk/card-parts"
import { placedOf, shortOf } from "./session-desk-text"

type Mark = "attended" | "no_show"

const markOf = (entry: RosterEntry): Mark | null =>
  entry.booking.status === "attended" || entry.booking.status === "no_show"
    ? entry.booking.status
    : null

/**
 * "Yoklama": opens by itself at the start or earlier by hand, is marked person by person,
 * and closing it spends the credits. A manager corrects a closed one with a reason (S19).
 */
export function SessionAttendancePanel({
  detail,
  center,
  canManage,
  canCorrect,
  onDone,
}: {
  detail: SessionDetail
  center: Center
  canManage: boolean
  /** Only a center manager corrects a closed attendance (ADR-021). */
  canCorrect: boolean
  onDone: (notice: string) => void
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const { session, attendance } = detail
  const roster = placedOf(detail)
  const started = attendance.startedAt !== null
  const closed = attendance.closedAt !== null
  const [fixing, setFixing] = useState(false)
  const [draft, setDraft] = useState<Record<string, Mark>>({})
  const [why, setWhy] = useState("")
  const [error, setError] = useState("")
  const set = useMutation(attendanceMutation)
  const close = useMutation(attendanceCloseMutation)
  const correct = useMutation(attendanceCorrectMutation)

  const current = (entry: RosterEntry) =>
    fixing ? (draft[entry.booking.id] ?? markOf(entry)) : markOf(entry)
  const attended = roster.filter((e) => current(e) === "attended").length
  const noShow = roster.filter((e) => current(e) === "no_show").length
  const changed = roster.filter(
    (e) =>
      draft[e.booking.id] !== undefined && draft[e.booking.id] !== markOf(e)
  )
  const at = (utc: string) => {
    const time = clockOf(utc, center.timeZone, locale)
    return {
      time,
      at: locale.startsWith("tr") ? timeEnding(time, "locative") : "",
    }
  }

  const note =
    attendance.correction !== null
      ? t("desk.attendance.correctedAt", {
          ...at(attendance.correction.at),
          reason: attendance.correction.reason,
        })
      : closed
        ? attendance.closedBy === "teacher"
          ? t("desk.attendance.closedByTeacher")
          : t("desk.attendance.closedNote")
        : attendance.startedAt !== null
          ? attendance.startedBy === "teacher"
            ? t("desk.attendance.startedByTeacher", at(attendance.startedAt))
            : t("desk.attendance.startedAt", at(attendance.startedAt))
          : t("desk.attendance.waiting")
  const hint = fixing
    ? t("desk.attendance.hintFixing")
    : closed
      ? attendance.correction !== null
        ? t("desk.attendance.hintFixed")
        : t("desk.attendance.hintClosed")
      : t("desk.attendance.hintOpen")

  const press = (entry: RosterEntry, mark: Mark) => {
    setError("")
    if (fixing) {
      setDraft((d) => ({ ...d, [entry.booking.id]: mark }))
      return
    }
    set.mutate(
      { bookingId: entry.booking.id, status: mark },
      {
        onError: (e) => {
          setError(refusal(e))
        },
      }
    )
  }
  const locked = !started || (closed && !fixing)

  return (
    <>
      <Toolbar>
        <CardNote>{note}</CardNote>
        <CardNote className="ms-auto tabular-nums">
          {t("desk.attendance.sum", {
            attended,
            noShow,
            unmarked: roster.length - attended - noShow,
          })}
        </CardNote>
      </Toolbar>
      <ul className="px-5 pb-2">
        {roster.map((entry) => {
          const mark = current(entry)
          return (
            <li
              key={entry.booking.id}
              className="flex items-center justify-between gap-3 border-t py-2"
            >
              <Who name={entry.name} />
              <FieldSet
                aria-label={t("desk.attendance.group", {
                  name: shortOf(entry.name),
                })}
                className="m-0 inline-flex min-w-0 flex-row gap-0.5 rounded-lg border-0 bg-muted p-[3px]"
              >
                {(["attended", "no_show"] as const).map((m) => (
                  <Button
                    key={m}
                    variant="ghost"
                    aria-pressed={mark === m}
                    isDisabled={locked || set.isPending}
                    onPress={() => {
                      press(entry, m)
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
      {fixing ? (
        <div className="grid gap-2 px-5 pb-4">
          <Field className="gap-1">
            <FieldLabel htmlFor="att-why">
              {t("desk.attendance.why")}
            </FieldLabel>
            <Textarea
              id="att-why"
              rows={2}
              placeholder={t("desk.attendance.whyPlaceholder")}
              value={why}
              onChange={(e) => {
                setWhy(e.target.value)
              }}
            />
          </Field>
          <p className="text-xs/normal text-muted-foreground">
            {changed.length > 0
              ? t("desk.attendance.effect", { count: changed.length })
              : t("desk.attendance.noChange")}
          </p>
        </div>
      ) : null}
      {error === "" ? null : (
        <p role="alert" className="px-5 pb-3 text-[0.8125rem] text-destructive">
          {error}
        </p>
      )}
      <CardFoot>
        <CardNote>{hint}</CardNote>
        {canManage ? (
          <span className="flex gap-2">
            {closed && !fixing && canCorrect ? (
              <Button
                variant="outline"
                onPress={() => {
                  setDraft({})
                  setWhy("")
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
                    setFixing(false)
                    setDraft({})
                  }}
                >
                  {t("desk.sheets.cancel")}
                </Button>
                <Button
                  isDisabled={
                    changed.length === 0 ||
                    why.trim() === "" ||
                    correct.isPending
                  }
                  onPress={() => {
                    correct.mutate(
                      {
                        sessionId: session.id,
                        reason: why.trim(),
                        marks: changed.map((e) => ({
                          bookingId: e.booking.id,
                          status: draft[e.booking.id] ?? "attended",
                        })),
                      },
                      {
                        onSuccess: () => {
                          setFixing(false)
                          setDraft({})
                          onDone(t("desk.attendance.correctedDone"))
                        },
                        onError: (e) => {
                          setError(refusal(e))
                        },
                      }
                    )
                  }}
                >
                  {t("desk.attendance.save")}
                </Button>
              </>
            ) : null}
            {closed ? null : (
              <Button
                isDisabled={
                  !started ||
                  attended + noShow !== roster.length ||
                  close.isPending
                }
                onPress={() => {
                  close.mutate(
                    { sessionId: session.id },
                    {
                      onSuccess: () => {
                        onDone(t("desk.attendance.closedDone"))
                      },
                      onError: (e) => {
                        setError(refusal(e))
                      },
                    }
                  )
                }}
              >
                {t("desk.attendance.close")}
              </Button>
            )}
          </span>
        ) : null}
      </CardFoot>
    </>
  )
}
