import { useStore } from "@tanstack/react-form"
import { useQuery } from "@tanstack/react-query"
import { limitKeys, type PlanId } from "@workspace/contracts/plan"
import type {
  BillingCycle,
  SubscriptionRow,
} from "@workspace/contracts/platform"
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
import { plansQuery } from "@/features/capabilities/api/queries"
import { useLimitLabels } from "@/features/tenants/api/labels"
import { tenantQuery } from "@/features/tenants/api/queries"
import { formatMoney } from "@/lib/intl"

import { planIds } from "../api/plans"
import { useChangePlan } from "../api/queries"
import { useSubscriptionLabels } from "./labels"

const cycles = ["monthly", "yearly"] as const satisfies BillingCycle[]

/** "Planı değiştir": the new plan and cycle, what changes, and what no longer fits. */
export function ChangePlan({ row }: { row: SubscriptionRow }) {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button>{t("subscriptions.changePlan")}</Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <ChangePlanForm
          row={row}
          onDone={() => {
            setOpen(false)
          }}
        />
      </Dialog>
    </DialogTrigger>
  )
}

function ChangePlanForm({
  row,
  onDone,
}: {
  row: SubscriptionRow
  onDone: () => void
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { subscription } = row
  const labels = useSubscriptionLabels()
  const limitLabels = useLimitLabels()
  const plans = useQuery(plansQuery)
  const tenant = useQuery(tenantQuery(subscription.organizationId))
  const change = useChangePlan()
  const form = useAppForm({
    defaultValues: {
      planId: subscription.planId,
      cycle: subscription.cycle,
    },
    onSubmit: ({ value }) => {
      change.mutate(
        { organizationId: subscription.organizationId, ...value },
        { onSuccess: onDone }
      )
    },
  })
  const planId = useStore(form.store, (state) => state.values.planId)
  const cycle = useStore(form.store, (state) => state.values.cycle)

  const latest = (id: PlanId) =>
    (plans.data?.items ?? [])
      .filter((p) => p.id === id)
      .toSorted((a, b) => b.version - a.version)
      .at(0)
  const target = latest(planId)
  const unchanged =
    planId === subscription.planId && cycle === subscription.cycle
  const price = target
    ? cycle === "yearly"
      ? target.priceYearly
      : target.priceMonthly
    : null
  // Usage the new plan does not cover. Only shown; the backend decides (ADR-024).
  const usage = tenant.data?.tenant.usage
  const over =
    target && usage
      ? limitKeys.flatMap((key) => {
          const limit = target.limits[key]
          return limit.kind === "limited" && usage[key] > limit.max
            ? [{ key, used: usage[key], max: limit.max }]
            : []
        })
      : []

  return (
    <form.AppForm>
      <form.Form className="gap-6">
        <DialogHeader>
          <DialogTitle>{t("subscriptions.changePlan")}</DialogTitle>
          <DialogDescription>
            {t("subscriptions.changePlanText", { name: row.organizationName })}
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <Label id="new-plan" className="text-sm font-medium">
              {t("subscriptions.newPlan")}
            </Label>
            <ToggleGroup
              aria-labelledby="new-plan"
              variant="outline"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[planId]}
              onSelectionChange={(keys) => {
                const next = planIds.find((id) => keys.has(id))
                if (next) form.setFieldValue("planId", next)
              }}
            >
              {planIds.map((id) => (
                <ToggleGroupItem key={id} id={id}>
                  {latest(id)?.name ?? id}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
          <Field>
            <Label id="new-cycle" className="text-sm font-medium">
              {t("subscriptions.columns.cycle")}
            </Label>
            <ToggleGroup
              aria-labelledby="new-cycle"
              variant="outline"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[cycle]}
              onSelectionChange={(keys) => {
                const next = cycles.find((c) => keys.has(c))
                if (next) form.setFieldValue("cycle", next)
              }}
            >
              {cycles.map((c) => (
                <ToggleGroupItem key={c} id={c}>
                  {labels.cycle[c]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
          {unchanged || !target || !price ? null : (
            <ul
              aria-label={t("subscriptions.impact")}
              className="flex flex-col divide-y rounded-lg border"
            >
              <li className="flex flex-col gap-0.5 px-3 py-2.5">
                <span>
                  {row.planName} → {target.name}
                </span>
                <span className="text-muted-foreground">
                  {formatMoney(subscription.price, locale)}
                  {labels.per[subscription.cycle]} →{" "}
                  {formatMoney(price, locale)}
                  {labels.per[cycle]}
                </span>
              </li>
              <li className="px-3 py-2.5 text-muted-foreground">
                {t("subscriptions.changeWhen")}
              </li>
              {over.map(({ key, used, max }) => (
                <li key={key} className="px-3 py-2.5 text-destructive">
                  {t("subscriptions.overLimit", {
                    limit: limitLabels[key],
                    used,
                    max,
                  })}
                </li>
              ))}
            </ul>
          )}
          {change.isError ? (
            <FieldError>{t("subscriptions.changeFailed")}</FieldError>
          ) : null}
        </FieldGroup>
        <DialogFooter closeLabel={t("create.cancel")}>
          <Button type="submit" isDisabled={unchanged || change.isPending}>
            {t("subscriptions.changePlan")}
          </Button>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
