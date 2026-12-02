import { useStore } from "@tanstack/react-form"
import {
  securitySettingsSave,
  type SecuritySettings,
} from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { z } from "zod"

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
import {
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useAppForm } from "@/components/forms/app-form"
import { useSaveSecurity } from "../api/admin"
import { CheckboxRow, OptionSelect } from "./fields"
import { useOrganizationLabels, useRefusal } from "./labels"

type Draft = Omit<SecuritySettings, "updatedAt" | "updatedByName">
const mfaOptions = ["optional", "managers", "everyone"] as const

/** Sign-in rules of the organization; the owner alone sets them (ADR-003). */
export function SecurityForm({
  settings,
  savedLine,
}: {
  settings: SecuritySettings
  savedLine: string | null
}) {
  const { t } = useTranslation("organization")
  const labels = useOrganizationLabels()
  const refusal = useRefusal()
  const save = useSaveSecurity()
  const { updatedAt: _a, updatedByName: _b, ...initial } = settings
  const form = useAppForm({
    defaultValues: { draft: initial },
    validators: { onSubmit: z.object({ draft: securitySettingsSave.request }) },
    onSubmit: ({ value }) => {
      const { methods } = value.draft
      if (!methods.password && !methods.google) return
      save.mutate(value.draft, {
        onSuccess: () => {
          setSaved(true)
        },
      })
    },
  })
  const draft = useStore(form.store, (state) => state.values.draft)
  const [saved, setSaved] = useState(false)
  const noMethod = !draft.methods.password && !draft.methods.google
  const set = (next: Partial<Draft>) => {
    setSaved(false)
    form.setFieldValue("draft", { ...draft, ...next })
  }

  return (
    <Card>
      <form.AppForm>
        <form.Form className="gap-6">
          <CardHeader>
            <CardTitle>{t("security.title")}</CardTitle>
            <CardDescription>{t("security.text")}</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <div className="flex flex-col gap-2">
                <Label id="security-mfa" className="text-sm font-medium">
                  {t("security.mfaLabel")}
                </Label>
                <ToggleGroup
                  aria-labelledby="security-mfa"
                  aria-describedby="security-mfa-text"
                  variant="outline"
                  size="sm"
                  selectionMode="single"
                  disallowEmptySelection
                  selectedKeys={[draft.mfa]}
                  className="flex-wrap"
                  onSelectionChange={(keys) => {
                    const next = mfaOptions.find((k) => keys.has(k))
                    if (next) set({ mfa: next })
                  }}
                >
                  {mfaOptions.map((option) => (
                    <ToggleGroupItem key={option} id={option}>
                      {labels.mfa[option]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <p
                  id="security-mfa-text"
                  className="text-sm text-muted-foreground"
                >
                  {draft.mfa === "optional"
                    ? t("security.mfaOptionalText")
                    : draft.mfa === "managers"
                      ? t("security.mfaManagersText")
                      : t("security.mfaEveryoneText")}
                </p>
              </div>
              <OptionSelect
                label={t("security.session")}
                hint={t("security.sessionHint")}
                value={String(draft.sessionHours)}
                options={(["8", "24", "168", "720"] as const).map((h) => ({
                  id: h,
                  label:
                    h === "8" || h === "24"
                      ? t("security.hours", { count: Number(h) })
                      : t("security.days", { count: Number(h) / 24 }),
                }))}
                onChange={(h) => {
                  set({
                    sessionHours:
                      h === "8" ? 8 : h === "24" ? 24 : h === "168" ? 168 : 720,
                  })
                }}
              />
              <FieldSet>
                <FieldLegend variant="label">
                  {t("security.methods")}
                </FieldLegend>
                <CheckboxRow
                  id="security-password"
                  label={t("security.password")}
                  isSelected={draft.methods.password}
                  onChange={(password) => {
                    set({ methods: { ...draft.methods, password } })
                  }}
                />
                <CheckboxRow
                  id="security-google"
                  label={t("security.google")}
                  description={t("security.googleText")}
                  isSelected={draft.methods.google}
                  onChange={(google) => {
                    set({ methods: { ...draft.methods, google } })
                  }}
                />
                {noMethod ? (
                  <FieldError>{t("security.needMethod")}</FieldError>
                ) : null}
              </FieldSet>
              {save.isError ? (
                <FieldError>{refusal(save.error)}</FieldError>
              ) : null}
            </FieldGroup>
          </CardContent>
          <CardFooter className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              isPending={save.isPending}
              isDisabled={noMethod}
            >
              {t("security.save")}
            </Button>
            <Status className="text-sm text-muted-foreground">
              {saved ? t("security.saved") : savedLine}
            </Status>
          </CardFooter>
        </form.Form>
      </form.AppForm>
    </Card>
  )
}
