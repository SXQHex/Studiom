import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { StateView } from "@workspace/ui/components/state-view"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { securityQuery } from "../api/admin"
import { useCurrentOrganization } from "../api/current"
import { useChangedLine } from "../components/labels"
import { SecurityForm } from "../components/security-form"

/**
 * Organizasyon › Organizasyon › Güvenlik: MFA, session length and sign-in
 * methods. The module is open to both roles (ADR-002), the content only to
 * the owner (ADR-003).
 */
export function SecurityPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "organizations",
        page: "security",
      }}
    >
      <Security />
    </ManagementDrawnPage>
  )
}

function Security() {
  const { t } = useTranslation(["organization", "nav"])
  const { isOwner } = useCurrentOrganization()
  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.organizations.pages.security")}
        description={t("security.description")}
      />
      {isOwner ? (
        <OwnerSecurity />
      ) : (
        <StateView
          kind="forbidden"
          title={t("security.ownerOnlyTitle")}
          description={t("security.ownerOnlyText")}
        />
      )}
    </PageBody>
  )
}

function OwnerSecurity() {
  const { organizationId } = useCurrentOrganization()
  const query = useQuery(securityQuery(organizationId))
  const changed = useChangedLine()
  return (
    <QueryState query={query}>
      {(settings) => (
        <SecurityForm settings={settings} savedLine={changed(settings)} />
      )}
    </QueryState>
  )
}
