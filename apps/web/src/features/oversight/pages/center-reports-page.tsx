import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { reportQuery } from "../api/queries"
import { usePeriodSegment } from "../components/period-segment"
import { ReportView } from "../components/report-view"

/** Merkez › Merkez › Raporlar (T35): this center's report, as the plan allows. */
export function CenterReportsPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation(["oversight", "nav"])
  const { days, segment } = usePeriodSegment()
  const query = useQuery(
    reportQuery({
      organizationId: scope.organizationId,
      centerId: scope.center.id,
      days,
    })
  )
  return (
    <PageBody>
      <PageHeader
        title={t("nav:center.centers.pages.reports")}
        description={t("reports.centerDescription")}
      />
      {segment}
      <QueryState query={query}>
        {(report) => <ReportView report={report} />}
      </QueryState>
    </PageBody>
  )
}
