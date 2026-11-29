import { useQuery } from "@tanstack/react-query"
import type { OrganizationOverview } from "@workspace/contracts/organization-admin"
import { limitKeys } from "@workspace/contracts/plan"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button, LinkButton } from "@workspace/ui/components/button"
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

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { limit } from "@/features/capabilities/api/capabilities"
import { daysUntil, formatDay, formatDaysFromNow } from "@/lib/intl"
import { useNow } from "@/lib/use-now"

import { useCurrentOrganization } from "../api/current"
import { overviewQuery } from "../api/admin"
import { useOrganizationLabels } from "../components/labels"
import { SetupWizard } from "../components/setup-wizard"
import { StatCard, StatCards } from "../components/stat-cards"

const base = "/management/organization"

/** Where each setup step is done. */
const stepHref = {
  profile: `${base}/organizations/profile`,
  center: `${base}/organizations/centers`,
  disciplines: `${base}/definitions/disciplines`,
  templates: `${base}/definitions/packages`,
  documents: `${base}/definitions/documents`,
} as const

/**
 * Organizasyon › Organizasyon › Genel bakış: the organization at a glance. Until
 * setup is finished the owner sees the wizard once and then "Kurulumu tamamla"
 * (ADR-004).
 */
export function OverviewPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "organizations",
        page: "overview",
      }}
    >
      <Overview />
    </ManagementDrawnPage>
  )
}

function Overview() {
  const { t } = useTranslation(["organization", "nav"])
  const { organizationId, isOwner } = useCurrentOrganization()
  const query = useQuery(overviewQuery(organizationId))
  // The wizard opens by itself once per visit while setup is unfinished.
  const [wizard, setWizard] = useState<boolean | null>(null)
  const setupOpen = query.data?.setupCompleted === false && isOwner

  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.organizations.pages.overview")}
        description={t("overview.description")}
      >
        {setupOpen ? (
          <Button
            onPress={() => {
              setWizard(true)
            }}
          >
            {t("overview.completeSetup")}
          </Button>
        ) : null}
      </PageHeader>
      <QueryState query={query}>
        {(overview) => (
          <>
            <Figures overview={overview} />
            <div className="grid grid-cols-1 gap-4 @5xl/main:grid-cols-2">
              {overview.setupCompleted ? null : <Setup overview={overview} />}
              <Usage />
            </div>
            {setupOpen ? (
              <SetupWizard
                overview={overview}
                isOpen={wizard ?? true}
                onOpenChange={setWizard}
              />
            ) : null}
          </>
        )}
      </QueryState>
    </PageBody>
  )
}

function Figures({ overview }: { overview: OrganizationOverview }) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const trial = overview.trialEndsAt
  return (
    <StatCards>
      <StatCard
        label={t("overview.centers")}
        value={String(overview.activeCenters)}
        hint={
          trial
            ? t("overview.trialEnds", {
                when: formatDaysFromNow(daysUntil(trial, now), locale),
                date: formatDay(trial, locale),
              })
            : t("overview.centersHint")
        }
      />
      <StatCard
        label={t("overview.members")}
        value={String(overview.activeMembers)}
        hint={t("overview.membersHint")}
      />
      <StatCard
        label={t("overview.sessions")}
        value={String(overview.upcomingSessions)}
        hint={t("overview.sessionsHint")}
      />
      <StatCard
        label={t("overview.waiting")}
        value={String(overview.openApplications + overview.pendingRequests)}
        hint={t("overview.waitingHint", {
          applications: overview.openApplications,
          requests: overview.pendingRequests,
        })}
      />
    </StatCards>
  )
}

function Setup({ overview }: { overview: OrganizationOverview }) {
  const { t } = useTranslation("organization")
  const labels = useOrganizationLabels()
  const done = overview.steps.filter((s) => s.done).length
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("overview.setupTitle")}</h2>
        </CardTitle>
        <CardDescription>
          {t("overview.setupText", { done, total: overview.steps.length })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {overview.steps.map((step) => (
            <li
              key={step.key}
              className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
            >
              <span>{labels.step[step.key]}</span>
              {step.done ? (
                <Badge variant="secondary">{t("overview.stepDone")}</Badge>
              ) : (
                <LinkButton
                  variant="outline"
                  size="sm"
                  href={stepHref[step.key]}
                >
                  {t("overview.stepOpen")}
                </LinkButton>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function Usage() {
  const { t } = useTranslation("organization")
  const labels = useOrganizationLabels()
  const { capabilities } = useCurrentOrganization()
  if (!capabilities) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("overview.usageTitle")}</h2>
        </CardTitle>
        <CardDescription>
          {t("overview.usageText", { plan: capabilities.plan.name })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {limitKeys.map((key) => {
          const state = limit(capabilities, key)
          return (
            <Progress
              key={key}
              value={state.max === null ? 0 : state.used}
              maxValue={state.max ?? 1}
              valueLabel={
                state.max === null
                  ? t("overview.unlimited", { used: state.used })
                  : t("overview.usedOf", { used: state.used, max: state.max })
              }
            >
              <ProgressLabel>{labels.limit[key]}</ProgressLabel>
              <ProgressValue />
            </Progress>
          )
        })}
      </CardContent>
      <CardFooter>
        <LinkButton
          variant="outline"
          size="sm"
          href={`${base}/organizations/billing`}
        >
          {t("overview.toBilling")}
        </LinkButton>
      </CardFooter>
    </Card>
  )
}
