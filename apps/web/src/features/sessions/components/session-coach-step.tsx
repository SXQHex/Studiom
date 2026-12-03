import { useMutation } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"

import { SelectBox, SelectBoxOption } from "@/components/forms/select-box"
import { useRefusalText } from "@/lib/refusal"

import { shortName } from "../api/lookups"
import { clockOf, dayLabel } from "../api/program-format"
import { updateSessionsMutation } from "../api/queries"
import { teachesClass, teachingIssue } from "../api/teaching"
import { OptionCards, SwitchRow } from "@/components/desk/program-options"
import { Effects, Warning } from "@/components/desk/program-parts"
import {
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "@/components/desk/program-sheet"
import { followingOf, type SessionSheetContext } from "./session-sheet-context"
import { useTeachingText } from "./use-teaching-text"

type Scope = "this" | "following"

const reasons = ["ill", "leave", "availability", "handover", "other"] as const

/** "Eğitmeni değiştir" (target `#oc-p-coach`): another active teacher, with a reason. */
export function SessionCoachStep({
  context,
}: {
  context: SessionSheetContext
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const { session, title, nearby, names, teachers, schedules, center, locale } =
    context
  const teachingText = useTeachingText()
  const classTitle = names.title(session)
  const tz = center.timeZone
  const lab = (utc: string) => dayLabel(utc, tz, locale)
  const others = teachers.filter((p) => p.id !== session.instructorId)
  const [teacherId, setTeacherId] = useState(others[0]?.id ?? "")
  const [why, setWhy] = useState("")
  const [scope, setScope] = useState<Scope>("this")
  const [notify, setNotify] = useState(true)
  const update = useMutation(updateSessionsMutation)

  const teacher = others.find((p) => p.id === teacherId)
  const reach = scope === "this" ? [session] : followingOf(context)
  let error = ""
  if (!teacher) error = t("program.coach.noOther")
  else if (!teachesClass(schedules, teacher.id, classTitle))
    error = t("program.teaching.notTeaching", { name: teacher.firstName })
  else {
    const skip = new Set(reach.map((s) => s.id))
    const schedule = schedules.find((x) => x.personId === teacher.id)
    for (const target of reach.slice(0, 12)) {
      // Availability and leave first, then the teacher's own sessions (target `coEff`).
      const issue = teachingIssue(schedule, target.startsAt, target.endsAt, tz)
      if (issue) {
        error = `${lab(target.startsAt)}: ${teachingText(teacher.firstName, issue)}`
        break
      }
      const other = nearby.find(
        (o) =>
          !skip.has(o.id) &&
          o.status === "scheduled" &&
          (o.instructorId === teacher.id ||
            o.assistantIds.includes(teacher.id)) &&
          o.startsAt < target.endsAt &&
          target.startsAt < o.endsAt
      )
      if (other) {
        error = t("program.coach.busy", {
          day: lab(target.startsAt),
          time: clockOf(
            other.startsAt > target.startsAt ? other.startsAt : target.startsAt,
            tz,
            locale
          ),
          name: teacher.firstName,
          title: names.title(other),
        })
        break
      }
    }
  }
  const newShort = teacher
    ? shortName(teacher.firstName, teacher.lastName)
    : "-"
  const rows = [
    {
      label: t("program.coach.teacher"),
      value: `${names.teacherShort(session.instructorId)} → ${newShort}`,
      note:
        scope === "this"
          ? t("program.coach.forOne", { day: lab(session.startsAt) })
          : t("program.coach.forSome", { count: reach.length }),
    },
    {
      label: t("program.coach.availability"),
      value: error === "" ? t("program.coach.ok") : t("program.coach.problem"),
      note:
        error === "" ? t("program.coach.okNote") : t("program.coach.fixNote"),
    },
    {
      label: t("program.coach.program"),
      value: t("program.coach.same"),
      note: t("program.coach.sameNote", { count: session.booked }),
    },
    {
      label: t("program.notifyRow"),
      value: notify
        ? t("program.email", { count: session.booked })
        : t("program.noSend"),
      note: notify ? t("program.coach.notifyNote") : t("program.coach.seeSelf"),
    },
  ]

  const save = () => {
    if (!teacher) return
    update.mutate(
      { sessionId: session.id, scope, changes: { instructorId: teacher.id } },
      {
        onSuccess: () => {
          context.done(
            t("program.coach.done", { name: newShort }) +
              (scope === "this"
                ? t("program.coach.doneOne", { day: lab(session.startsAt) })
                : t("program.coach.doneSome")) +
              (notify ? t("program.notified") : "")
          )
        },
      }
    )
  }

  return (
    <>
      <ProgramSheetHead
        title={t("program.steps.coach")}
        description={`${title} · ${lab(session.startsAt)}, ${clockOf(session.startsAt, tz, locale)} - ${clockOf(session.endsAt, tz, locale)} · ${names.room(session)}`}
      />
      <ProgramSheetBody>
        <Field className="gap-1">
          <FieldLabel htmlFor="oc-co" id="oc-co-label">
            {t("program.coach.new")}
          </FieldLabel>
          <SelectBox
            id="oc-co"
            value={teacherId}
            describedBy="oc-co-h"
            onChange={(value) => {
              setTeacherId(value)
            }}
          >
            {others.map((p) => {
              const name = `${p.firstName} ${p.lastName}`
              return (
                <SelectBoxOption key={p.id} value={p.id}>
                  {teachesClass(schedules, p.id, classTitle)
                    ? name
                    : t("program.teaching.option", { name })}
                </SelectBoxOption>
              )
            })}
          </SelectBox>
          <FieldDescription id="oc-co-h" className="text-xs">
            {t("program.coach.now", {
              name: names.teacher(session.instructorId),
            })}
          </FieldDescription>
        </Field>
        <Field className="gap-1">
          <FieldLabel
            htmlFor="oc-cw"
            id="oc-cw-label"
            className="justify-between"
          >
            {t("program.cancel.why")}
            <span className="text-xs font-normal text-muted-foreground">
              {t("program.required")}
            </span>
          </FieldLabel>
          <SelectBox
            id="oc-cw"
            value={why}
            onChange={(value) => {
              setWhy(value)
            }}
          >
            <SelectBoxOption value="">
              {t("program.pickReason")}
            </SelectBoxOption>
            {reasons.map((r) => (
              <SelectBoxOption key={r} value={r}>
                {t(`program.coach.reasons.${r}`)}
              </SelectBoxOption>
            ))}
          </SelectBox>
        </Field>
        {session.seriesId === null ? null : (
          <OptionCards
            legend={t("program.scope")}
            value={scope}
            onChange={setScope}
            options={[
              {
                id: "this",
                title: t("program.edit.one"),
                hint: t("program.coach.oneHint"),
              },
              {
                id: "following",
                title: t("program.edit.following"),
                hint: t("program.coach.followingHint"),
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
          description={t("program.coach.notifyHint")}
          isSelected={notify}
          onChange={setNotify}
        />
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={context.back}>
          {t("program.back")}
        </Button>
        <Button
          isDisabled={error !== "" || why === "" || update.isPending}
          onPress={save}
        >
          {t("program.steps.coach")}
        </Button>
      </ProgramSheetFoot>
    </>
  )
}
