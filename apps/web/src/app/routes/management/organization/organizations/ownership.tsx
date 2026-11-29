import { createFileRoute } from "@tanstack/react-router"

import { OwnershipPage } from "@/features/organizations/pages/ownership-page"

export const Route = createFileRoute(
  "/management/organization/organizations/ownership"
)({
  component: OwnershipPage,
})
