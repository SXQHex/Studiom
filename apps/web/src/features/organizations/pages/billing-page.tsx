import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { plansQuery } from "@/features/capabilities/api/queries"

import { billingQuery } from "../api/admin"
import { useCurrentOrganization } from "../api/current"
import {
  BillingProfileForm,
  InvoiceTable,
  PlanCard,
  UpgradeCard,
} from "../components/billing"

/**
 * Organizasyon › Organizasyon › Abonelik ve faturalar: usage and limits, what
 * an upgrade opens and the invoices. The org. manager reads; only the owner
 * changes the billing profile (ADR-003). The plan itself changes through the
 * platform (ADR-003, Platform).
 */
export function BillingPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "organizations",
        page: "billing",
      }}
    >
      <Billing />
    </ManagementDrawnPage>
  )
}

function Billing() {
  const { t } = useTranslation(["organization", "nav"])
  const { organizationId, isOwner, capabilities } = useCurrentOrganization()
  const query = useQuery(billingQuery(organizationId))
  const plans = useQuery(plansQuery)

  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.organizations.pages.billing")}
        description={
          isOwner ? t("billing.description") : t("billing.descriptionManager")
        }
      />
      <QueryState query={query}>
        {(billing) => (
          <>
            <div className="grid grid-cols-1 gap-4 @5xl/main:grid-cols-2">
              {capabilities ? (
                <PlanCard billing={billing} capabilities={capabilities} />
              ) : null}
              {capabilities && plans.data ? (
                <UpgradeCard
                  current={capabilities.plan}
                  plans={plans.data.items}
                />
              ) : null}
            </div>
            <InvoiceTable billing={billing} />
            <BillingProfileForm profile={billing.profile} canEdit={isOwner} />
          </>
        )}
      </QueryState>
    </PageBody>
  )
}
