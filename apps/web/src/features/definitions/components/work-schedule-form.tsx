import { useStore } from "@tanstack/react-form"
import type {
  Holiday,
  WeekdayHours,
  WorkSchedule,
} from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { CheckboxRow } from "@workspace/ui/components/checkbox"
import { FieldError } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { useAppForm } from "@/components/forms/app-form"
import { DateText, TimeText } from "@/components/forms/date-time-fields"
import { useSaveWorkSchedule } from "../api/queries"
import { useDefinitionLabels, useRefusal } from "./labels"

type DraftHoliday = Omit<Holiday, "id"> & { id?: string; key: string }

/** Problems of the draft, in the order the form shows them. */
function problemsOf(week: WeekdayHours[], holidays: DraftHoliday[]) {
  const badDays = week.filter((d) => d.open && d.opensAt >= d.closesAt)
  const dates = holidays.map((h) => h.date)
  const duplicate = dates.some((d, i) => dates.indexOf(d) !== i)
  const incomplete = holidays.some((h) => !h.date || h.name.trim().length < 2)
  return { badDays, duplicate, incomplete }
}

/** The organization's default week and the days every center closes. */
export function WorkScheduleForm({
  schedule,
  formatDate,
  savedLine,
}: {
  schedule: WorkSchedule
  formatDate: (date: string) => string
  savedLine: string | null
}) {
  const { t } = useTranslation("organization")
  const labels = useDefinitionLabels()
  const refusal = useRefusal()
  const save = useSaveWorkSchedule()
  const form = useAppForm({
    defaultValues: {
      week: schedule.week,
      holidays: schedule.holidays.map((h): DraftHoliday => ({
        ...h,
        key: h.id,
      })),
    },
    onSubmit: () => {
      if (invalid) return
      save.mutate(
        {
          organizationId: schedule.organizationId,
          week,
          holidays: holidays.map(({ key: _key, ...h }) => h),
        },
        {
          onSuccess: () => {
            setSaved(true)
          },
        }
      )
    },
  })
  const week = useStore(form.store, (state) => state.values.week)
  const holidays = useStore(form.store, (state) => state.values.holidays)
  const [saved, setSaved] = useState(false)
  const [nextKey, setNextKey] = useState(1)
  const problems = problemsOf(week, holidays)
  const invalid =
    problems.badDays.length > 0 || problems.duplicate || problems.incomplete

  const setDay = (weekday: number, change: Partial<WeekdayHours>) => {
    setSaved(false)
    form.setFieldValue("week", (days) =>
      days.map((d) => (d.weekday === weekday ? { ...d, ...change } : d))
    )
  }
  const setHoliday = (key: string, change: Partial<DraftHoliday>) => {
    setSaved(false)
    form.setFieldValue("holidays", (list) =>
      list.map((h) => (h.key === key ? { ...h, ...change } : h))
    )
  }

  return (
    <form.AppForm>
      <form.Form className="gap-4 md:gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("workSchedule.weekTitle")}</CardTitle>
            <CardDescription>{t("workSchedule.weekText")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y">
              {week.map((day) => {
                const wrong = day.open && day.opensAt >= day.closesAt
                return (
                  <li
                    key={day.weekday}
                    className="flex flex-wrap items-center gap-3 py-2"
                  >
                    <div className="flex w-36 items-center gap-2">
                      <CheckboxRow
                        isSelected={day.open}
                        onChange={(on) => {
                          setDay(day.weekday, { open: on })
                        }}
                        className="items-center font-medium"
                      >
                        {labels.weekday[day.weekday]}
                      </CheckboxRow>
                    </div>
                    {day.open ? (
                      <div className="flex items-center gap-2">
                        <TimeText
                          label={t("workSchedule.opensAt", {
                            day: labels.weekday[day.weekday] ?? "",
                          })}
                          value={day.opensAt}
                          isInvalid={wrong}
                          className="w-28"
                          onChange={(next) => {
                            setDay(day.weekday, { opensAt: next })
                          }}
                        />
                        <span aria-hidden="true">–</span>
                        <TimeText
                          label={t("workSchedule.closesAt", {
                            day: labels.weekday[day.weekday] ?? "",
                          })}
                          value={day.closesAt}
                          isInvalid={wrong}
                          className="w-28"
                          onChange={(next) => {
                            setDay(day.weekday, { closesAt: next })
                          }}
                        />
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        {t("workSchedule.closed")}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            {problems.badDays.length > 0 ? (
              <FieldError>{t("workSchedule.badHours")}</FieldError>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("workSchedule.holidaysTitle")}</CardTitle>
            <CardDescription>{t("workSchedule.holidaysText")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {holidays.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("workSchedule.noHolidays")}
              </p>
            ) : (
              <ul className="flex flex-col divide-y">
                {holidays.map((h) => (
                  <li
                    key={h.key}
                    className="flex flex-wrap items-center gap-3 py-2"
                  >
                    {h.kind === "official" ? (
                      <div className="flex min-w-48 flex-1 flex-col">
                        <span className="text-sm font-medium">{h.name}</span>
                        <span className="text-sm text-muted-foreground tabular-nums">
                          {formatDate(h.date)}
                        </span>
                      </div>
                    ) : (
                      <div className="flex min-w-48 flex-1 flex-wrap gap-2">
                        <DateText
                          label={t("workSchedule.holidayDate")}
                          value={h.date}
                          className="w-40"
                          onChange={(next) => {
                            setHoliday(h.key, { date: next })
                          }}
                        />
                        <Input
                          aria-label={t("workSchedule.holidayName")}
                          value={h.name}
                          className="min-w-40 flex-1"
                          onChange={(event) => {
                            setHoliday(h.key, { name: event.target.value })
                          }}
                        />
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <CheckboxRow
                        isSelected={h.closed}
                        onChange={(on) => {
                          setHoliday(h.key, { closed: on })
                        }}
                        className="items-center"
                      >
                        {t("workSchedule.holidayClosed")}
                      </CheckboxRow>
                    </div>
                    {h.kind === "custom" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onPress={() => {
                          setSaved(false)
                          form.setFieldValue("holidays", (list) =>
                            list.filter((x) => x.key !== h.key)
                          )
                        }}
                      >
                        {t("workSchedule.removeHoliday")}
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {problems.duplicate ? (
              <FieldError>{t("workSchedule.duplicateDate")}</FieldError>
            ) : null}
            {problems.incomplete ? (
              <FieldError>{t("workSchedule.incompleteHoliday")}</FieldError>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onPress={() => {
                setSaved(false)
                form.setFieldValue("holidays", (list) => [
                  ...list,
                  {
                    key: `new-${String(nextKey)}`,
                    date: "",
                    name: "",
                    kind: "custom",
                    closed: true,
                  },
                ])
                setNextKey((n) => n + 1)
              }}
            >
              {t("workSchedule.addHoliday")}
            </Button>
          </CardContent>
          <CardFooter className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              isPending={save.isPending}
              isDisabled={invalid}
            >
              {t("workSchedule.save")}
            </Button>
            <Status className="text-sm text-muted-foreground">
              {save.isError
                ? refusal(save.error)
                : saved
                  ? t("workSchedule.saved")
                  : savedLine}
            </Status>
          </CardFooter>
        </Card>
      </form.Form>
    </form.AppForm>
  )
}
