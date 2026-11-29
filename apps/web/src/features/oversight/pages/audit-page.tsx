import { useTranslation } from "react-i18next"

import { CenterFilter } from "@/components/layouts/center-filter"
import { useCenterFilter } from "@/components/layouts/use-center-filter"
import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { AuditLog } from "../components/audit-log"

/**
 * Organizasyon › Gözetim › Denetim (T35): every center's log, the
 * organization's own actions and the access log of person reads (ADR-003).
 */
export function AuditPage() {
  return (
    <ManagementDrawnPage
      address={{ group: "organization", module: "oversight", page: "audit" }}
    >
      <OrganizationAudit />
    </ManagementDrawnPage>
  )
}

function OrganizationAudit() {
  const { t } = useTranslation(["oversight", "nav"])
  const { organizationId } = useCurrentOrganization()
  const centers = useCenterFilter(organizationId, { allowAll: true })
  const title = t("nav:organization.oversight.pages.audit")
  return (
    <PageBody>
      <PageHeader title={title} description={t("audit.description")} />
      <CenterFilter state={centers} allowAll />
      <AuditLog
        // A new center starts the filters from the first page.
        key={centers.centerId ?? "all"}
        organizationId={organizationId}
        centerId={centers.centerId}
        withAccess
        label={title}
      />
    </PageBody>
  )
}
