import { limitKeys } from "@workspace/contracts/plan"
import type { Tenant } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@workspace/ui/components/progress"

import { formatMoney } from "@/lib/intl"

import { useLimitLabels } from "../api/labels"

/** The plan's price and every limit with its use; an unlimited key shows its count only. */
export function PlanUsage({ tenant }: { tenant: Tenant }) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useLimitLabels()
  const number = new Intl.NumberFormat(locale)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        {t("tenant.planPrice", {
          plan: tenant.planName,
          price: formatMoney(tenant.priceMonthly, locale),
        })}
      </p>
      {limitKeys.map((key) => {
        const limit = tenant.limits[key]
        const used = tenant.usage[key]
        if (limit.kind === "unlimited") {
          return (
            <div key={key} className="flex justify-between gap-3">
              <span className="text-muted-foreground">{labels[key]}</span>
              <span className="tabular-nums">
                {number.format(used)} / {t("unlimited")}
              </span>
            </div>
          )
        }
        return (
          <Progress
            key={key}
            value={used}
            maxValue={limit.max}
            valueLabel={`${number.format(used)} / ${number.format(limit.max)}`}
            className="gap-2"
          >
            <ProgressLabel className="font-normal text-muted-foreground">
              {labels[key]}
            </ProgressLabel>
            <ProgressValue />
          </Progress>
        )
      })}
    </div>
  )
}
