import { useQuery } from "@tanstack/react-query"
import type { PlanId } from "@workspace/contracts/plan"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { plansQuery } from "@/features/capabilities/api/queries"
import { tenantsQuery } from "@/features/tenants/api/queries"

import { latestPlans, planReleasesQuery } from "../api/plans"
import { PlanSheet } from "../components/plan-sheet"
import { PlanTable } from "../components/plan-table"

/** Platform › Abonelik › Planlar ve fiyatlar: limits, prices and features, versioned. */
export function PlansPage() {
  const { t } = useTranslation(["platform", "nav"])
  const plans = useQuery(plansQuery)
  const releases = useQuery(planReleasesQuery)
  const tenants = useQuery(tenantsQuery())
  const [openId, setOpenId] = useState<PlanId | null>(null)
  const title = t("nav:platform.subscriptions.pages.plans")
  const versions = plans.data?.items ?? []
  const latest = latestPlans(versions)

  return (
    <PageBody>
      <PageHeader title={title} description={t("plans.description")} />
      {/* The impact preview counts organizations, so nothing opens until they load. */}
      <QueryState query={plans}>
        {() => (
          <QueryState query={tenants}>
            {({ items }) => (
              <>
                <Card className="py-0">
                  <CardContent className="px-0">
                    <PlanTable
                      plans={latest}
                      releases={releases.data?.items ?? []}
                      tenants={items}
                      label={title}
                      onOpen={setOpenId}
                    />
                  </CardContent>
                </Card>
                <PlanSheet
                  plan={latest.find((p) => p.id === openId)}
                  versions={versions}
                  releases={releases.data?.items ?? []}
                  tenants={items}
                  onClose={() => {
                    setOpenId(null)
                  }}
                />
              </>
            )}
          </QueryState>
        )}
      </QueryState>
    </PageBody>
  )
}
