import { useStore } from "@tanstack/react-form"
import {
  limitKeys,
  planFeatures,
  type Limit,
  type LimitKey,
  type Plan,
  type PlanFeature,
} from "@workspace/contracts/plan"
import type { Tenant } from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"

import { useAppForm } from "@/components/forms/app-form"
import { useLimitLabels } from "@/features/tenants/api/labels"
import { ApiRequestError } from "@/lib/api/client"

import {
  overNewLimits,
  planChanges,
  usePublishPlan,
  type PlanTerms,
} from "../api/plans"
import { ChangeList } from "./change-list"
import { useFeatureLabels, useSubscriptionLabels } from "./labels"

interface Draft {
  monthly: string
  yearly: string
  limits: Record<LimitKey, { unlimited: boolean; max: string }>
  features: readonly PlanFeature[]
}

/** One value per limit key, spelled out so the record is complete by type. */
function byLimitKey<Value>(
  make: (key: LimitKey) => Value
): Record<LimitKey, Value> {
  return {
    centers: make("centers"),
    rooms: make("rooms"),
    disciplines: make("disciplines"),
    instructors: make("instructors"),
    activeStudents: make("activeStudents"),
  }
}

function draftOf(plan: Plan): Draft {
  return {
    monthly: String(plan.priceMonthly.amountMinor / 100),
    yearly: String(plan.priceYearly.amountMinor / 100),
    limits: byLimitKey((key) => {
      const limit = plan.limits[key]
      return limit.kind === "unlimited"
        ? { unlimited: true, max: "" }
        : { unlimited: false, max: String(limit.max) }
    }),
    features: plan.features,
  }
}

const wholeNumber = (text: string) =>
  /^\d+$/.test(text.trim()) ? Number(text.trim()) : null

function complete(
  limits: Record<LimitKey, Limit | null>
): limits is Record<LimitKey, Limit> {
  return limitKeys.every((key) => limits[key] !== null)
}

/** The draft as plan terms, or null while a number is missing or not whole. */
function termsOf(draft: Draft, plan: Plan): PlanTerms | null {
  const monthly = wholeNumber(draft.monthly)
  const yearly = wholeNumber(draft.yearly)
  if (monthly === null || yearly === null) return null
  const limits = byLimitKey((key): Limit | null => {
    const entry = draft.limits[key]
    if (entry.unlimited) return { kind: "unlimited" }
    const max = wholeNumber(entry.max)
    return max === null ? null : { kind: "limited", max }
  })
  if (!complete(limits)) return null
  const currency = plan.priceMonthly.currency
  return {
    limits,
    // Feature order follows the contract, so an edit that only reorders is no edit.
    features: planFeatures.filter((f) => draft.features.includes(f)),
    priceMonthly: { amountMinor: monthly * 100, currency },
    priceYearly: { amountMinor: yearly * 100, currency },
  }
}

/**
 * "Planı düzenle" in two steps, after the reference drawing's package versions:
 * the terms, then what changes and whom it reaches before publishing.
 */
export function PlanEditor({
  plan,
  tenants,
  onDone,
}: {
  plan: Plan
  tenants: readonly Tenant[]
  onDone: () => void
}) {
  const { t } = useTranslation("platform")
  const form = useAppForm({
    defaultValues: {
      draft: draftOf(plan),
    },
    onSubmit: () => {
      if (terms && changes.length > 0) setStep("publish")
    },
  })
  const draft = useStore(form.store, (state) => state.values.draft)
  const [step, setStep] = useState<"edit" | "publish">("edit")
  const terms = termsOf(draft, plan)
  const changes = terms ? planChanges(plan, terms) : []

  if (step === "publish" && terms) {
    return (
      <PublishStep
        plan={plan}
        terms={terms}
        tenants={tenants}
        onBack={() => {
          setStep("edit")
        }}
        onDone={onDone}
      />
    )
  }

  return (
    <form.AppForm>
      <form.Form className="gap-4">
        <SheetHeader>
          <SheetTitle>{t("plans.editTitle", { name: plan.name })}</SheetTitle>
          <SheetDescription>
            {t("plans.editText", { version: plan.version + 1 })}
          </SheetDescription>
        </SheetHeader>
        <div className="px-4">
          <TermsFields
            draft={draft}
            onChange={(value) => {
              form.setFieldValue("draft", value)
            }}
          />
        </div>
        <SheetFooter>
          {terms === null ? (
            <FieldError>{t("plans.invalid")}</FieldError>
          ) : changes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("plans.noChange")}
            </p>
          ) : null}
          <Button
            type="submit"
            isDisabled={terms === null || changes.length === 0}
          >
            {t("plans.prepare")}
          </Button>
          <Button variant="ghost" onPress={onDone}>
            {t("create.cancel")}
          </Button>
        </SheetFooter>
      </form.Form>
    </form.AppForm>
  )
}

function TermsFields({
  draft,
  onChange,
}: {
  draft: Draft
  onChange: (next: Draft) => void
}) {
  const { t } = useTranslation("platform")
  const limitLabels = useLimitLabels()
  const featureLabels = useFeatureLabels()
  const labels = useSubscriptionLabels()

  const setLimit = (key: LimitKey, entry: Draft["limits"][LimitKey]) => {
    onChange(
      Object.assign({}, draft, {
        limits: Object.assign({}, draft.limits, { [key]: entry }),
      })
    )
  }

  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend>{t("plans.prices")}</FieldLegend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(["monthly", "yearly"] as const).map((cycle) => (
            <Field key={cycle}>
              <FieldLabel htmlFor={`plan-${cycle}`}>
                {t("plans.priceIn", { cycle: labels.cycle[cycle] })}
              </FieldLabel>
              <Input
                id={`plan-${cycle}`}
                inputMode="numeric"
                required
                pattern="\d+"
                autoComplete="off"
                value={draft[cycle]}
                onChange={(event) => {
                  onChange(
                    Object.assign({}, draft, { [cycle]: event.target.value })
                  )
                }}
              />
            </Field>
          ))}
        </div>
      </FieldSet>
      <FieldSet>
        <FieldLegend>{t("plans.limits")}</FieldLegend>
        <FieldDescription>{t("plans.limitsText")}</FieldDescription>
        {limitKeys.map((key) => {
          const entry = draft.limits[key]
          return (
            <Field
              key={key}
              className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-x-4 gap-y-1"
            >
              <FieldLabel htmlFor={`limit-${key}`}>
                {limitLabels[key]}
              </FieldLabel>
              <Input
                id={`limit-${key}`}
                inputMode="numeric"
                pattern="\d+"
                autoComplete="off"
                required={!entry.unlimited}
                disabled={entry.unlimited}
                value={entry.unlimited ? "" : entry.max}
                onChange={(event) => {
                  setLimit(key, { unlimited: false, max: event.target.value })
                }}
              />
              <Field orientation="horizontal" className="col-span-2">
                <Checkbox
                  id={`unlimited-${key}`}
                  isSelected={entry.unlimited}
                  onChange={(unlimited) => {
                    setLimit(key, { unlimited, max: entry.max })
                  }}
                />
                <FieldLabel
                  htmlFor={`unlimited-${key}`}
                  className="font-normal"
                >
                  {t("plans.unlimitedFor", { limit: limitLabels[key] })}
                </FieldLabel>
              </Field>
            </Field>
          )
        })}
      </FieldSet>
      <FieldSet>
        <FieldLegend>{t("plans.features")}</FieldLegend>
        <div className="flex flex-col gap-3">
          {planFeatures.map((feature) => (
            <Field key={feature} orientation="horizontal">
              <Checkbox
                id={`feature-${feature}`}
                isSelected={draft.features.includes(feature)}
                onChange={(on) => {
                  onChange(
                    Object.assign({}, draft, {
                      features: on
                        ? [...draft.features, feature]
                        : draft.features.filter((f) => f !== feature),
                    })
                  )
                }}
              />
              <FieldLabel
                htmlFor={`feature-${feature}`}
                className="font-normal"
              >
                {featureLabels[feature]}
              </FieldLabel>
            </Field>
          ))}
        </div>
      </FieldSet>
    </FieldGroup>
  )
}

function PublishStep({
  plan,
  terms,
  tenants,
  onBack,
  onDone,
}: {
  plan: Plan
  terms: PlanTerms
  tenants: readonly Tenant[]
  onBack: () => void
  onDone: () => void
}) {
  const { t } = useTranslation("platform")
  const limitLabels = useLimitLabels()
  const publish = usePublishPlan()
  const form = useAppForm({
    defaultValues: {
      note: "",
      read: false,
    },
    onSubmit: () => {
      publish.mutate(
        Object.assign({}, terms, {
          planId: plan.id,
          baseVersion: plan.version,
          note: note.trim(),
        }),
        { onSuccess: onDone }
      )
    },
  })
  const note = useStore(form.store, (state) => state.values.note)
  const read = useStore(form.store, (state) => state.values.read)
  const next = plan.version + 1
  const on = tenants.filter((x) => x.organization.planId === plan.id).length
  const over = overNewLimits(tenants, plan.id, terms.limits)
  const stale =
    publish.error instanceof ApiRequestError &&
    publish.error.reason === "stale_version"

  return (
    <form.AppForm>
      <form.Form className="gap-4">
        <SheetHeader>
          <SheetTitle>
            {t("plans.publishTitle", { name: plan.name, version: next })}
          </SheetTitle>
          <SheetDescription>{t("plans.publishText")}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-4">
          <section className="flex flex-col gap-2">
            <h3 className="font-medium">{t("plans.changes")}</h3>
            <ChangeList
              label={t("plans.changes")}
              changes={planChanges(plan, terms)}
              className="rounded-lg border px-3 py-2.5"
            />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="font-medium">{t("plans.impact")}</h3>
            <ul
              aria-label={t("plans.impact")}
              className="flex flex-col divide-y rounded-lg border"
            >
              <li className="flex flex-col gap-0.5 px-3 py-2.5">
                <span>
                  v{plan.version} → v{next}
                </span>
                <span className="text-muted-foreground">
                  {t("plans.appliesTo", { version: next })}
                </span>
              </li>
              <li className="flex flex-col gap-0.5 px-3 py-2.5">
                <span>{t("plans.running", { count: on })}</span>
                <span className="text-muted-foreground">
                  {t("plans.runningText", { version: plan.version, next })}
                </span>
              </li>
              {over.map(({ tenant, key, used, max }) => (
                <li
                  key={`${tenant.organization.id}-${key}`}
                  className="px-3 py-2.5 text-destructive"
                >
                  {t("plans.overAtRenewal", {
                    name: tenant.organization.name,
                    limit: limitLabels[key],
                    used,
                    max,
                  })}
                </li>
              ))}
            </ul>
          </section>
          <Field>
            <FieldLabel htmlFor="plan-note">{t("plans.note")}</FieldLabel>
            <Input
              id="plan-note"
              maxLength={200}
              autoComplete="off"
              placeholder={t("plans.notePlaceholder")}
              aria-describedby="plan-note-hint"
              value={note}
              onChange={(event) => {
                form.setFieldValue("note", event.target.value)
              }}
            />
            <FieldDescription id="plan-note-hint">
              {t("plans.noteHint")}
            </FieldDescription>
          </Field>
          <Field orientation="horizontal">
            <Checkbox
              id="plan-read"
              isSelected={read}
              onChange={(value) => {
                form.setFieldValue("read", value)
              }}
              aria-describedby="plan-read-hint"
            />
            <FieldContent>
              <FieldLabel htmlFor="plan-read">{t("plans.read")}</FieldLabel>
              <FieldDescription id="plan-read-hint">
                {t("plans.readText", { version: plan.version })}
              </FieldDescription>
            </FieldContent>
          </Field>
          {publish.isError ? (
            <FieldError>
              {stale ? t("plans.stale") : t("plans.failed")}
            </FieldError>
          ) : null}
        </div>
        <SheetFooter>
          <Button type="submit" isDisabled={!read || publish.isPending}>
            {t("plans.publish", { version: next })}
          </Button>
          <Button variant="ghost" onPress={onBack}>
            {t("plans.back")}
          </Button>
        </SheetFooter>
      </form.Form>
    </form.AppForm>
  )
}
