import type { Report } from "@workspace/contracts/oversight"
import type { Money } from "@workspace/contracts/primitives"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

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

import { formatMoney } from "@/lib/intl"

import { useAmounts, usePercent } from "./labels"

/** One headline number with what it counts under it. */
function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <Card className="gap-1 py-4">
      <CardContent className="flex flex-col gap-1 px-4">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-xl font-semibold tabular-nums">{value}</span>
        {hint === undefined ? null : (
          <span className="text-xs text-muted-foreground tabular-nums">
            {hint}
          </span>
        )}
      </CardContent>
    </Card>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <Card className="pb-0">
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-0">{children}</CardContent>
    </Card>
  )
}

/**
 * Weekly sales of one currency: a single series, so no legend; each bar names
 * its week and amount for hover, touch and screen readers alike.
 */
function WeekBars({
  weeks,
  currency,
  label,
}: {
  weeks: Report["weeks"]
  currency: Money["currency"]
  label: string
}) {
  const { i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? i18n.language
  const day = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
  const values = weeks.map(
    (w) => w.sales.find((m) => m.currency === currency)?.amountMinor ?? 0
  )
  const max = Math.max(1, ...values)
  return (
    <figure className="flex flex-col gap-2 px-6 pb-6">
      <figcaption className="sr-only">{label}</figcaption>
      <ol className="flex h-40 items-end gap-0.5 border-b" aria-label={label}>
        {weeks.map((w, index) => {
          const value = values[index] ?? 0
          const text = `${day.format(new Date(w.weekStart))}: ${formatMoney(
            { amountMinor: value, currency },
            locale
          )}`
          return (
            <li
              key={w.weekStart}
              className="group relative flex h-full flex-1 items-end"
              title={text}
            >
              <span className="sr-only">{text}</span>
              <span
                aria-hidden
                className="w-full rounded-t-[4px] bg-primary/80 group-hover:bg-primary"
                style={{
                  blockSize: `${Math.max(value > 0 ? 2 : 0, (value / max) * 100)}%`,
                }}
              />
            </li>
          )
        })}
      </ol>
      <div
        className="flex justify-between text-xs text-muted-foreground tabular-nums"
        aria-hidden
      >
        <span>
          {weeks[0] ? day.format(new Date(weeks[0].weekStart)) : null}
        </span>
        <span>
          {weeks.at(-1)
            ? day.format(new Date(weeks.at(-1)?.weekStart ?? ""))
            : null}
        </span>
      </div>
    </figure>
  )
}

/** A share as a thin bar with its percent beside it. */
function RateBar({ rate }: { rate: number }) {
  const percent = usePercent()
  return (
    <span className="flex items-center gap-2">
      <span
        className="h-2 w-24 overflow-hidden rounded-full bg-muted"
        aria-hidden
      >
        <span
          className="block h-full rounded-full bg-primary"
          style={{ inlineSize: `${Math.round(rate * 100)}%` }}
        />
      </span>
      <span className="tabular-nums">{percent(rate)}</span>
    </span>
  )
}

/**
 * Raporlar (T35): the plan decides what shows (ADR-010). Every plan gets
 * sales, collections, debts, occupancy and attendance; advanced adds
 * teachers and prospects; consolidated sets the centers side by side.
 * Parts the plan lacks are left out, not locked (ADR-002).
 */
export function ReportView({ report }: { report: Report }) {
  const { t } = useTranslation("oversight")
  const amounts = useAmounts()
  const percent = usePercent()
  const { totals } = report
  const currencies = [
    ...new Set(report.weeks.flatMap((w) => w.sales.map((m) => m.currency))),
  ]

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          label={t("reports.sales")}
          value={amounts(totals.sales)}
          hint={t("reports.salesCount", { count: totals.salesCount })}
        />
        <Stat
          label={t("reports.collected")}
          value={amounts(totals.collected)}
        />
        <Stat
          label={t("reports.openDebt")}
          value={amounts(totals.openDebt)}
          hint={t("reports.debtCount", { count: totals.openDebtCount })}
        />
        <Stat
          label={t("reports.occupancy")}
          value={percent(totals.occupancy)}
          hint={t("reports.sessions", { count: totals.sessions })}
        />
        <Stat
          label={t("reports.attendance")}
          value={percent(totals.attendance)}
        />
        <Stat
          label={t("reports.members")}
          value={String(totals.activeMembers)}
        />
      </div>

      {report.centers ? (
        <Section
          title={t("reports.centersTitle")}
          description={t("reports.centersText")}
        >
          <Table
            aria-label={t("reports.centersTitle")}
            className="min-w-[44rem]"
          >
            <TableHeader>
              <TableHead isRowHeader>{t("reports.columns.center")}</TableHead>
              <TableHead className="text-end">{t("reports.sales")}</TableHead>
              <TableHead className="text-end">
                {t("reports.collected")}
              </TableHead>
              <TableHead className="text-end">
                {t("reports.openDebt")}
              </TableHead>
              <TableHead>{t("reports.occupancy")}</TableHead>
              <TableHead>{t("reports.attendance")}</TableHead>
              <TableHead className="text-end">{t("reports.members")}</TableHead>
            </TableHeader>
            <TableBody
              items={report.centers.map((c) => ({ ...c, id: c.centerId }))}
            >
              {(c) => (
                <TableRow id={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-end tabular-nums">
                    {amounts(c.sales)}
                  </TableCell>
                  <TableCell className="text-end tabular-nums">
                    {amounts(c.collected)}
                  </TableCell>
                  <TableCell className="text-end tabular-nums">
                    {amounts(c.openDebt)}
                  </TableCell>
                  <TableCell>
                    <RateBar rate={c.occupancy} />
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {percent(c.attendance)}
                  </TableCell>
                  <TableCell className="text-end tabular-nums">
                    {c.activeMembers}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section
          title={t("reports.weeksTitle")}
          description={t("reports.weeksText")}
        >
          {currencies.length === 0 ? (
            <StateView kind="empty" title={t("reports.noSales")} />
          ) : (
            currencies.map((currency) => (
              <WeekBars
                key={currency}
                weeks={report.weeks}
                currency={currency}
                label={t("reports.weeksLabel", { currency })}
              />
            ))
          )}
        </Section>
        <Section
          title={t("reports.packagesTitle")}
          description={t("reports.packagesText")}
        >
          <Table aria-label={t("reports.packagesTitle")}>
            <TableHeader>
              <TableHead isRowHeader>{t("reports.columns.package")}</TableHead>
              <TableHead className="text-end">
                {t("reports.columns.count")}
              </TableHead>
              <TableHead className="text-end">{t("reports.sales")}</TableHead>
            </TableHeader>
            <TableBody
              items={report.packages.map((p) => ({ ...p, id: p.templateId }))}
              renderEmptyState={() => (
                <StateView kind="empty" title={t("reports.noSales")} />
              )}
            >
              {(p) => (
                <TableRow id={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell className="text-end tabular-nums">
                    {p.count}
                  </TableCell>
                  <TableCell className="text-end tabular-nums">
                    {amounts(p.sales)}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Section>
      </div>

      <Section
        title={t("reports.disciplinesTitle")}
        description={t("reports.disciplinesText")}
      >
        <Table
          aria-label={t("reports.disciplinesTitle")}
          className="min-w-[36rem]"
        >
          <TableHeader>
            <TableHead isRowHeader>{t("reports.columns.discipline")}</TableHead>
            <TableHead className="text-end">
              {t("reports.columns.sessions")}
            </TableHead>
            <TableHead>{t("reports.occupancy")}</TableHead>
            <TableHead className="text-end">
              {t("reports.attendance")}
            </TableHead>
          </TableHeader>
          <TableBody
            items={report.disciplines.map((d) => ({
              ...d,
              id: d.disciplineId,
            }))}
            renderEmptyState={() => (
              <StateView kind="empty" title={t("reports.noSessions")} />
            )}
          >
            {(d) => (
              <TableRow id={d.id}>
                <TableCell className="font-medium">{d.name}</TableCell>
                <TableCell className="text-end tabular-nums">
                  {d.sessions}
                </TableCell>
                <TableCell>
                  <RateBar rate={d.occupancy} />
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  {percent(d.attendance)}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>

      {report.instructors ? (
        <Section
          title={t("reports.instructorsTitle")}
          description={t("reports.instructorsText")}
        >
          <Table
            aria-label={t("reports.instructorsTitle")}
            className="min-w-[36rem]"
          >
            <TableHeader>
              <TableHead isRowHeader>
                {t("reports.columns.instructor")}
              </TableHead>
              <TableHead className="text-end">
                {t("reports.columns.sessions")}
              </TableHead>
              <TableHead>{t("reports.occupancy")}</TableHead>
              <TableHead className="text-end">
                {t("reports.attendance")}
              </TableHead>
            </TableHeader>
            <TableBody
              items={report.instructors.map((i) => ({ ...i, id: i.personId }))}
              renderEmptyState={() => (
                <StateView kind="empty" title={t("reports.noSessions")} />
              )}
            >
              {(i) => (
                <TableRow id={i.id}>
                  <TableCell className="font-medium">{i.name}</TableCell>
                  <TableCell className="text-end tabular-nums">
                    {i.sessions}
                  </TableCell>
                  <TableCell>
                    <RateBar rate={i.occupancy} />
                  </TableCell>
                  <TableCell className="text-end tabular-nums">
                    {percent(i.attendance)}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Section>
      ) : null}

      {report.leads ? (
        <Section
          title={t("reports.leadsTitle")}
          description={t("reports.leadsText")}
        >
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-6 pb-6 sm:grid-cols-4">
            {(
              [
                [t("reports.leads.total"), report.leads.total],
                [t("reports.leads.open"), report.leads.open],
                [t("reports.leads.trialOffered"), report.leads.trialOffered],
                [t("reports.leads.converted"), report.leads.converted],
                [t("reports.leads.lost"), report.leads.lost],
                [t("reports.leads.publicForm"), report.leads.publicForm],
                [t("reports.leads.manual"), report.leads.manual],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="flex flex-col">
                <dt className="text-sm text-muted-foreground">{key}</dt>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>
      ) : null}
    </>
  )
}
