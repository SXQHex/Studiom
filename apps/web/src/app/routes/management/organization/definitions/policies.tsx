import { createFileRoute } from "@tanstack/react-router"

import { PoliciesPage } from "@/features/definitions/pages/policies-page"

export const Route = createFileRoute(
  "/management/organization/definitions/policies"
)({
  component: PoliciesPage,
})
