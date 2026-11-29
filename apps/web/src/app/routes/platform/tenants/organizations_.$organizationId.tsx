import { createFileRoute } from "@tanstack/react-router"

import { TenantPage } from "@/features/tenants/pages/tenant-page"

export const Route = createFileRoute(
  "/platform/tenants/organizations_/$organizationId"
)({
  component: function TenantRoute() {
    const { organizationId } = Route.useParams()
    return <TenantPage organizationId={organizationId} />
  },
})
