import { createFileRoute } from "@tanstack/react-router"

import { ApplicationsPage } from "@/features/organizations/pages/applications-page"

export const Route = createFileRoute(
  "/management/organization/organizations/applications"
)({
  component: ApplicationsPage,
})
