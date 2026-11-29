import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { StateView } from "@workspace/ui/components/state-view"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { overviewQuery, ownershipQuery } from "../api/admin"
import { useCurrentOrganization } from "../api/current"
import { ClosureCard, TransferCard } from "../components/ownership"

/**
 * Organizasyon › Organizasyon › Sahiplik ve kapatma: the owner hands the
 * organization over or closes it with a preview (ADR-003, owner only).
 */
export function OwnershipPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "organizations",
        page: "ownership",
      }}
    >
      <Ownership />
    </ManagementDrawnPage>
  )
}

function Ownership() {
  const { t } = useTranslation(["organization", "nav"])
  const { isOwner } = useCurrentOrganization()
  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.organizations.pages.ownership")}
        description={t("ownership.description")}
      />
      {isOwner ? (
        <OwnerView />
      ) : (
        <StateView
          kind="forbidden"
          title={t("ownership.ownerOnlyTitle")}
          description={t("ownership.ownerOnlyText")}
        />
      )}
    </PageBody>
  )
}

function OwnerView() {
  const { organizationId } = useCurrentOrganization()
  const query = useQuery(ownershipQuery(organizationId))
  const overview = useQuery(overviewQuery(organizationId))
  return (
    <QueryState query={query}>
      {(state) => (
        <div className="grid grid-cols-1 gap-4 @5xl/main:grid-cols-2">
          <TransferCard state={state} />
          <ClosureCard
            state={state}
            organizationName={overview.data?.name ?? ""}
          />
        </div>
      )}
    </QueryState>
  )
}
