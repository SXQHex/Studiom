import {
  platformSettings,
  type PlatformSettings,
} from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { NumberField } from "@workspace/ui/components/number-field"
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"

import { useAppForm } from "@/components/forms/app-form"
import { useSaveSettings } from "../api/settings"

const { trialDays, supportSessionMinutes } = platformSettings.shape

/** The platform's defaults; the owner changes them, the rest of the team reads. */
export function SettingsForm({
  settings,
  canEdit,
}: {
  settings: PlatformSettings
  canEdit: boolean
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const save = useSaveSettings()
  const [saved, setSaved] = useState(false)
  const form = useAppForm({
    defaultValues: {
      trialDays: settings.trialDays,
      supportSessionMinutes: settings.supportSessionMinutes,
      supportEmail: settings.supportEmail,
    },
    validators: {
      onSubmit: platformSettings.pick({
        trialDays: true,
        supportSessionMinutes: true,
        supportEmail: true,
      }),
    },
    listeners: {
      onChange: () => {
        setSaved(false)
      },
    },
    onSubmit: ({ value }) => {
      setSaved(false)
      save.mutate(
        { ...value, supportEmail: value.supportEmail.trim() },
        {
          onSuccess: () => {
            setSaved(true)
          },
        }
      )
    },
  })
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })

  return (
    <Card>
      <form.AppForm>
        <form.Form className="gap-6">
          <CardHeader>
            <CardTitle>{t("settings.defaultsTitle")}</CardTitle>
            <CardDescription>
              {canEdit ? t("settings.defaultsText") : t("settings.ownerOnly")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="settings-trial" id="settings-trial-label">
                  {t("settings.trialDays")}
                </FieldLabel>
                <form.Field name="trialDays">
                  {(field) => (
                    <NumberField
                      id="settings-trial"
                      aria-labelledby="settings-trial-label"
                      isRequired
                      {...(trialDays.minValue == null
                        ? {}
                        : { minValue: trialDays.minValue })}
                      {...(trialDays.maxValue == null
                        ? {}
                        : { maxValue: trialDays.maxValue })}
                      step={1}
                      formatOptions={{
                        useGrouping: false,
                        maximumFractionDigits: 0,
                      }}
                      value={field.state.value}
                      onChange={field.handleChange}
                      isReadOnly={!canEdit}
                      aria-describedby="settings-trial-text"
                      className="max-w-32"
                    />
                  )}
                </form.Field>
                <FieldDescription id="settings-trial-text">
                  {t("settings.trialDaysText")}
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel
                  htmlFor="settings-support"
                  id="settings-support-label"
                >
                  {t("settings.supportSessionMinutes")}
                </FieldLabel>
                <form.Field name="supportSessionMinutes">
                  {(field) => (
                    <NumberField
                      id="settings-support"
                      aria-labelledby="settings-support-label"
                      isRequired
                      {...(supportSessionMinutes.minValue == null
                        ? {}
                        : { minValue: supportSessionMinutes.minValue })}
                      {...(supportSessionMinutes.maxValue == null
                        ? {}
                        : { maxValue: supportSessionMinutes.maxValue })}
                      step={1}
                      formatOptions={{
                        useGrouping: false,
                        maximumFractionDigits: 0,
                      }}
                      value={field.state.value}
                      onChange={field.handleChange}
                      isReadOnly={!canEdit}
                      aria-describedby="settings-support-text"
                      className="max-w-32"
                    />
                  )}
                </form.Field>
                <FieldDescription id="settings-support-text">
                  {t("settings.supportSessionMinutesText")}
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="settings-email">
                  {t("settings.supportEmail")}
                </FieldLabel>
                <form.AppField name="supportEmail">
                  {(field) => (
                    <field.TextInput
                      id="settings-email"
                      type="email"
                      autoComplete="off"
                      required
                      readOnly={!canEdit}
                      aria-describedby="settings-email-text"
                      className="max-w-sm"
                    />
                  )}
                </form.AppField>
                <FieldDescription id="settings-email-text">
                  {t("settings.supportEmailText")}
                </FieldDescription>
              </Field>
              {save.isError ? (
                <FieldError>{t("settings.failed")}</FieldError>
              ) : null}
            </FieldGroup>
          </CardContent>
          <CardFooter className="flex flex-wrap items-center gap-3">
            {canEdit ? (
              <Button type="submit" isPending={save.isPending}>
                {t("settings.save")}
              </Button>
            ) : null}
            <Status className="text-sm text-muted-foreground">
              {saved
                ? t("settings.saved")
                : settings.updatedAt && settings.updatedByName
                  ? t("settings.updated", {
                      name: settings.updatedByName,
                      at: when.format(new Date(settings.updatedAt)),
                    })
                  : null}
            </Status>
          </CardFooter>
        </form.Form>
      </form.AppForm>
    </Card>
  )
}
