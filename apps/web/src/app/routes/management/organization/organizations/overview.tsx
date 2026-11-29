import { createFileRoute } from "@tanstack/react-router"

import { OverviewPage } from "@/features/organizations/pages/overview-page"

export const Route = createFileRoute(
  "/management/organization/organizations/overview"
)({
  component: OverviewPage,
})
