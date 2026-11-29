import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { policiesQuery } from "../api/queries"
import { PolicyForm } from "../components/policy-form"

/**
 * Organizasyon › Tanımlar › Politikalar: the booking defaults of every center.
 * Each change is a version and applies to new bookings only. Security rules
 * live under Organizasyon › Güvenlik (T37).
 */
export function PoliciesPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "definitions",
        page: "policies",
      }}
    >
      <Policies />
    </ManagementDrawnPage>
  )
}

function Policies() {
  const { t } = useTranslation(["organization", "nav"])
  const { organizationId } = useCurrentOrganization()
  const query = useQuery(policiesQuery(organizationId))

  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.definitions.pages.policies")}
        description={t("policies.description")}
      />
      <QueryState query={query}>
        {(policies) => (
          <PolicyForm
            // A new version starts the form from what is now in force.
            key={policies.versions[0]?.version ?? 0}
            policies={policies}
          />
        )}
      </QueryState>
    </PageBody>
  )
}
