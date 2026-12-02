import { useQuery } from "@tanstack/react-query"
import {
  exceptionKind,
  type ExceptionKind,
} from "@workspace/contracts/oversight"
import { useDeferredValue, useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Card, CardContent } from "@workspace/ui/components/card"

import { CenterFilter } from "@/components/layouts/center-filter"
import { useCenterFilter } from "@/components/layouts/use-center-filter"
import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"
import { useNow } from "@/lib/use-now"

import { exceptionRowsQuery, sinceDays } from "../api/queries"
import { ExceptionFeed } from "../components/exception-feed"
import { ChoiceFilter, SearchFilter, Segment } from "../components/filters"
import {
  periods,
  useOversightLabels,
  usePeriodLabels,
  type Period,
} from "../components/labels"

/**
 * Organizasyon › Gözetim › İstisnalar (T33): discounts, free rights, credit and
 * debt corrections, refunds, late attendance and prices far from the suggested
 * one. Nothing waits for approval; the feed makes them visible (ADR-003).
 */
export function ExceptionsPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "oversight",
        page: "exceptions",
      }}
    >
      <Exceptions />
    </ManagementDrawnPage>
  )
}

function Exceptions() {
  const { t } = useTranslation(["oversight", "nav"])
  const { organizationId } = useCurrentOrganization()
  const labels = useOversightLabels()
  const periodLabel = usePeriodLabels()
  const now = useNow()
  const centers = useCenterFilter(organizationId, { allowAll: true })
  const [kind, setKind] = useState<ExceptionKind | undefined>()
  const [period, setPeriod] = useState<Period>(30)
  const [person, setPerson] = useState("")
  const personQuery = useDeferredValue(person.trim())
  const title = t("nav:organization.oversight.pages.exceptions")
  const query = useQuery(
    exceptionRowsQuery({
      organizationId,
      ...(centers.centerId === undefined ? {} : { centerId: centers.centerId }),
      ...(kind === undefined ? {} : { kind }),
      ...(personQuery === "" ? {} : { person: personQuery }),
      ...(period === 0 ? {} : { from: sinceDays(now, period) }),
    })
  )

  return (
    <PageBody>
      <PageHeader title={title} description={t("exceptions.description")} />
      <div className="flex flex-wrap items-end gap-3">
        <CenterFilter state={centers} allowAll />
        <ChoiceFilter
          label={t("filters.kind")}
          all={t("filters.allKinds")}
          value={kind}
          options={exceptionKind.options.map((id) => ({
            id,
            label: labels.exception[id],
          }))}
          onChange={setKind}
        />
        <SearchFilter
          id="exceptions-person"
          label={t("filters.person")}
          placeholder={t("filters.personPlaceholder")}
          value={person}
          onChange={setPerson}
        />
        <Segment
          label={t("filters.period")}
          value={period}
          options={periods.map((id) => ({ id, label: periodLabel[id] }))}
          onChange={setPeriod}
        />
      </div>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items, total }) => (
              <>
                <Status className="block border-b px-4 py-3 text-sm text-muted-foreground tabular-nums">
                  {t("exceptions.count", { count: total })}
                </Status>
                <ExceptionFeed
                  rows={items}
                  label={title}
                  showCenter={centers.centerId === undefined}
                />
              </>
            )}
          </QueryState>
        </CardContent>
      </Card>
    </PageBody>
  )
}
