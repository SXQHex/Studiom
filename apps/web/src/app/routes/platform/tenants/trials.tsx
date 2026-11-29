import { createFileRoute } from "@tanstack/react-router"

import { TenantsPage } from "@/features/tenants/pages/tenants-page"

export const Route = createFileRoute("/platform/tenants/trials")({
  component: () => <TenantsPage status="trial" />,
})
