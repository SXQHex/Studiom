import type { Plan } from "@workspace/contracts/plan"
import type { PlanRelease, Tenant } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { formatDay, formatMoney } from "@/lib/intl"

/** The plans as rows, each by its latest version; choosing one opens it. */
export function PlanTable({
  plans,
  releases,
  tenants,
  label,
  onOpen,
}: {
  plans: readonly Plan[]
  releases: readonly PlanRelease[]
  tenants: readonly Tenant[]
  label: string
  onOpen: (planId: Plan["id"]) => void
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language

  return (
    <Table
      aria-label={label}
      className="min-w-[40rem]"
      onRowAction={(key) => {
        const plan = plans.find((p) => p.id === key)
        if (plan) onOpen(plan.id)
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("plans.columns.plan")}</TableHead>
        <TableHead>{t("plans.columns.version")}</TableHead>
        <TableHead className="text-end">{t("plans.columns.monthly")}</TableHead>
        <TableHead className="text-end">{t("plans.columns.yearly")}</TableHead>
        <TableHead className="text-end">
          {t("plans.columns.organizations")}
        </TableHead>
        <TableHead>{t("plans.columns.published")}</TableHead>
      </TableHeader>
      <TableBody items={plans}>
        {(plan) => {
          const release = releases.find(
            (r) => r.planId === plan.id && r.version === plan.version
          )
          const on = tenants.filter((x) => x.organization.planId === plan.id)
          return (
            <TableRow id={plan.id}>
              <TableCell>
                <span className="font-medium">{plan.name}</span>
              </TableCell>
              <TableCell>
                <Badge variant="outline">v{plan.version}</Badge>
              </TableCell>
              <TableCell className="text-end tabular-nums">
                {formatMoney(plan.priceMonthly, locale)}
              </TableCell>
              <TableCell className="text-end tabular-nums">
                {formatMoney(plan.priceYearly, locale)}
              </TableCell>
              <TableCell className="text-end tabular-nums">
                {on.length}
              </TableCell>
              <TableCell className="tabular-nums">
                {release ? formatDay(release.publishedAt, locale) : "–"}
              </TableCell>
            </TableRow>
          )
        }}
      </TableBody>
    </Table>
  )
}
