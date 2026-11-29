import type { Limit, Plan } from "@workspace/contracts/plan"
import type { PlanRelease, Tenant } from "@workspace/contracts/platform"
import { limitKeys } from "@workspace/contracts/plan"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"

import { usePlatformRole } from "@/features/bindings/api/platform-role"
import { useLimitLabels } from "@/features/tenants/api/labels"
import { formatDay, formatMoney } from "@/lib/intl"

import { planChanges } from "../api/plans"
import { ChangeList } from "./change-list"
import { useFeatureLabels, useSubscriptionLabels } from "./labels"
import { PlanEditor } from "./plan-editor"

/**
 * One plan in the side panel: its latest terms and every version before them.
 * The platform owner edits it into a new version (ADR-010).
 */
export function PlanSheet({
  plan,
  versions,
  releases,
  tenants,
  onClose,
}: {
  plan: Plan | undefined
  versions: readonly Plan[]
  releases: readonly PlanRelease[]
  tenants: readonly Tenant[]
  onClose: () => void
}) {
  const { t } = useTranslation(["platform", "shell"])
  return (
    <Sheet
      isOpen={plan !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-lg"
    >
      {plan === undefined ? null : (
        <PlanDetail
          key={`${plan.id}@${plan.version}`}
          plan={plan}
          versions={versions.filter((v) => v.id === plan.id)}
          releases={releases.filter((r) => r.planId === plan.id)}
          tenants={tenants}
        />
      )}
    </Sheet>
  )
}

function PlanDetail({
  plan,
  versions,
  releases,
  tenants,
}: {
  plan: Plan
  versions: readonly Plan[]
  releases: readonly PlanRelease[]
  tenants: readonly Tenant[]
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const role = usePlatformRole()
  const limitLabels = useLimitLabels()
  const featureLabels = useFeatureLabels()
  const labels = useSubscriptionLabels()
  const [editing, setEditing] = useState(false)

  const limitText = (limit: Limit) =>
    limit.kind === "unlimited"
      ? t("unlimited")
      : new Intl.NumberFormat(locale).format(limit.max)

  if (editing) {
    return (
      <PlanEditor
        plan={plan}
        tenants={tenants}
        onDone={() => {
          setEditing(false)
        }}
      />
    )
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>{plan.name}</SheetTitle>
        <SheetDescription>
          {t("plans.current", { version: plan.version })}
        </SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-6 px-4">
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">{t("plans.prices")}</h3>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
            <dt className="text-muted-foreground">{labels.cycle.monthly}</dt>
            <dd className="tabular-nums">
              {formatMoney(plan.priceMonthly, locale)}
            </dd>
            <dt className="text-muted-foreground">{labels.cycle.yearly}</dt>
            <dd className="tabular-nums">
              {formatMoney(plan.priceYearly, locale)}
            </dd>
          </dl>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">{t("plans.limits")}</h3>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
            {limitKeys.map((key) => (
              <div key={key} className="contents">
                <dt className="text-muted-foreground">{limitLabels[key]}</dt>
                <dd className="tabular-nums">{limitText(plan.limits[key])}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">{t("plans.features")}</h3>
          {plan.features.length === 0 ? (
            <p className="text-muted-foreground">{t("plans.noFeatures")}</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {plan.features.map((feature) => (
                <li key={feature}>
                  <Badge variant="secondary">{featureLabels[feature]}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">{t("plans.history")}</h3>
          <ol className="flex flex-col divide-y rounded-lg border">
            {versions
              .toSorted((a, b) => b.version - a.version)
              .map((version) => {
                const release = releases.find(
                  (r) => r.version === version.version
                )
                const before = versions.find(
                  (v) => v.version === version.version - 1
                )
                return (
                  <li
                    key={version.version}
                    className="flex flex-col gap-1 px-3 py-2.5"
                  >
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="font-medium">v{version.version}</span>
                      {release ? (
                        <span className="text-muted-foreground tabular-nums">
                          {formatDay(release.publishedAt, locale)},{" "}
                          {release.byName}
                        </span>
                      ) : null}
                    </span>
                    {release?.note ? <span>{release.note}</span> : null}
                    {before ? (
                      <ChangeList
                        changes={planChanges(before, version)}
                        className="text-muted-foreground"
                      />
                    ) : null}
                  </li>
                )
              })}
          </ol>
        </section>
      </div>
      <SheetFooter>
        {role === "platform_owner" ? (
          <Button
            onPress={() => {
              setEditing(true)
            }}
          >
            {t("plans.edit")}
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("plans.ownerOnly")}
          </p>
        )}
      </SheetFooter>
    </>
  )
}
