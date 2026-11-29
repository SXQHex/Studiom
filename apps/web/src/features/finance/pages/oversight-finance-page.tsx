import { useQuery } from "@tanstack/react-query"
import type { ReportPeriod } from "@workspace/contracts/oversight"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { CenterFilter } from "@/components/layouts/center-filter"
import { useCenterFilter } from "@/components/layouts/use-center-filter"
import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"
import { formatDay, formatMoney } from "@/lib/intl"

import { financeOverviewQuery } from "../api/oversight"

/**
 * Organizasyon › Gözetim › Finans (T34): one center's collections and open
 * debts, read-only. Money is taken at the center (ADR-023).
 */
export function OversightFinancePage() {
  return (
    <ManagementDrawnPage
      address={{ group: "organization", module: "oversight", page: "finance" }}
    >
      <OversightFinance />
    </ManagementDrawnPage>
  )
}

function OversightFinance() {
  const { t, i18n } = useTranslation(["oversight", "nav"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { organizationId } = useCurrentOrganization()
  const centers = useCenterFilter(organizationId, { allowAll: false })
  const [days, setDays] = useState<ReportPeriod>(30)
  const centerId = centers.centerId ?? ""
  const query = useQuery({
    ...financeOverviewQuery({ organizationId, centerId, days }),
    enabled: centerId !== "",
  })
  const method = {
    cash: t("finance.method.cash"),
    card: t("finance.method.card"),
    transfer: t("finance.method.transfer"),
  }

  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.oversight.pages.finance")}
        description={t("finance.description")}
      />
      <div className="flex flex-wrap items-end gap-3">
        <CenterFilter state={centers} allowAll={false} />
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium" aria-hidden>
            {t("filters.period")}
          </span>
          <ToggleGroup
            aria-label={t("filters.period")}
            variant="outline"
            spacing={0}
            size="sm"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[String(days)]}
            onSelectionChange={(keys) => {
              setDays(keys.has("90") ? 90 : 30)
            }}
          >
            <ToggleGroupItem id="30">{t("reports.last30")}</ToggleGroupItem>
            <ToggleGroupItem id="90">{t("reports.last90")}</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>
      {centerId === "" ? null : (
        <QueryState query={query}>
          {({ payments, debts }) => (
            <>
              <Card className="pb-0">
                <CardHeader>
                  <CardTitle>
                    <h2>{t("finance.paymentsTitle")}</h2>
                  </CardTitle>
                  <CardDescription>
                    {t("finance.paymentsText", { count: payments.length })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                  <Table
                    aria-label={t("finance.paymentsTitle")}
                    className="min-w-[40rem]"
                  >
                    <TableHeader>
                      <TableHead>{t("finance.columns.date")}</TableHead>
                      <TableHead isRowHeader>
                        {t("finance.columns.member")}
                      </TableHead>
                      <TableHead>{t("finance.columns.package")}</TableHead>
                      <TableHead>{t("finance.columns.method")}</TableHead>
                      <TableHead className="text-end">
                        {t("finance.columns.amount")}
                      </TableHead>
                    </TableHeader>
                    <TableBody
                      items={payments}
                      renderEmptyState={() => (
                        <StateView
                          kind="empty"
                          title={t("finance.noPayments")}
                        />
                      )}
                    >
                      {(p) => (
                        <TableRow id={p.id}>
                          <TableCell className="tabular-nums">
                            {formatDay(p.paidAt, locale)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {p.personName}
                          </TableCell>
                          <TableCell>{p.packageName}</TableCell>
                          <TableCell>
                            <span className="flex flex-wrap items-center gap-1.5">
                              {method[p.method]}
                              {p.kind === "refund" ? (
                                <Badge variant="outline">
                                  {t("finance.refund")}
                                </Badge>
                              ) : null}
                            </span>
                          </TableCell>
                          <TableCell className="text-end tabular-nums">
                            {formatMoney(
                              p.kind === "refund"
                                ? {
                                    ...p.amount,
                                    amountMinor: -p.amount.amountMinor,
                                  }
                                : p.amount,
                              locale
                            )}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
              <Card className="pb-0">
                <CardHeader>
                  <CardTitle>
                    <h2>{t("finance.debtsTitle")}</h2>
                  </CardTitle>
                  <CardDescription>
                    {t("finance.debtsText", { count: debts.length })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                  <Table
                    aria-label={t("finance.debtsTitle")}
                    className="min-w-[36rem]"
                  >
                    <TableHeader>
                      <TableHead isRowHeader>
                        {t("finance.columns.member")}
                      </TableHead>
                      <TableHead>{t("finance.columns.package")}</TableHead>
                      <TableHead>{t("finance.columns.due")}</TableHead>
                      <TableHead className="text-end">
                        {t("finance.columns.amount")}
                      </TableHead>
                    </TableHeader>
                    <TableBody
                      items={debts}
                      renderEmptyState={() => (
                        <StateView kind="empty" title={t("finance.noDebts")} />
                      )}
                    >
                      {(d) => (
                        <TableRow id={d.id}>
                          <TableCell className="font-medium">
                            {d.personName}
                          </TableCell>
                          <TableCell>{d.packageName}</TableCell>
                          <TableCell>
                            <span className="flex flex-wrap items-center gap-1.5 tabular-nums">
                              {formatDay(`${d.dueOn}T12:00:00Z`, locale)}
                              {d.overdue ? (
                                <Badge variant="destructive">
                                  {t("finance.overdue")}
                                </Badge>
                              ) : null}
                            </span>
                          </TableCell>
                          <TableCell className="text-end tabular-nums">
                            {formatMoney(d.amount, locale)}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}
        </QueryState>
      )}
    </PageBody>
  )
}
