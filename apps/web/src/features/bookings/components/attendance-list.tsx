import { useMutation } from "@tanstack/react-query"
import type { RosterEntry, Session } from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { initialsOf } from "@workspace/ui/lib/initials"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { useRefusalText } from "@/lib/refusal"

import { attendanceMutation } from "../api/queries"
import { attendees, useAttendanceSummary } from "./attendance"

type Mark = "attended" | "no_show"

/**
 * The attendance of one session (T16). It opens when the session starts. Every
 * mark records who took it ("X aldı", ADR-003); after the session ended a change
 * needs a written reason.
 */
export function AttendanceList({
  session,
  roster,
  now,
}: {
  session: Session
  roster: readonly RosterEntry[]
  now: Date
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const summary = useAttendanceSummary()
  const mark = useMutation(attendanceMutation)
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState<string | null>(null)
  const people = attendees(roster).toSorted((a, b) =>
    a.name.localeCompare(b.name, "tr")
  )
  const started = now.getTime() >= Date.parse(session.startsAt)
  const ended = now.getTime() >= Date.parse(session.endsAt)
  const cancelled = session.status === "cancelled"
  const open = started && !cancelled
  const needsReason = ended && reason.trim() === ""

  const set = (entry: RosterEntry, status: Mark | "booked") => {
    setPending(entry.booking.id)
    mark.mutate(
      {
        bookingId: entry.booking.id,
        status,
        ...(ended ? { reason: reason.trim() } : {}),
      },
      {
        onSettled: () => {
          setPending(null)
        },
      }
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted-foreground">
          {cancelled
            ? t("attendance.cancelled")
            : !started
              ? t("attendance.notOpen")
              : ended
                ? t("attendance.afterEnd")
                : t("attendance.open")}
        </p>
        {people.length > 0 ? (
          <p className="font-medium tabular-nums">{summary(people)}</p>
        ) : null}
      </div>
      {open && ended ? (
        <Field>
          <FieldLabel htmlFor="attendance-reason">
            {t("attendance.reason")}
          </FieldLabel>
          <Textarea
            id="attendance-reason"
            rows={2}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
            }}
            placeholder={t("attendance.reasonExample")}
            aria-describedby="attendance-reason-hint"
          />
          <FieldDescription id="attendance-reason-hint">
            {t("attendance.reasonHint")}
          </FieldDescription>
        </Field>
      ) : null}
      {mark.isError ? <FieldError>{refusal(mark.error)}</FieldError> : null}
      {people.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {t("attendance.nobody")}
        </p>
      ) : (
        <ul
          aria-label={t("attendance.label")}
          className="flex flex-col divide-y"
        >
          {people.map((entry) => {
            const status = entry.booking.status
            const value: Mark | null =
              status === "attended" || status === "no_show" ? status : null
            const busy = pending === entry.booking.id
            return (
              <li
                key={entry.booking.id}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <Avatar aria-hidden>
                  <AvatarFallback>
                    {initialsOf(entry.name, "tr")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{entry.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {entry.attendanceTakenByName === null
                      ? t("attendance.unmarked")
                      : t("attendance.takenBy", {
                          name: entry.attendanceTakenByName,
                        })}
                  </span>
                </div>
                <ToggleGroup
                  aria-label={t("attendance.markFor", { name: entry.name })}
                  variant="outline"
                  size="sm"
                  spacing={0}
                  selectionMode="single"
                  selectedKeys={value === null ? [] : [value]}
                  isDisabled={!open || busy || needsReason}
                  onSelectionChange={(keys) => {
                    const [key] = [...keys]
                    if (key === "attended" || key === "no_show") set(entry, key)
                    else if (value !== null) set(entry, "booked")
                  }}
                >
                  <ToggleGroupItem id="attended">
                    {t("attendance.came")}
                  </ToggleGroupItem>
                  <ToggleGroupItem id="no_show">
                    {t("attendance.missed")}
                  </ToggleGroupItem>
                </ToggleGroup>
              </li>
            )
          })}
        </ul>
      )}
      {open && !ended && people.some((e) => e.booking.status === "booked") ? (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            isDisabled={mark.isPending}
            onPress={() => {
              for (const entry of people) {
                if (entry.booking.status === "booked") set(entry, "attended")
              }
            }}
          >
            {t("attendance.allCame")}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
