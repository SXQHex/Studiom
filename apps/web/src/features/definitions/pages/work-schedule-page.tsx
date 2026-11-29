import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"
import { formatCalendarDate } from "@/lib/calendar-date"

import { workScheduleQuery } from "../api/queries"
import { useChangedLine } from "../components/labels"
import { WorkScheduleForm } from "../components/work-schedule-form"

/**
 * Organizasyon › Tanımlar › Çalışma takvimi: the default week of every center
 * and the days they all close. A center adds its own closures (T39).
 */
export function WorkSchedulePage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "definitions",
        page: "workSchedule",
      }}
    >
      <WorkSchedule />
    </ManagementDrawnPage>
  )
}

function WorkSchedule() {
  const { t, i18n } = useTranslation(["organization", "nav"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { organizationId } = useCurrentOrganization()
  const query = useQuery(workScheduleQuery(organizationId))
  const changed = useChangedLine()

  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.definitions.pages.workSchedule")}
        description={t("workSchedule.description")}
      />
      <QueryState query={query}>
        {(schedule) => (
          <WorkScheduleForm
            schedule={schedule}
            formatDate={(date) => formatCalendarDate(date, locale, "full")}
            savedLine={changed(schedule)}
          />
        )}
      </QueryState>
    </PageBody>
  )
}
