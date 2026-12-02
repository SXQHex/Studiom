import { useQuery } from "@tanstack/react-query"
import type { Tenant } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { LinkButton } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@workspace/ui/components/progress"
import { StateView } from "@workspace/ui/components/state-view"
import { Link } from "@workspace/ui/components/link"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { byTrialEnd, tenantsQuery } from "@/features/tenants/api/queries"
import { useLimitLabels } from "@/features/tenants/api/labels"
import { limitsNearlyFull } from "@/features/tenants/api/usage"
import {
  daysUntil,
  formatDay,
  formatDaysFromNow,
  formatMoney,
} from "@/lib/intl"
import { useNow } from "@/lib/use-now"

import { platformFigures, type PlatformFigures } from "../api/figures"
import { StatCard, StatCards } from "../components/stat-cards"

const tenantHref = (id: string) => `/platform/tenants/organizations/${id}`

/** Rows a card shows before "see all". */
const cardRows = 5

/** Platform › Genel bakış: the tenants at a glance and who needs a call. */
export function OverviewPage() {
  const { t } = useTranslation(["platform", "nav"])
  const query = useQuery(tenantsQuery())

  return (
    <PageBody>
      <PageHeader
        title={t("nav:platform.overview.pages.overview")}
        description={t("overview.description")}
      />
      <QueryState query={query}>
        {({ items }) => <Overview tenants={items} />}
      </QueryState>
    </PageBody>
  )
}

function Overview({ tenants }: { tenants: readonly Tenant[] }) {
  const figures = platformFigures(tenants)
  return (
    <>
      <Figures figures={figures} />
      <div className="grid grid-cols-1 gap-4 @5xl/main:grid-cols-2">
        <EndingTrials trials={byTrialEnd(figures.trials)} />
        <NearLimits tenants={tenants} />
      </div>
    </>
  )
}

function Figures({ figures }: { figures: PlatformFigures }) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const nearest = byTrialEnd(figures.trials)[0]?.organization.trialEndsAt
  const revenue =
    figures.monthlyRevenue.map((m) => formatMoney(m, locale)).join(" + ") ||
    formatMoney({ amountMinor: 0, currency: "TRY" }, locale)

  return (
    <StatCards>
      <StatCard
        label={t("overview.active")}
        value={String(figures.active)}
        hint={t("overview.activeHint", { count: figures.total })}
      />
      <StatCard
        label={t("overview.trials")}
        value={String(figures.trials.length)}
        hint={
          nearest === undefined || nearest === null
            ? t("overview.noTrials")
            : t("overview.trialsHint", {
                when: formatDaysFromNow(daysUntil(nearest, now), locale),
              })
        }
      />
      <StatCard
        label={t("overview.suspended")}
        value={String(figures.suspended.length)}
        hint={
          figures.suspended.length === 0
            ? t("overview.noSuspended")
            : figures.suspended.map((s) => s.organization.name).join(", ")
        }
      />
      <StatCard
        label={t("overview.revenue")}
        value={revenue}
        hint={t("overview.revenueHint")}
      />
    </StatCards>
  )
}

function EndingTrials({ trials }: { trials: readonly Tenant[] }) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("overview.endingTrials")}</h2>
        </CardTitle>
        <CardDescription>{t("overview.endingTrialsText")}</CardDescription>
      </CardHeader>
      <CardContent>
        {trials.length === 0 ? (
          <StateView kind="empty" title={t("overview.noTrials")} />
        ) : (
          <ul className="flex flex-col divide-y">
            {trials.slice(0, cardRows).map(({ organization, planName }) => (
              <li
                key={organization.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-col">
                  <Link
                    href={tenantHref(organization.id)}
                    className="truncate font-medium hover:underline"
                  >
                    {organization.name}
                  </Link>
                  <span className="text-muted-foreground">
                    {organization.setupCompleted
                      ? t("tenants.setupDone")
                      : t("overview.setupPending")}
                  </span>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge variant="outline">{planName}</Badge>
                  {organization.trialEndsAt === null ? null : (
                    <time
                      dateTime={organization.trialEndsAt}
                      title={formatDay(organization.trialEndsAt, locale)}
                      className="text-muted-foreground tabular-nums"
                    >
                      {formatDaysFromNow(
                        daysUntil(organization.trialEndsAt, now),
                        locale
                      )}
                    </time>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter>
        <LinkButton variant="outline" size="sm" href="/platform/tenants/trials">
          {t("overview.allTrials")}
        </LinkButton>
      </CardFooter>
    </Card>
  )
}

function NearLimits({ tenants }: { tenants: readonly Tenant[] }) {
  const { t } = useTranslation("platform")
  const limitLabels = useLimitLabels()
  const near = tenants
    .filter((tenant) => tenant.organization.status !== "suspended")
    .map((tenant) => ({ tenant, limits: limitsNearlyFull(tenant) }))
    .filter(({ limits }) => limits.length > 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("overview.nearLimits")}</h2>
        </CardTitle>
        <CardDescription>{t("overview.nearLimitsText")}</CardDescription>
      </CardHeader>
      <CardContent>
        {near.length === 0 ? (
          <StateView kind="empty" title={t("overview.noNearLimits")} />
        ) : (
          <ul className="flex flex-col divide-y">
            {near.slice(0, cardRows).map(({ tenant, limits }) => (
              <li
                key={tenant.organization.id}
                className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={tenantHref(tenant.organization.id)}
                    className="truncate font-medium hover:underline"
                  >
                    {tenant.organization.name}
                  </Link>
                  <Badge variant="outline">{tenant.planName}</Badge>
                </div>
                {limits.map(({ key, used, max }) => (
                  <Progress
                    key={key}
                    value={used}
                    maxValue={max}
                    valueLabel={`${used} / ${max}`}
                    className="gap-2"
                  >
                    <ProgressLabel className="font-normal text-muted-foreground">
                      {limitLabels[key]}
                    </ProgressLabel>
                    <ProgressValue />
                  </Progress>
                ))}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
