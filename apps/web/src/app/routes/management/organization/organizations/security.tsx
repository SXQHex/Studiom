import { createFileRoute } from "@tanstack/react-router"

import { SecurityPage } from "@/features/organizations/pages/security-page"

export const Route = createFileRoute(
  "/management/organization/organizations/security"
)({
  component: SecurityPage,
})
