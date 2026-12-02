import type {
  BillingProfile,
  OrganizationBilling,
} from "@workspace/contracts/organization-admin"
import {
  limitKeys,
  type Capabilities,
  type Plan,
} from "@workspace/contracts/plan"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Badge } from "@workspace/ui/components/badge"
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
} from "@workspace/ui/components/field"
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@workspace/ui/components/progress"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { useAppForm } from "@/components/forms/app-form"
import { limit } from "@/features/capabilities/api/capabilities"
import { formatCalendarDate } from "@/lib/calendar-date"
import { formatDay, formatMoney } from "@/lib/intl"

import { useSaveBillingProfile } from "../api/admin"
import { useOrganizationLabels, useRefusal } from "./labels"

/** The plan, its period and the usage of every limit. */
export function PlanCard({
  billing,
  capabilities,
}: {
  billing: OrganizationBilling
  capabilities: Capabilities
}) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useOrganizationLabels()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <h2>{capabilities.plan.name}</h2>
          <Badge
            variant={
              billing.status === "past_due" ? "destructive" : "secondary"
            }
          >
            {labels.billingStatus[billing.status]}
          </Badge>
        </CardTitle>
        <CardDescription>
          {t("billing.planLine", {
            price: formatMoney(billing.price, locale),
            cycle: labels.cycle[billing.cycle],
            date: formatDay(billing.periodEndsAt, locale),
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {limitKeys.map((key) => {
          const state = limit(capabilities, key)
          return (
            <Progress
              key={key}
              value={state.max === null ? 0 : state.used}
              maxValue={state.max ?? 1}
              valueLabel={
                state.max === null
                  ? t("overview.unlimited", { used: state.used })
                  : t("overview.usedOf", { used: state.used, max: state.max })
              }
            >
              <ProgressLabel>{labels.limit[key]}</ProgressLabel>
              <ProgressValue />
            </Progress>
          )
        })}
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">
          {t("billing.changePlan")}
        </p>
      </CardFooter>
    </Card>
  )
}

/** "What opens with an upgrade": the next plans' extra features and higher limits. */
export function UpgradeCard({
  current,
  plans,
}: {
  current: Plan
  plans: readonly Plan[]
}) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useOrganizationLabels()
  const order = ["starter", "pro", "business"] as const
  // The latest version of every plan above the current one.
  const higher = order.slice(order.indexOf(current.id) + 1).flatMap((id) => {
    const latest = plans
      .filter((p) => p.id === id)
      .toSorted((a, b) => b.version - a.version)[0]
    return latest ? [latest] : []
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("billing.upgradeTitle")}</h2>
        </CardTitle>
        <CardDescription>{t("billing.upgradeText")}</CardDescription>
      </CardHeader>
      <CardContent>
        {higher.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("billing.topPlan")}
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {higher.map((plan) => {
              const features = plan.features.filter(
                (f) => !current.features.includes(f)
              )
              const limits = limitKeys.filter((key) => {
                const now = current.limits[key]
                const next = plan.limits[key]
                if (!now || !next || now.kind === "unlimited") return false
                return next.kind === "unlimited" || next.max > now.max
              })
              return (
                <li key={plan.id} className="flex flex-col gap-2">
                  <p className="font-medium">
                    {t("billing.planPrice", {
                      plan: plan.name,
                      price: formatMoney(plan.priceMonthly, locale),
                    })}
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {features.map((f) => (
                      <li key={f}>
                        <Badge variant="secondary">{labels.feature[f]}</Badge>
                      </li>
                    ))}
                    {limits.map((key) => {
                      const next = plan.limits[key]
                      return (
                        <li key={key}>
                          <Badge variant="outline">
                            {next?.kind === "limited"
                              ? t("billing.moreOf", {
                                  limit: labels.limit[key],
                                  max: next.max,
                                })
                              : t("billing.unlimitedOf", {
                                  limit: labels.limit[key],
                                })}
                          </Badge>
                        </li>
                      )
                    })}
                  </ul>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export function InvoiceTable({ billing }: { billing: OrganizationBilling }) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const title = t("billing.invoicesTitle")
  return (
    <Card className="pb-0">
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{t("billing.invoicesText")}</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Table aria-label={title} className="min-w-[36rem]">
          <TableHeader>
            <TableHead isRowHeader>{t("billing.columns.number")}</TableHead>
            <TableHead>{t("billing.columns.period")}</TableHead>
            <TableHead className="text-end">
              {t("billing.columns.total")}
            </TableHead>
            <TableHead>{t("billing.columns.status")}</TableHead>
          </TableHeader>
          <TableBody
            items={billing.invoices}
            renderEmptyState={() => (
              <StateView
                kind="empty"
                title={t("billing.noInvoices")}
                {...(billing.status === "trialing"
                  ? { description: t("billing.noInvoicesTrial") }
                  : {})}
              />
            )}
          >
            {(invoice) => (
              <TableRow id={invoice.id}>
                <TableCell className="font-medium tabular-nums">
                  {invoice.number}
                </TableCell>
                <TableCell className="tabular-nums">
                  {formatCalendarDate(invoice.periodStart, locale)} –{" "}
                  {formatCalendarDate(invoice.periodEnd, locale)}
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  {formatMoney(invoice.total, locale)}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      invoice.status === "paid" ? "secondary" : "destructive"
                    }
                  >
                    {invoice.status === "paid"
                      ? t("billing.paid")
                      : t("billing.open")}
                  </Badge>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

/** Where invoices go; the owner edits it, the org. manager reads it (ADR-003). */
export function BillingProfileForm({
  profile,
  canEdit,
}: {
  profile: BillingProfile
  canEdit: boolean
}) {
  const { t } = useTranslation("organization")
  const refusal = useRefusal()
  const save = useSaveBillingProfile()
  const [saved, setSaved] = useState(false)
  const form = useAppForm({
    defaultValues: profile,
    listeners: {
      onChange: () => {
        setSaved(false)
      },
    },
    onSubmit: ({ value }) => {
      if (!canEdit) return
      save.mutate(value, {
        onSuccess: () => {
          setSaved(true)
        },
      })
    },
  })
  const fieldLabel = {
    legalName: t("billing.profile.legalName"),
    taxOffice: t("billing.profile.taxOffice"),
    taxNumber: t("billing.profile.taxNumber"),
    email: t("billing.profile.email"),
  }
  const field = (
    name: keyof typeof fieldLabel,
    type: "text" | "email" = "text"
  ) => (
    <Field>
      <FieldLabel htmlFor={`billing-${name}`}>{fieldLabel[name]}</FieldLabel>
      <form.AppField name={name}>
        {(input) => (
          <input.TextInput
            id={`billing-${name}`}
            type={type}
            readOnly={!canEdit}
          />
        )}
      </form.AppField>
    </Field>
  )

  return (
    <Card>
      <form.AppForm>
        <form.Form className="gap-6">
          <CardHeader>
            <CardTitle>
              <h2>{t("billing.profileTitle")}</h2>
            </CardTitle>
            <CardDescription>
              {canEdit
                ? t("billing.profileText")
                : t("billing.profileReadOnly")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-6 @3xl/main:grid-cols-2">
              {field("legalName")}
              {field("email", "email")}
              {field("taxOffice")}
              {field("taxNumber")}
              <Field className="@3xl/main:col-span-2">
                <FieldLabel htmlFor="billing-address">
                  {t("billing.profile.address")}
                </FieldLabel>
                <form.AppField name="address">
                  {(input) => (
                    <input.TextAreaInput
                      id="billing-address"
                      rows={2}
                      readOnly={!canEdit}
                    />
                  )}
                </form.AppField>
              </Field>
              {save.isError ? (
                <FieldError>{refusal(save.error)}</FieldError>
              ) : null}
            </FieldGroup>
          </CardContent>
          {canEdit ? (
            <CardFooter className="flex flex-wrap items-center gap-3">
              <Button type="submit" isPending={save.isPending}>
                {t("billing.saveProfile")}
              </Button>
              <Status className="text-sm text-muted-foreground">
                {saved ? t("billing.profileSaved") : null}
              </Status>
            </CardFooter>
          ) : null}
        </form.Form>
      </form.AppForm>
    </Card>
  )
}
