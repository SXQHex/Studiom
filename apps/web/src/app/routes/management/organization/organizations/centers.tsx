import { createFileRoute } from "@tanstack/react-router"

import { CentersPage } from "@/features/organizations/pages/centers-page"

export const Route = createFileRoute(
  "/management/organization/organizations/centers"
)({
  component: CentersPage,
})
