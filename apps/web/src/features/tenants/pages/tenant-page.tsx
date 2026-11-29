import { useQuery } from "@tanstack/react-query"
import {
  graceLimitDays,
  type TenantDetail,
} from "@workspace/contracts/platform"
import { ArrowLeftIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { LinkButton } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { ApiRequestError } from "@/lib/api/client"
import { daysUntil, formatDay, formatDaysFromNow } from "@/lib/intl"
import { useNow } from "@/lib/use-now"

import { tenantQuery } from "../api/queries"
import { CenterTable } from "../components/center-table"
import { PlanUsage } from "../components/plan-usage"
import { StatusBadge } from "../components/status-badge"
import { TenantActions } from "../components/tenant-actions"
import { TenantNotes } from "../components/tenant-notes"

/** Platform › Kiracılar › one organization: centers, plan and usage, owner, notes. */
export function TenantPage({ organizationId }: { organizationId: string }) {
  const { t } = useTranslation(["platform", "common"])
  const query = useQuery(tenantQuery(organizationId))

  if (
    query.error instanceof ApiRequestError &&
    query.error.code === "not_found"
  ) {
    return (
      <StateView
        kind="notFound"
        headingLevel={1}
        title={t("tenant.notFound")}
        description={t("common:notFound.description")}
      >
        <LinkButton variant="outline" href="/platform/tenants/organizations">
          {t("tenant.backToList")}
        </LinkButton>
      </StateView>
    )
  }

  return (
    <PageBody>
      <LinkButton
        variant="ghost"
        size="sm"
        href="/platform/tenants/organizations"
        className="-ms-2 self-start"
      >
        <ArrowLeftIcon data-icon="inline-start" className="rtl:rotate-180" />
        {t("tenant.backToList")}
      </LinkButton>
      <QueryState query={query}>
        {(detail) => <Tenant {...detail} />}
      </QueryState>
    </PageBody>
  )
}

function Tenant({
  tenant,
  centers,
  notes,
  subscription,
  suspension,
}: TenantDetail) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const { organization, owner } = tenant
  const trialEnds = organization.trialEndsAt

  return (
    <>
      <PageHeader
        title={organization.name}
        description={t("tenant.summary", {
          slug: organization.slug,
          opened: formatDay(organization.createdAt, locale),
        })}
      >
        <StatusBadge status={organization.status} />
        <Badge variant="outline">{tenant.planName}</Badge>
      </PageHeader>
      {suspension === null ? null : (
        <div
          role="note"
          className="flex flex-col gap-0.5 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm"
        >
          <span className="font-medium">
            {t("actions.suspendedBy", {
              name: suspension.byName,
              date: formatDay(suspension.at, locale),
            })}
          </span>
          <span>{suspension.reason}</span>
          <span className="text-muted-foreground">
            {t("actions.suspendedText")}
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 @5xl/main:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 @5xl/main:col-span-2">
          <Card className="pb-0">
            <CardHeader>
              <CardTitle>
                <h2>{t("tenant.centers")}</h2>
              </CardTitle>
              <CardDescription>
                {t("tenant.centersText", { count: tenant.activeCenters })}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <CenterTable centers={centers} label={t("tenant.centers")} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{t("tenant.notes")}</h2>
              </CardTitle>
              <CardDescription>{t("tenant.notesText")}</CardDescription>
            </CardHeader>
            <CardContent>
              <TenantNotes organizationId={organization.id} notes={notes} />
            </CardContent>
          </Card>
        </div>
        {/* On a phone the plan and the account come first: they are the summary. */}
        <div className="order-first flex min-w-0 flex-col gap-4 @5xl/main:order-none">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{t("tenant.planAndUsage")}</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <PlanUsage tenant={tenant} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{t("tenant.account")}</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
                <dt className="text-muted-foreground">{t("tenant.owner")}</dt>
                <dd className="flex min-w-0 flex-col">
                  <span className="flex flex-wrap items-center gap-2">
                    {owner.name}
                    {owner.status === "invited" ? (
                      <Badge variant="outline">{t("tenant.invited")}</Badge>
                    ) : null}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {owner.email}
                  </span>
                </dd>
                <dt className="text-muted-foreground">{t("tenant.setup")}</dt>
                <dd>
                  {organization.setupCompleted
                    ? t("tenants.setupDone")
                    : t("tenants.setupPending")}
                </dd>
                {trialEnds === null ? null : (
                  <>
                    <dt className="text-muted-foreground">
                      {t("tenants.columns.trialEnds")}
                    </dt>
                    <dd>
                      <time dateTime={trialEnds}>
                        {formatDaysFromNow(daysUntil(trialEnds, now), locale)},{" "}
                        {formatDay(trialEnds, locale)}
                      </time>
                    </dd>
                  </>
                )}
                {subscription === null ||
                subscription.status === "trialing" ? null : (
                  <>
                    <dt className="text-muted-foreground">
                      {t("subscriptions.periodEnds")}
                    </dt>
                    <dd>
                      <time dateTime={subscription.periodEndsAt}>
                        {formatDay(subscription.periodEndsAt, locale)}
                      </time>
                      {subscription.status === "past_due" ? (
                        <Badge variant="destructive" className="ms-2">
                          {t("subscriptions.status.past_due")}
                        </Badge>
                      ) : null}
                    </dd>
                  </>
                )}
                {subscription === null ||
                subscription.graceDays === 0 ? null : (
                  <>
                    <dt className="text-muted-foreground">
                      {t("actions.graceGiven")}
                    </dt>
                    <dd className="tabular-nums">
                      {t("actions.graceUsed", {
                        used: subscription.graceDays,
                        max: graceLimitDays,
                      })}
                    </dd>
                  </>
                )}
              </dl>
              <TenantActions
                tenant={tenant}
                subscription={subscription}
                suspension={suspension}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
