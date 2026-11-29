import type { Application } from "@workspace/contracts/organization-admin"
import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { applicationsQuery, centerRowsQuery } from "../api/admin"
import { useCurrentOrganization } from "../api/current"
import {
  ApplicationSheet,
  ApplicationTable,
} from "../components/application-list"
import { OptionSelect } from "../components/fields"
import { useOrganizationLabels } from "../components/labels"

type Filter = "all" | Application["status"]

/**
 * Organizasyon › Organizasyon › Başvurular: what visitors sent from the
 * public page, routed to a center or closed with a reason (ADR-029).
 */
export function ApplicationsPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "organizations",
        page: "applications",
      }}
    >
      <Applications />
    </ManagementDrawnPage>
  )
}

function Applications() {
  const { t } = useTranslation(["organization", "nav"])
  const { applicationStatus } = useOrganizationLabels()
  const { organizationId } = useCurrentOrganization()
  const query = useQuery(applicationsQuery(organizationId))
  const centers = useQuery(centerRowsQuery(organizationId))
  const [filter, setFilter] = useState<Filter>("new")
  const [openId, setOpenId] = useState<string | null>(null)
  const title = t("nav:organization.organizations.pages.applications")
  const centerItems = centers.data?.items ?? []
  const open = query.data?.items.find((a) => a.id === openId)

  return (
    <PageBody>
      <PageHeader title={title} description={t("applications.description")} />
      <OptionSelect
        label={t("applications.filter")}
        value={filter}
        options={[
          { id: "all", label: t("applications.all") },
          { id: "new", label: applicationStatus.new },
          { id: "routed", label: applicationStatus.routed },
          { id: "closed", label: applicationStatus.closed },
        ]}
        onChange={setFilter}
      />
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <ApplicationTable
                applications={items.filter(
                  (a) => filter === "all" || a.status === filter
                )}
                centers={centerItems}
                label={title}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <ApplicationSheet
        key={openId ?? "none"}
        application={open}
        centers={centerItems}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
