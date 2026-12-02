import { useStore } from "@tanstack/react-form"
import type { SubscriptionRow } from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { Field, FieldError, FieldGroup } from "@workspace/ui/components/field"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useAppForm } from "@/components/forms/app-form"
import { formatDay } from "@/lib/intl"

import { useExtendTrial } from "../api/queries"

const choices = [7, 14, 30] as const
type Days = (typeof choices)[number]
const dayMs = 86_400_000
const firstChoice: Days = 7

/** "Denemeyi uzat": 7, 14 or 30 more days, with the new end shown before saving. */
export function ExtendTrial({ row }: { row: SubscriptionRow }) {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button variant="outline">{t("subscriptions.extendTrial")}</Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <ExtendTrialForm
          row={row}
          onDone={() => {
            setOpen(false)
          }}
        />
      </Dialog>
    </DialogTrigger>
  )
}

function ExtendTrialForm({
  row,
  onDone,
}: {
  row: SubscriptionRow
  onDone: () => void
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const extend = useExtendTrial()
  const form = useAppForm({
    defaultValues: {
      days: firstChoice,
    },
    onSubmit: ({ value }) => {
      extend.mutate(
        { organizationId: row.subscription.organizationId, days: value.days },
        { onSuccess: onDone }
      )
    },
  })
  const days = useStore(form.store, (state) => state.values.days)
  const ends = new Date(
    Date.parse(row.subscription.periodEndsAt) + days * dayMs
  ).toISOString()

  return (
    <form.AppForm>
      <form.Form className="gap-6">
        <DialogHeader>
          <DialogTitle>{t("subscriptions.extendTrial")}</DialogTitle>
          <DialogDescription>
            {t("subscriptions.extendTrialText", {
              name: row.organizationName,
              date: formatDay(row.subscription.periodEndsAt, locale),
            })}
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <Label id="extend-days" className="text-sm font-medium">
              {t("subscriptions.extendBy")}
            </Label>
            <ToggleGroup
              aria-labelledby="extend-days"
              variant="outline"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[String(days)]}
              onSelectionChange={(keys) => {
                const next = choices.find((d) => keys.has(String(d)))
                if (next) form.setFieldValue("days", next)
              }}
            >
              {choices.map((d) => (
                <ToggleGroupItem key={d} id={String(d)}>
                  {t("subscriptions.days", { count: d })}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
          <p className="text-sm">
            {t("subscriptions.newTrialEnd", { date: formatDay(ends, locale) })}
          </p>
          {extend.isError ? (
            <FieldError>{t("subscriptions.changeFailed")}</FieldError>
          ) : null}
        </FieldGroup>
        <DialogFooter closeLabel={t("create.cancel")}>
          <Button type="submit" isDisabled={extend.isPending}>
            {t("subscriptions.extendTrial")}
          </Button>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
