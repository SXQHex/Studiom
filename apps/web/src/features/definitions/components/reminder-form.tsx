import type { ReminderSettings } from "@workspace/contracts/organization-admin"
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { useSaveReminders } from "../api/queries"
import { CheckboxRow, OptionSelect } from "./fields"
import { useRefusal } from "./labels"

type Draft = Omit<ReminderSettings, "updatedAt" | "updatedByName">

/** Why the draft cannot be saved, or null. */
function problemOf(draft: Draft): "channel" | "quiet" | null {
  const anyOn =
    draft.sessionReminder.enabled ||
    draft.creditsLow.enabled ||
    draft.packageExpiring.enabled ||
    draft.debtReminder.enabled
  if (anyOn && !draft.channels.email && !draft.channels.inApp) return "channel"
  if (
    draft.quietHours.enabled &&
    draft.quietHours.start === draft.quietHours.end
  )
    return "quiet"
  return null
}

/** Member reminders: what goes out, through which channel, and when not. */
export function ReminderForm({
  settings,
  inPlan,
  savedLine,
}: {
  settings: ReminderSettings
  /** Without the plan's `reminders` feature the card is read-only. */
  inPlan: boolean
  savedLine: string | null
}) {
  const { t } = useTranslation("organization")
  const refusal = useRefusal()
  const save = useSaveReminders()
  const { updatedAt: _at, updatedByName: _by, ...initial } = settings
  const [draft, setDraft] = useState<Draft>(initial)
  const [saved, setSaved] = useState(false)
  const problem = problemOf(draft)
  const off = !inPlan
  const change = (next: Draft) => {
    setSaved(false)
    setDraft(next)
  }
  const { start, end } = draft.quietHours
  const quietLine = !draft.quietHours.enabled
    ? t("reminders.quietOff")
    : start < end
      ? t("reminders.quietSameDay", { start, end })
      : t("reminders.quietOvernight", { start, end })

  return (
    <Card>
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          if (problem || off) return
          save.mutate(draft, {
            onSuccess: () => {
              setSaved(true)
            },
          })
        }}
      >
        <CardHeader>
          <CardTitle>{t("reminders.title")}</CardTitle>
          <CardDescription>
            {inPlan ? t("reminders.text") : t("reminders.outOfPlan")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <div className="grid gap-6 @3xl/main:grid-cols-2">
              <div className="flex flex-col gap-3">
                <CheckboxRow
                  id="reminder-session"
                  label={t("reminders.session")}
                  description={t("reminders.sessionText")}
                  isSelected={draft.sessionReminder.enabled}
                  isDisabled={off}
                  onChange={(enabled) => {
                    change({
                      ...draft,
                      sessionReminder: { ...draft.sessionReminder, enabled },
                    })
                  }}
                />
                <OptionSelect
                  label={t("reminders.hoursBefore")}
                  value={String(draft.sessionReminder.hoursBefore)}
                  isDisabled={off || !draft.sessionReminder.enabled}
                  options={["1", "2", "3", "6", "12", "24"].map((h) => ({
                    id: h,
                    label: t("reminders.hours", { count: Number(h) }),
                  }))}
                  onChange={(h) => {
                    change({
                      ...draft,
                      sessionReminder: {
                        ...draft.sessionReminder,
                        hoursBefore: Number(h),
                      },
                    })
                  }}
                />
              </div>
              <div className="flex flex-col gap-3">
                <CheckboxRow
                  id="reminder-credits"
                  label={t("reminders.credits")}
                  description={t("reminders.creditsText")}
                  isSelected={draft.creditsLow.enabled}
                  isDisabled={off}
                  onChange={(enabled) => {
                    change({
                      ...draft,
                      creditsLow: { ...draft.creditsLow, enabled },
                    })
                  }}
                />
                <OptionSelect
                  label={t("reminders.threshold")}
                  value={String(draft.creditsLow.threshold)}
                  isDisabled={off || !draft.creditsLow.enabled}
                  options={["1", "2", "3"].map((n) => ({
                    id: n,
                    label: t("reminders.creditsLeft", { count: Number(n) }),
                  }))}
                  onChange={(n) => {
                    change({
                      ...draft,
                      creditsLow: { ...draft.creditsLow, threshold: Number(n) },
                    })
                  }}
                />
              </div>
              <div className="flex flex-col gap-3">
                <CheckboxRow
                  id="reminder-expiry"
                  label={t("reminders.expiry")}
                  description={t("reminders.expiryText")}
                  isSelected={draft.packageExpiring.enabled}
                  isDisabled={off}
                  onChange={(enabled) => {
                    change({
                      ...draft,
                      packageExpiring: { ...draft.packageExpiring, enabled },
                    })
                  }}
                />
                <OptionSelect
                  label={t("reminders.daysBefore")}
                  value={String(draft.packageExpiring.daysBefore)}
                  isDisabled={off || !draft.packageExpiring.enabled}
                  options={["3", "5", "7"].map((n) => ({
                    id: n,
                    label: t("reminders.days", { count: Number(n) }),
                  }))}
                  onChange={(n) => {
                    change({
                      ...draft,
                      packageExpiring: {
                        ...draft.packageExpiring,
                        daysBefore: Number(n),
                      },
                    })
                  }}
                />
              </div>
              <CheckboxRow
                id="reminder-debt"
                label={t("reminders.debt")}
                description={t("reminders.debtText")}
                isSelected={draft.debtReminder.enabled}
                isDisabled={off}
                onChange={(enabled) => {
                  change({ ...draft, debtReminder: { enabled } })
                }}
              />
            </div>
            <FieldSet>
              <FieldLegend variant="label">
                {t("reminders.channels")}
              </FieldLegend>
              <div className="flex flex-wrap gap-6">
                <CheckboxRow
                  id="reminder-email"
                  label={t("reminders.email")}
                  isSelected={draft.channels.email}
                  isDisabled={off}
                  onChange={(email) => {
                    change({ ...draft, channels: { ...draft.channels, email } })
                  }}
                />
                <CheckboxRow
                  id="reminder-app"
                  label={t("reminders.inApp")}
                  isSelected={draft.channels.inApp}
                  isDisabled={off}
                  onChange={(inApp) => {
                    change({ ...draft, channels: { ...draft.channels, inApp } })
                  }}
                />
              </div>
            </FieldSet>
            <FieldSet>
              <FieldLegend variant="label">{t("reminders.quiet")}</FieldLegend>
              <CheckboxRow
                id="reminder-quiet"
                label={t("reminders.quietOn")}
                description={t("reminders.quietText")}
                isSelected={draft.quietHours.enabled}
                isDisabled={off}
                onChange={(enabled) => {
                  change({
                    ...draft,
                    quietHours: { ...draft.quietHours, enabled },
                  })
                }}
              />
              {draft.quietHours.enabled ? (
                <div className="flex flex-wrap gap-4">
                  <Field className="w-32">
                    <FieldLabel htmlFor="quiet-start">
                      {t("reminders.quietStart")}
                    </FieldLabel>
                    <Input
                      id="quiet-start"
                      type="time"
                      value={start}
                      readOnly={off}
                      className="tabular-nums"
                      onChange={(event) => {
                        change({
                          ...draft,
                          quietHours: {
                            ...draft.quietHours,
                            start: event.target.value,
                          },
                        })
                      }}
                    />
                  </Field>
                  <Field className="w-32">
                    <FieldLabel htmlFor="quiet-end">
                      {t("reminders.quietEnd")}
                    </FieldLabel>
                    <Input
                      id="quiet-end"
                      type="time"
                      value={end}
                      readOnly={off}
                      className="tabular-nums"
                      onChange={(event) => {
                        change({
                          ...draft,
                          quietHours: {
                            ...draft.quietHours,
                            end: event.target.value,
                          },
                        })
                      }}
                    />
                  </Field>
                </div>
              ) : null}
              <p className="text-sm text-muted-foreground">{quietLine}</p>
              <p className="text-sm text-muted-foreground">
                {t("reminders.mandatory")}
              </p>
            </FieldSet>
            {problem === "channel" ? (
              <FieldError>{t("reminders.needChannel")}</FieldError>
            ) : problem === "quiet" ? (
              <FieldError>{t("reminders.quietSame")}</FieldError>
            ) : null}
          </FieldGroup>
        </CardContent>
        {inPlan ? (
          <CardFooter className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              isPending={save.isPending}
              isDisabled={problem !== null}
            >
              {t("reminders.save")}
            </Button>
            <output className="text-sm text-muted-foreground">
              {save.isError
                ? refusal(save.error)
                : saved
                  ? t("reminders.saved")
                  : savedLine}
            </output>
          </CardFooter>
        ) : null}
      </form>
    </Card>
  )
}
