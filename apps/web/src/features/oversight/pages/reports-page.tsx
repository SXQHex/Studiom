import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { CenterFilter } from "@/components/layouts/center-filter"
import { useCenterFilter } from "@/components/layouts/use-center-filter"
import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { reportQuery } from "../api/queries"
import { usePeriodSegment } from "../components/period-segment"
import { ReportView } from "../components/report-view"

/**
 * Organizasyon › Gözetim › Raporlar (T35): every center summed, or one. On
 * Business the centers also stand side by side (consolidated reports).
 */
export function ReportsPage() {
  return (
    <ManagementDrawnPage
      address={{ group: "organization", module: "oversight", page: "reports" }}
    >
      <OrganizationReports />
    </ManagementDrawnPage>
  )
}

function OrganizationReports() {
  const { t } = useTranslation(["oversight", "nav"])
  const { organizationId } = useCurrentOrganization()
  const centers = useCenterFilter(organizationId, { allowAll: true })
  const { days, segment } = usePeriodSegment()
  const query = useQuery(
    reportQuery({
      organizationId,
      days,
      ...(centers.centerId === undefined ? {} : { centerId: centers.centerId }),
    })
  )
  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.oversight.pages.reports")}
        description={t("reports.description")}
      />
      <div className="flex flex-wrap items-end gap-3">
        <CenterFilter state={centers} allowAll />
        {segment}
      </div>
      <QueryState query={query}>
        {(report) => <ReportView report={report} />}
      </QueryState>
    </PageBody>
  )
}
