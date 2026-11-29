import type {
  Holiday,
  WeekdayHours,
  WorkSchedule,
} from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { FieldError } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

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
  const [week, setWeek] = useState(schedule.week)
  const [holidays, setHolidays] = useState<DraftHoliday[]>(
    schedule.holidays.map((h) => ({ ...h, key: h.id }))
  )
  const [saved, setSaved] = useState(false)
  const [nextKey, setNextKey] = useState(1)
  const problems = problemsOf(week, holidays)
  const invalid =
    problems.badDays.length > 0 || problems.duplicate || problems.incomplete

  const setDay = (weekday: number, change: Partial<WeekdayHours>) => {
    setSaved(false)
    setWeek((days) =>
      days.map((d) => (d.weekday === weekday ? { ...d, ...change } : d))
    )
  }
  const setHoliday = (key: string, change: Partial<DraftHoliday>) => {
    setSaved(false)
    setHolidays((list) =>
      list.map((h) => (h.key === key ? { ...h, ...change } : h))
    )
  }

  return (
    <form
      className="flex flex-col gap-4 md:gap-6"
      onSubmit={(event) => {
        event.preventDefault()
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
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>{t("workSchedule.weekTitle")}</CardTitle>
          <CardDescription>{t("workSchedule.weekText")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col divide-y">
            {week.map((day) => {
              const id = `day-${String(day.weekday)}`
              const wrong = day.open && day.opensAt >= day.closesAt
              return (
                <li
                  key={day.weekday}
                  className="flex flex-wrap items-center gap-3 py-2"
                >
                  <div className="flex w-36 items-center gap-2">
                    <Checkbox
                      id={id}
                      isSelected={day.open}
                      onChange={(on) => {
                        setDay(day.weekday, { open: on })
                      }}
                    />
                    <label htmlFor={id} className="text-sm font-medium">
                      {labels.weekday[day.weekday]}
                    </label>
                  </div>
                  {day.open ? (
                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        aria-label={t("workSchedule.opensAt", {
                          day: labels.weekday[day.weekday] ?? "",
                        })}
                        value={day.opensAt}
                        aria-invalid={wrong}
                        className="w-28 tabular-nums"
                        onChange={(event) => {
                          setDay(day.weekday, { opensAt: event.target.value })
                        }}
                      />
                      <span aria-hidden="true">–</span>
                      <Input
                        type="time"
                        aria-label={t("workSchedule.closesAt", {
                          day: labels.weekday[day.weekday] ?? "",
                        })}
                        value={day.closesAt}
                        aria-invalid={wrong}
                        className="w-28 tabular-nums"
                        onChange={(event) => {
                          setDay(day.weekday, { closesAt: event.target.value })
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
                      <Input
                        type="date"
                        aria-label={t("workSchedule.holidayDate")}
                        value={h.date}
                        className="w-40 tabular-nums"
                        onChange={(event) => {
                          setHoliday(h.key, { date: event.target.value })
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
                    <Checkbox
                      id={`holiday-${h.key}`}
                      isSelected={h.closed}
                      onChange={(on) => {
                        setHoliday(h.key, { closed: on })
                      }}
                    />
                    <label htmlFor={`holiday-${h.key}`} className="text-sm">
                      {t("workSchedule.holidayClosed")}
                    </label>
                  </div>
                  {h.kind === "custom" ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => {
                        setSaved(false)
                        setHolidays((list) =>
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
              setHolidays((list) => [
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
          <Button type="submit" isPending={save.isPending} isDisabled={invalid}>
            {t("workSchedule.save")}
          </Button>
          <output className="text-sm text-muted-foreground">
            {save.isError
              ? refusal(save.error)
              : saved
                ? t("workSchedule.saved")
                : savedLine}
          </output>
        </CardFooter>
      </Card>
    </form>
  )
}
