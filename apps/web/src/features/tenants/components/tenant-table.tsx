import type { Tenant } from "@workspace/contracts/platform"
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
import { StateView } from "@workspace/ui/components/state-view"

import { useNow } from "@/lib/use-now"
import { daysUntil, formatDay, formatDaysFromNow } from "@/lib/intl"

import { StatusBadge } from "./status-badge"

function limitText(tenant: Tenant, unlimited: string, locale: string) {
  const limit = tenant.limits.activeStudents
  const number = new Intl.NumberFormat(locale)
  const used = number.format(tenant.usage.activeStudents)
  return `${used} / ${limit.kind === "unlimited" ? unlimited : number.format(limit.max)}`
}

/**
 * Organizations as rows. The trials list trades the status and the opening date for
 * the setup state and the trial's end, the two things that list is read for.
 */
export function TenantTable({
  tenants,
  variant,
  label,
}: {
  tenants: readonly Tenant[]
  variant: "all" | "trials"
  label: string
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const trials = variant === "trials"

  return (
    <Table aria-label={label} className="min-w-[44rem]">
      <TableHeader>
        <TableHead isRowHeader>{t("tenants.columns.organization")}</TableHead>
        <TableHead>{t("tenants.columns.plan")}</TableHead>
        {trials ? null : <TableHead>{t("tenants.columns.status")}</TableHead>}
        <TableHead>{t("tenants.columns.owner")}</TableHead>
        {trials ? (
          <TableHead>{t("tenants.columns.setup")}</TableHead>
        ) : (
          <TableHead className="text-end">
            {t("tenants.columns.centers")}
          </TableHead>
        )}
        {trials ? null : (
          <TableHead className="text-end">
            {t("tenants.columns.members")}
          </TableHead>
        )}
        <TableHead>
          {trials
            ? t("tenants.columns.trialEnds")
            : t("tenants.columns.opened")}
        </TableHead>
      </TableHeader>
      <TableBody
        items={tenants}
        renderEmptyState={() => (
          <StateView
            kind="empty"
            title={t("tenants.empty")}
            description={t("tenants.emptyText")}
          />
        )}
      >
        {(tenant) => {
          const { organization } = tenant
          const trialEnds = organization.trialEndsAt
          return (
            <TableRow
              id={organization.id}
              href={`/platform/tenants/organizations/${organization.id}`}
            >
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{organization.name}</span>
                  <span className="text-muted-foreground">
                    {organization.slug}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="outline">{tenant.planName}</Badge>
              </TableCell>
              {trials ? null : (
                <TableCell>
                  <StatusBadge status={organization.status} />
                </TableCell>
              )}
              <TableCell>
                <div className="flex flex-col">
                  <span>{tenant.owner.name}</span>
                  <span className="text-muted-foreground">
                    {tenant.owner.email}
                  </span>
                </div>
              </TableCell>
              {trials ? (
                <TableCell>
                  {organization.setupCompleted
                    ? t("tenants.setupDone")
                    : t("tenants.setupPending")}
                </TableCell>
              ) : (
                <TableCell className="text-end tabular-nums">
                  {tenant.activeCenters}
                </TableCell>
              )}
              {trials ? null : (
                <TableCell className="text-end tabular-nums">
                  {limitText(tenant, t("unlimited"), locale)}
                </TableCell>
              )}
              <TableCell className="tabular-nums">
                {trials && trialEnds !== null ? (
                  <div className="flex flex-col">
                    <span>
                      {formatDaysFromNow(daysUntil(trialEnds, now), locale)}
                    </span>
                    <span className="text-muted-foreground">
                      {formatDay(trialEnds, locale)}
                    </span>
                  </div>
                ) : (
                  formatDay(organization.createdAt, locale)
                )}
              </TableCell>
            </TableRow>
          )
        }}
      </TableBody>
    </Table>
  )
}
