import type { Limit } from "@workspace/contracts/plan"
import { useTranslation } from "react-i18next"

import { cn } from "cn"

import { useLimitLabels } from "@/features/tenants/api/labels"
import { formatMoney } from "@/lib/intl"

import type { PlanChange } from "../api/plans"
import { useFeatureLabels, useSubscriptionLabels } from "./labels"

/** A plan version's changes as "Aylık: ₺3.000 → ₺3.300" lines. */
export function ChangeList({
  changes,
  label,
  className,
}: {
  changes: readonly PlanChange[]
  label?: string
  className?: string
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const limitLabels = useLimitLabels()
  const featureLabels = useFeatureLabels()
  const labels = useSubscriptionLabels()

  const limitText = (limit: Limit) =>
    limit.kind === "unlimited"
      ? t("unlimited")
      : new Intl.NumberFormat(locale).format(limit.max)
  const textOf = (change: PlanChange) => {
    if (change.kind === "price") {
      return `${labels.cycle[change.cycle]}: ${formatMoney(change.from, locale)} → ${formatMoney(change.to, locale)}`
    }
    if (change.kind === "limit") {
      return `${limitLabels[change.key]}: ${limitText(change.from)} → ${limitText(change.to)}`
    }
    const feature = featureLabels[change.feature]
    return change.added
      ? t("plans.featureAdded", { feature })
      : t("plans.featureRemoved", { feature })
  }

  return (
    <ul aria-label={label} className={cn("flex flex-col gap-0.5", className)}>
      {changes.map((change) => {
        const text = textOf(change)
        return <li key={text}>{text}</li>
      })}
    </ul>
  )
}
